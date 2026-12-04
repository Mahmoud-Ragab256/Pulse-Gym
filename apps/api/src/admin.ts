import {
  Controller,
  Get,
  Post,
  Req,
  Param,
  Body,
  UploadedFiles,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common'
import { FileFieldsInterceptor } from '@nestjs/platform-express'
import { z } from 'zod'
import { randomUUID } from 'crypto'
import { access } from 'fs/promises'
import { resolve } from 'path'
import { parseBuffer } from 'music-metadata'
import { put, remove, storage } from './media-storage'
import { db, user, parse, atomic, reject, visible } from './shared'
const str = z.string().trim().min(1).max(200),
  pos = z.number().int().positive(),
  slug = z.string().regex(/^[a-z0-9-]{1,80}$/)
export { storage } from './media-storage'
@Controller('manage')
export class Management {
  @Get(':kind') async list(@Req() r: any, @Param('kind') k: string) {
    await user(r, 'ADMIN')
    switch (k) {
      case 'plans':
        return db.membershipPlan.findMany()
      case 'trainers':
        return db.trainer.findMany()
      case 'classes':
        return db.classSession.findMany({
          include: {
            trainer: true,
            bookings: { include: { user: { select: { name: true } } } },
          },
        })
      case 'exercises':
        return db.exercise.findMany({ include: { media: true } })
      case 'media':
        return db.mediaAsset.findMany()
      case 'settings':
        return db.gymSettings.findMany()
      default:
        throw new BadRequestException()
    }
  }
  @Post('plans/:id') async plan(
    @Req() r: any,
    @Param('id') id: string,
    @Body() b: any,
  ) {
    await user(r, 'ADMIN')
    const s = parse(
      z.object({
        name: str,
        amount: pos,
        days: pos,
        visits: pos.nullable(),
        benefits: z.array(str),
      }),
      b,
    )
    return db.membershipPlan.upsert({
      where: { id },
      update: s,
      create: { id, ...s } as any,
    })
  }
  @Post('trainers/:id') async trainer(
    @Req() r: any,
    @Param('id') id: string,
    @Body() b: any,
  ) {
    await user(r, 'ADMIN')
    const s = parse(
      z.object({
        name: str,
        slug,
        specialty: str,
        bio: z.string().max(2000).optional(),
      }),
      b,
    )
    return db.trainer.upsert({
      where: { id },
      update: s,
      create: { id, ...s } as any,
    })
  }
  @Post('classes/:id') async schedule(
    @Req() r: any,
    @Param('id') id: string,
    @Body() b: any,
  ) {
    await user(r, 'ADMIN')
    const s = parse(
      z.object({
        title: str,
        description: z.string().max(2000).optional(),
        trainerId: str,
        room: str,
        start: z.coerce.date(),
        end: z.coerce.date(),
        cutoff: z.coerce.date(),
        cancelCutoff: z.coerce.date(),
        capacity: pos,
        status: z.enum(['Scheduled', 'Cancelled']),
      }),
      b,
    )
    if (s.end <= s.start || s.cutoff > s.start || s.cancelCutoff > s.start)
      reject('راجع المواعيد')
    return atomic(async (tx) => {
      if ((await tx.booking.count({ where: { classId: id } })) > s.capacity)
        reject('السعة أقل من عدد الحجوزات')
      return tx.classSession.upsert({
        where: { id },
        update: s,
        create: { id, ...s } as any,
      })
    })
  }
  @Post('settings/:id') async settings(
    @Req() r: any,
    @Param('id') id: string,
    @Body() b: any,
  ) {
    await user(r, 'ADMIN')
    return db.gymSettings.update({
      where: { id },
      data: parse(
        z.object({
          name: str,
          hours: str,
          location: str,
          contactEmail: z.string().email().optional(),
        }),
        b,
      ),
    })
  }
  @Post('exercises/:id') async exercise(
    @Req() r: any,
    @Param('id') id: string,
    @Body() b: any,
  ) {
    await user(r, 'ADMIN')
    const s = parse(
      z.object({
        name: str,
        slug,
        muscle: str,
        equipment: str,
        level: str,
        mediaId: str,
        instructions: z.array(str).min(1),
        published: z.boolean(),
      }),
      b,
    )
    const asset = await db.mediaAsset.findUniqueOrThrow({
      where: { id: s.mediaId },
    })
    if (s.published) {
      for (const reference of [asset.url, asset.poster]) {
        try {
          if (reference.startsWith('/api/files/'))
            await access(resolve(storage, reference.slice(11)))
          else if (reference.startsWith('/'))
            await access(resolve('apps/web/public', reference.slice(1)))
          else if (
            !(
              await fetch(reference, {
                method: 'HEAD',
                signal: AbortSignal.timeout(8000),
              })
            ).ok
          )
            throw Error()
        } catch {
          reject('الفيديو أو الغلاف غير متاح للنشر')
        }
      }
    }
    return db.exercise.upsert({
      where: { id },
      update: s,
      create: { id, ...s } as any,
    })
  }
  @Post('upload')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'video', maxCount: 1 },
        { name: 'poster', maxCount: 1 },
      ],
      {
        limits: {
          files: 2,
          fileSize: Number(process.env.MEDIA_LIMIT_MB || 32) * 1048576,
          fields: 4,
        },
      },
    ),
  )
  async upload(@Req() r: any, @Body() b: any, @UploadedFiles() files: any) {
    await user(r, 'ADMIN')
    const meta = parse(
        z.object({
          creator: str,
          source: z.string().url(),
          license: z.string().url(),
        }),
        b,
      ),
      v = files?.video?.[0],
      p = files?.poster?.[0]
    const mp4 =
        v?.mimetype === 'video/mp4' &&
        v.buffer.toString('ascii', 4, 8) === 'ftyp',
      webm =
        v?.mimetype === 'video/webm' &&
        v.buffer.subarray(0, 4).toString('hex') === '1a45dfa3',
      jpg =
        p?.mimetype === 'image/jpeg' &&
        p.buffer.subarray(0, 3).toString('hex') === 'ffd8ff',
      png =
        p?.mimetype === 'image/png' &&
        p.buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
    if (!(mp4 || webm) || !(jpg || png))
      throw new BadRequestException('صيغة الملف غير مدعومة')
    let duration: number
    try {
      const metadata = await parseBuffer(v.buffer, v.mimetype)
      if (
        !metadata.format.trackInfo?.some((track) => track.type === 1) ||
        !metadata.format.duration
      )
        throw Error()
      duration = Math.ceil(metadata.format.duration)
    } catch {
      throw new BadRequestException('تعذر قراءة مسار الفيديو أو مدته')
    }
    const stem = randomUUID(),
      vid = stem + (mp4 ? '.mp4' : '.webm'),
      poster = stem + (jpg ? '.jpg' : '.png')
    try {
      const url = await put(vid, v),
        posterUrl = await put(poster, p)
      return await db.mediaAsset.create({
        data: {
          duration,
          creator: meta.creator,
          license: meta.license,
          source: meta.source,
          url,
          poster: posterUrl,
        },
      })
    } catch (e) {
      await Promise.allSettled([remove(vid), remove(poster)])
      throw e
    }
  }
  @Post('reverse/:id') async reverse(@Req() r: any, @Param('id') id: string) {
    const u = await user(r, 'ADMIN')
    return atomic(async (tx) => {
      const p = await tx.paymentRecord.findUniqueOrThrow({ where: { id } })
      if (p.reversed) return p
      await tx.auditEvent.create({
        data: {
          staffId: u.id,
          recordId: id,
          action: 'reverse-payment',
          details: { amount: p.amount },
        },
      })
      return tx.paymentRecord.update({
        where: { id },
        data: { reversed: new Date() },
      })
    })
  }
  @Post('renew/:id') async renew(
    @Req() r: any,
    @Param('id') id: string,
    @Body() b: any,
  ) {
    const staff = await user(r, 'STAFF')
    return atomic(async (tx) => {
      const m = await tx.membership.findUniqueOrThrow({
        where: { id },
        include: { plan: true },
      })
      if (m.status === 'Pending') reject('الطلب قيد المراجعة بالفعل')
      const latest = await tx.membership.findFirst({
        where: {
          userId: m.userId,
          status: { in: ['Active', 'Frozen'] },
          end: { gt: new Date() },
        },
        orderBy: { end: 'desc' },
      })
      const now = new Date(),
        start = latest?.end || now,
        end = new Date(+start + m.plan.days * 86400000)
      if (!b.confirm) return { start, end, amount: m.plan.amount }
      if (b.expectedAmount !== undefined && b.expectedAmount !== m.plan.amount)
        reject('تغير سعر التجديد، راجع الطلب')
      if (
        b.expectedStart &&
        Math.abs(+new Date(b.expectedStart) - +start) > 60000
      )
        reject('تغيرت فترة التجديد، راجع الطلب')
      await tx.auditEvent.create({
        data: {
          staffId: staff.id,
          action: 'renew',
          recordId: id,
          details: {
            start: start.toISOString(),
            end: end.toISOString(),
            amount: m.plan.amount,
          },
        },
      })
      if (
        await tx.membership.count({
          where: { userId: m.userId, status: 'Pending' },
        })
      )
        reject('يوجد طلب معلّق')
      return visible(
        await tx.membership.create({
          data: {
            userId: m.userId,
            planId: m.planId,
            terms: m.plan,
            start,
            end,
          },
        }),
      )
    })
  }
}
