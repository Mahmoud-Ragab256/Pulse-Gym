import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common'
import { z } from 'zod'
import { randomBytes } from 'crypto'
import {
  db,
  hash,
  password,
  matches,
  safe,
  user,
  parse,
  reject,
} from './shared'
const login = z.object({
  email: z
    .string()
    .email()
    .max(254)
    .transform((x) => x.toLowerCase()),
  password: z.string().min(8).max(128),
})
const profile = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().regex(/^[+0-9 ()-]{7,20}$/),
})
@Controller('auth')
export class Auth {
  async session(u: any, res: any) {
    const sid = randomBytes(32).toString('hex')
    await db.session.create({
      data: {
        userId: u.id,
        hash: hash(sid),
        expires: new Date(Date.now() + 604800000),
      },
    })
    res.cookie('sid', sid, {
      httpOnly: true,
      sameSite: 'strict',
      secure:
        process.env.NODE_ENV === 'production' &&
        process.env.WEB_ORIGIN?.startsWith('https:'),
      maxAge: 604800000,
      path: '/',
    })
    return u
  }
  @Post('register') async register(
    @Body() b: any,
    @Res({ passthrough: true }) res: any,
  ) {
    const d = parse(login.merge(profile), b)
    try {
      return await this.session(
        await db.user.create({
          data: { ...d, email: d.email, password: password(d.password) },
          select: safe,
        }),
        res,
      )
    } catch (e) {
      if (e.code === 'P2002') reject('البريد مسجل بالفعل')
      throw e
    }
  }
  @Post('login') async login(
    @Body() b: any,
    @Res({ passthrough: true }) res: any,
  ) {
    const d = parse(login, b),
      u = await db.user.findUnique({ where: { email: d.email } })
    if (!u || !matches(d.password, u.password))
      throw new UnauthorizedException('بيانات الدخول غير صحيحة')
    const { password: _, ...rest } = u
    return this.session(rest, res)
  }
  @Get('status') async status(@Req() r: any) {
    if (!r.cookies.sid) return null
    try {
      return await user(r)
    } catch (e) {
      if (e.status === 401) return null
      throw e
    }
  }
  @Get('me') me(@Req() r: any) {
    return user(r)
  }
  @Post('profile') async profile(@Req() r: any, @Body() b: any) {
    const u = await user(r)
    return db.user.update({
      where: { id: u.id },
      data: parse(profile, b),
      select: safe,
    })
  }
  @Post('logout') async logout(
    @Req() r: any,
    @Res({ passthrough: true }) res: any,
  ) {
    await db.session.deleteMany({ where: { hash: hash(r.cookies.sid || '') } })
    res.clearCookie('sid', { path: '/' })
    return { ok: true }
  }
}
