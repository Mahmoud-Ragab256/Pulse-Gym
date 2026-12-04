import { Controller, Get, Post, Req, Body, Param, Query } from '@nestjs/common'
import { z } from 'zod'
import { db, user, parse, day, visible, atomic, reject } from './shared'
const stamp = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
function range(q: any) {
  const today = day()
  const from = parse(stamp, q.from || today),
    to = parse(stamp, q.to || today)
  if (from > to) reject('راجع نطاق التاريخ')
  return { from, to }
}
@Controller('reports')
export class Reports {
  @Get('metrics') async metrics(@Req() r: any, @Query() q: any) {
    await user(r, 'STAFF')
    const { from, to } = range(q),
      now = new Date(),
      where = { status: 'Active', start: { lte: now }, end: { gt: now } },
      soon = new Date(+now + 7 * 86400000)
    const [active, pending, today, expiring, classes, amount] =
      await Promise.all([
        db.membership.count({ where }),
        db.membership.count({ where: { status: 'Pending' } }),
        db.attendance.count({ where: { activeDay: day() } }),
        db.membership.count({
          where: { ...where, end: { gt: now, lte: soon } },
        }),
        db.classSession.count({
          where: { start: { gte: now }, status: 'Scheduled' },
        }),
        db.$queryRaw<
          { total: number }[]
        >`SELECT COALESCE(SUM(amount),0)::float8 total FROM "PaymentRecord" WHERE reversed IS NULL AND ("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Africa/Cairo')::date BETWEEN ${from}::date AND ${to}::date`,
      ])
    return {
      active,
      pending,
      today,
      expiring,
      classes,
      amount: amount[0].total,
    }
  }
  @Get('attendance') async attendance(@Req() r: any, @Query() q: any) {
    await user(r, 'STAFF')
    const { from, to } = range(q),
      page = parse(z.coerce.number().int().positive().max(100000), q.page || 1)
    const where = {
      day: { gte: from, lte: to },
      ...(q.q
        ? {
            user: {
              OR: [
                { name: { contains: String(q.q) } },
                { phone: { contains: String(q.q) } },
                { memberships: { some: { id: String(q.q) } } },
              ],
            },
          }
        : {}),
    }
    const [count, rows] = await Promise.all([
      db.attendance.count({ where }),
      db.attendance.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 50,
        skip: (page - 1) * 50,
        include: { user: { select: { name: true } } },
      }),
    ])
    return { count, rows }
  }
  @Get('member/:id') async member(@Req() r: any, @Param('id') id: string) {
    await user(r, 'STAFF')
    const u = await db.user.findUniqueOrThrow({
        where: { id, role: 'MEMBER' },
        select: {
          name: true,
          email: true,
          phone: true,
          memberships: { include: { payments: true } },
          attendance: { orderBy: { createdAt: 'desc' } },
        },
      }),
      notes = await db.auditEvent.findMany({
        where: { recordId: id, action: 'member-note' },
        orderBy: { createdAt: 'desc' },
      })
    return { ...u, memberships: u.memberships.map(visible), notes }
  }
  @Post('member/:id/note') async note(
    @Req() r: any,
    @Param('id') id: string,
    @Body() b: any,
  ) {
    const u = await user(r, 'STAFF')
    await db.user.findUniqueOrThrow({ where: { id, role: 'MEMBER' } })
    return db.auditEvent.create({
      data: {
        staffId: u.id,
        action: 'member-note',
        recordId: id,
        details: { text: parse(z.string().trim().min(1).max(2000), b.text) },
      },
    })
  }
  @Post('member/:id/request') async request(
    @Req() r: any,
    @Param('id') id: string,
    @Body() b: any,
  ) {
    await user(r, 'STAFF')
    return atomic(async (tx) => {
      await tx.user.findUniqueOrThrow({ where: { id, role: 'MEMBER' } })
      const p = await tx.membershipPlan.findUniqueOrThrow({
        where: { id: parse(z.string(), b.planId) },
      })
      if (
        await tx.membership.count({ where: { userId: id, status: 'Pending' } })
      )
        reject('يوجد طلب معلق')
      return visible(
        await tx.membership.create({
          data: { userId: id, planId: p.id, terms: p },
        }),
      )
    })
  }
}
