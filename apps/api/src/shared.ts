import 'dotenv/config'
import { PrismaClient, Prisma } from '@prisma/client'
import {
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common'
import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createCipheriv,
  createDecipheriv,
} from 'node:crypto'
import { z } from 'zod'
export const db = new PrismaClient()
export const hash = (s: string) => createHash('sha256').update(s).digest('hex')
export function password(s: string, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + scryptSync(s, salt, 64).toString('hex')
}
export function matches(s: string, stored: string) {
  return timingSafeEqual(
    Buffer.from(password(s, stored.split(':')[0])),
    Buffer.from(stored),
  )
}
export const safe = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
}
export async function user(req: any, role = 'MEMBER') {
  const s = await db.session.findUnique({
    where: { hash: hash(req.cookies.sid || '') },
    include: { user: { select: safe } },
  })
  if (!s || s.expires <= new Date())
    throw new UnauthorizedException('سجل الدخول للمتابعة')
  if (
    (role === 'ADMIN' && s.user.role !== 'ADMIN') ||
    (role === 'STAFF' && !['ADMIN', 'RECEPTIONIST'].includes(s.user.role))
  )
    throw new ForbiddenException()
  return s.user
}
export function parse<T>(schema: z.ZodType<T>, v: unknown): T {
  const r = schema.safeParse(v)
  if (!r.success) throw new BadRequestException('تحقق من البيانات المدخلة')
  return r.data
}
export function reject(msg: string): never {
  throw new ConflictException(msg)
}
export const day = (t = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(t)
export function eligibility(m: any, t = new Date()) {
  if (m.status !== 'Active') return m.status
  if (!m.start || m.start > t) return 'Pending'
  if (!m.end || m.end <= t) return 'Expired'
  if (m.remaining !== null && m.remaining <= 0) return 'Exhausted'
  return 'Eligible'
}
export async function atomic<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await db.$transaction(fn, { isolationLevel: 'Serializable' })
    } catch (e) {
      if (i < 4 && ['P2034', 'P2002'].includes(e.code)) continue
      throw e
    }
  }
}
const key = () => Buffer.from(process.env.QR_KEY!, 'hex')
export function credential() {
  const raw = randomBytes(32).toString('base64url'),
    iv = randomBytes(12),
    c = createCipheriv('aes-256-gcm', key(), iv),
    enc = Buffer.concat([c.update(raw), c.final()])
  return {
    qrHash: hash(raw),
    qrEncrypted: Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64'),
  }
}
export function decrypt(value: string) {
  const b = Buffer.from(value, 'base64'),
    d = createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12))
  d.setAuthTag(b.subarray(12, 28))
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString()
}
export function visible(m: any) {
  const { qrEncrypted, qrHash, ...rest } = m
  return {
    ...rest,
    status: eligibility(m) === 'Expired' ? 'Expired' : m.status,
    qrEnabled: !!qrHash,
  }
}
