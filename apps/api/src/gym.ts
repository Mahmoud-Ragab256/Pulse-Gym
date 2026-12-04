import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Req,
  NotFoundException,
} from '@nestjs/common'
import {
  db,
  user,
  atomic,
  reject,
  credential,
  day,
  eligibility,
  hash,
  decrypt,
  visible,
  parse,
  safe,
} from './shared'
import { z } from 'zod'
import { randomUUID } from 'crypto'
const id = z.string().min(1).max(120)
const workout = z.object({
  name: z.string().trim().min(1).max(100),
  items: z
    .array(
      z.object({
        exerciseId: id,
        sets: z.number().int().min(1).max(100),
        reps: z.number().int().min(0).max(1000),
        rest: z.number().int().min(0).max(3600),
        duration: z.number().int().min(0).max(3600),
      }),
    )
    .min(1)
    .max(100),
})
@Controller()
export class Gym {
  @Get('plans') plans() {
    return db.membershipPlan.findMany({ orderBy: { amount: 'asc' } })
  }
  @Get('classes') classes() {
    return db.classSession.findMany({
      include: { trainer: true, _count: { select: { bookings: true } } },
      orderBy: { start: 'asc' },
      take: 100,
    })
  }
  @Get('trainers') trainers() {
    return db.trainer.findMany()
  }
  @Get('exercises') exercises() {
    return db.exercise.findMany({
      where: { published: true },
      include: { media: true },
    })
  }
  @Get('settings') settings() {
    return db.gymSettings.findFirst()
  }
  @Get('mine') async mine(@Req() r: any) {
    const u = await user(r),
      where = { userId: u.id }
    const [memberships, bookings, workouts, history, favorites, attendance] =
      await Promise.all([
        db.membership.findMany({ where, orderBy: { createdAt: 'desc' } }),
        db.booking.findMany({ where, include: { session: true } }),
        db.workoutPlan.findMany({ where: { ...where, archived: false } }),
        db.workoutSession.findMany({ where, orderBy: { createdAt: 'desc' } }),
        db.favoriteExercise.findMany({ where, include: { exercise: true } }),
        db.attendance.findMany({ where }),
      ])
    return {
      user: u,
      memberships: memberships.map(visible),
      bookings,
      workouts,
      history,
      favorites,
      attendance,
    }
  }
  @Post('memberships/:plan') async request(
    @Req() r: any,
    @Param('plan') p: string,
  ) {
    const u = await user(r)
    return atomic(async (tx) => {
      const plan = await tx.membershipPlan.findUniqueOrThrow({
        where: { id: p },
      })
      if (
        await tx.membership.count({
          where: { userId: u.id, status: 'Pending' },
        })
      )
        reject('لديك طلب قيد المراجعة')
      return visible(
        await tx.membership.create({
          data: { userId: u.id, planId: p, terms: plan, status: 'Pending' },
        }),
      )
    })
  }
  @Get('card/:id') async card(@Req() r: any, @Param('id') id: string) {
    const u = await user(r),
      m = await db.membership.findFirstOrThrow({ where: { id, userId: u.id } })
    return {
      ...visible(m),
      name: u.name,
      token: m.qrEncrypted ? decrypt(m.qrEncrypted) : null,
    }
  }
  @Post('book/:id') async book(@Req() r: any, @Param('id') id: string) {
    const u = await user(r)
    return atomic(async (tx) => {
      const now = new Date(),
        s = await tx.classSession.findUniqueOrThrow({
          where: { id },
          include: { _count: { select: { bookings: true } } },
        })
      if (
        s.status !== 'Scheduled' ||
        s.cutoff <= now ||
        s._count.bookings >= s.capacity
      )
        reject('الحصة غير متاحة للحجز')
      const ms = await tx.membership.findMany({
        where: { userId: u.id, status: 'Active' },
      })
      if (!ms.some((m) => eligibility(m) === 'Eligible'))
        reject('تحتاج إلى عضوية سارية')
      if (
        await tx.booking.findUnique({
          where: { userId_classId: { userId: u.id, classId: id } },
        })
      )
        reject('سبق حجز الحصة')
      return tx.booking.create({ data: { userId: u.id, classId: id } })
    })
  }
  @Post('unbook/:id') async unbook(@Req() r: any, @Param('id') id: string) {
    const u = await user(r)
    return atomic(async (tx) => {
      const s = await tx.classSession.findUniqueOrThrow({ where: { id } })
      if (s.cancelCutoff <= new Date()) reject('انتهت مهلة الإلغاء')
      return tx.booking.deleteMany({ where: { classId: id, userId: u.id } })
    })
  }
  @Post('favorite/:id') async favorite(
    @Req() r: any,
    @Param('id') id: string,
    @Body() b: any,
  ) {
    const u = await user(r),
      data = { userId: u.id, exerciseId: id }
    return parse(z.boolean(), b.enabled)
      ? db.favoriteExercise.upsert({
          where: { userId_exerciseId: data },
          update: {},
          create: data,
        })
      : db.favoriteExercise.deleteMany({ where: data })
  }
  @Post('workout/:id') async save(
    @Req() r: any,
    @Param('id') id: string,
    @Body() b: any,
  ) {
    const u = await user(r),
      data = parse(workout, b)
    const ids = Array.from(new Set(data.items.map((x) => x.exerciseId)))
    if (
      (await db.exercise.count({
        where: { id: { in: ids }, published: true },
      })) !== ids.length
    )
      reject('تمرين غير متاح')
    return id === 'new'
      ? db.workoutPlan.create({
          data: { name: data.name, items: data.items, userId: u.id },
        })
      : db.workoutPlan.update({
          where: { id, userId: u.id },
          data: { name: data.name, items: data.items },
        })
  }
  @Post('archive/:id') async archive(@Req() r: any, @Param('id') id: string) {
    return db.workoutPlan.update({
      where: { id, userId: (await user(r)).id },
      data: { archived: true },
    })
  }
  @Post('complete/:id') async complete(
    @Req() r: any,
    @Param('id') id: string,
    @Body() b: any,
  ) {
    const u = await user(r),
      key = parse(z.string().uuid(), b.key),
      plan = await db.workoutPlan.findFirstOrThrow({
        where: { id, userId: u.id },
      })
    return db.workoutSession.upsert({
      where: { userId_key: { userId: u.id, key } },
      create: {
        userId: u.id,
        key,
        snapshot: { name: plan.name, items: plan.items },
      },
      update: {},
    })
  }
  @Get('staff/overview') async overview(
    @Req() r: any,
    @Query('q') q = '',
    @Query('page') page = '1',
  ) {
    await user(r, 'STAFF')
    const where = {
      OR: [
        { name: { contains: q, mode: 'insensitive' as const } },
        { phone: { contains: q } },
        { memberships: { some: { id: q } } },
      ],
    }
    const [members, memberships, payments, attendance] = await Promise.all([
      db.user.findMany({
        where: { ...where, role: 'MEMBER' },
        select: safe,
        take: 30,
        skip: Math.max(0, Number(page) - 1) * 30,
      }),
      db.membership.findMany({
        include: { user: { select: safe } },
        orderBy: { createdAt: 'desc' },
        take: 250,
      }),
      db.paymentRecord.findMany({ orderBy: { createdAt: 'desc' }, take: 250 }),
      db.attendance.findMany({
        include: { user: { select: safe } },
        orderBy: { createdAt: 'desc' },
        take: 250,
      }),
    ])
    return {
      members,
      memberships: memberships.map(visible),
      payments,
      attendance,
      today: day(),
    }
  }
  @Post('staff/activate/:id') async activate(
    @Req() r: any,
    @Param('id') id: string,
    @Body() b: any,
  ) {
    const u = await user(r, 'STAFF'),
      method = parse(z.enum(['cash', 'card']), b.method)
    return atomic(async (tx) => {
      const m = await tx.membership.findUniqueOrThrow({ where: { id } })
      if (m.status !== 'Pending') reject('تمت معالجة الطلب بالفعل')
      const terms = m.terms as any,
        start = m.start && m.start > new Date() ? m.start : new Date(),
        end = new Date(+start + terms.days * 86400000)
      await tx.paymentRecord.create({
        data: {
          membershipId: id,
          staffId: u.id,
          method,
          receipt: randomUUID(),
          amount: terms.amount,
        },
      })
      return visible(
        await tx.membership.update({
          where: { id },
          data: {
            start,
            end,
            remaining: terms.visits,
            status: 'Active',
            ...credential(),
          },
        }),
      )
    })
  }
  @Post('staff/state/:id') async state(
    @Req() r: any,
    @Param('id') id: string,
    @Body() b: any,
  ) {
    const u = await user(r, 'ADMIN')
    const action = parse(
      z.enum(['freeze', 'resume', 'cancel', 'replace', 'revoke']),
      b.action,
    )
    return atomic(async (tx) => {
      const m = await tx.membership.findUniqueOrThrow({ where: { id } })
      if (
        (action === 'freeze' && m.status !== 'Active') ||
        (action === 'resume' && m.status !== 'Frozen')
      )
        reject('الحالة غير مناسبة')
      await tx.auditEvent.create({
        data: {
          staffId: u.id,
          action,
          recordId: id,
          details: { previous: m.status, extensionDays: 0 },
        },
      })
      return visible(
        await tx.membership.update({
          where: { id },
          data:
            action === 'replace'
              ? credential()
              : action === 'revoke'
                ? { qrHash: null, qrEncrypted: null }
                : {
                    status:
                      action === 'freeze'
                        ? 'Frozen'
                        : action === 'resume'
                          ? 'Active'
                          : 'Cancelled',
                  },
        }),
      )
    })
  }
  private async resolve(tx: any, b: any) {
    const token = b.token ? parse(id, b.token) : null
    const m = await tx.membership.findUnique({
      where: token ? { qrHash: hash(token) } : { id: parse(id, b.number) },
      include: { user: { select: { name: true } } },
    })
    if (!m) throw new NotFoundException('رمز أو رقم عضوية غير صالح')
    const existing = await tx.attendance.findUnique({
      where: { userId_activeDay: { userId: m.userId, activeDay: day() } },
    })
    return {
      membership: visible(m),
      existing,
      result: existing ? 'Already' : eligibility(m),
    }
  }
  @Post('staff/resolve') async lookup(@Req() r: any, @Body() b: any) {
    await user(r, 'STAFF')
    return this.resolve(db, b)
  }
  @Post('staff/check-in') async check(@Req() r: any, @Body() b: any) {
    const staff = await user(r, 'STAFF'),
      key = parse(z.string().uuid(), b.key)
    return atomic(async (tx) => {
      const x = await this.resolve(tx, b),
        m = x.membership
      const prior = await tx.attendance.findUnique({ where: { key } })
      if (prior) {
        if (prior.membershipId !== m.id) reject('مرجع مكرر')
        return prior
      }
      if (x.existing) return x.existing
      if (x.result !== 'Eligible') reject(x.result)
      const deducted = m.remaining === null ? 0 : 1
      if (deducted)
        await tx.membership.update({
          where: { id: m.id, remaining: { gt: 0 } },
          data: { remaining: { decrement: 1 } },
        })
      const date = day()
      return tx.attendance.create({
        data: {
          membershipId: m.id,
          userId: m.userId,
          staffId: staff.id,
          key,
          day: date,
          activeDay: date,
          deducted,
        },
      })
    })
  }
  @Post('staff/correct/:id') async correct(
    @Req() r: any,
    @Param('id') id: string,
  ) {
    const u = await user(r, 'ADMIN')
    return atomic(async (tx) => {
      const a = await tx.attendance.findUniqueOrThrow({ where: { id } })
      if (a.corrected) return a
      if (a.deducted)
        await tx.membership.update({
          where: { id: a.membershipId },
          data: { remaining: { increment: a.deducted } },
        })
      await tx.auditEvent.create({
        data: {
          staffId: u.id,
          recordId: id,
          action: 'correct-attendance',
          details: { restored: a.deducted },
        },
      })
      return tx.attendance.update({
        where: { id },
        data: { corrected: new Date(), activeDay: null },
      })
    })
  }
}
