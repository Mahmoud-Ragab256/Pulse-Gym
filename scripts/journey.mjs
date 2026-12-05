import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import QRCode from 'qrcode'
import { randomUUID } from 'node:crypto'
export async function journey(api, env) {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
  })
  const contexts = []
  const base = env.WEB_ORIGIN
  async function page() {
    const c = await browser.newContext()
    contexts.push(c)
    await c.route('**/api/**', async (r) => {
      const url = new URL(r.request().url())
      const res = await r.fetch({
        url: api + url.pathname.slice(5) + url.search,
      })
      await r.fulfill({ response: res })
    })
    return c.newPage()
  }
  try {
    const member = await page(),
      staff = await page()
    await member.goto(base + '/register')
    await member.getByLabel('الاسم', { exact: true }).fill('عضو الاختبار')
    await member.getByLabel('رقم الهاتف').fill('01000000000')
    await member.getByLabel('البريد الإلكتروني').fill('ui@test.example')
    await member.getByLabel('كلمة المرور').fill(randomUUID())
    await member
      .getByRole('button', { name: 'إنشاء حساب', exact: true })
      .click()
    await member.waitForURL('**/dashboard')
    await member.goto(base + '/plans')
    await member.getByRole('button', { name: 'طلب العضوية' }).first().click()
    await member
      .getByRole('status')
      .filter({ hasText: 'تم إرسال طلبك' })
      .waitFor()
    await staff.goto(base + '/login')
    await staff.getByLabel('البريد الإلكتروني').fill(env.ADMIN_EMAIL)
    await staff.getByLabel('كلمة المرور').fill(env.ADMIN_PASSWORD)
    await staff
      .getByRole('button', { name: 'تسجيل الدخول', exact: true })
      .click()
    await staff.waitForURL('**/admin')
    const row = staff.locator('article').filter({ hasText: 'عضو الاختبار' })
    await row.getByText('تأكيد استلام المبلغ نقداً وتفعيل العضوية').click()
    await member.goto(base + '/dashboard/membership/card')
    await member.getByAltText('رمز العضوية').waitFor()
    const qr = await member.getByAltText('رمز العضوية').getAttribute('src')
    await staff.addInitScript((src) => {
      Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
        value: async () => {
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 500
          const ctx = canvas.getContext('2d'),
            image = new Image()
          image.src = src
          await image.decode()
          const draw = () => {
            ctx.fillStyle = 'white'
            ctx.fillRect(0, 0, 500, 500)
            ctx.imageSmoothingEnabled = false
            ctx.drawImage(image, 100, 100, 300, 300)
          }
          draw()
          const stream = canvas.captureStream(10)
          const timer = setInterval(draw, 100)
          stream
            .getTracks()[0]
            .addEventListener('ended', () => clearInterval(timer))
          return stream
        },
      })
    }, qr)
    await staff.goto(base + '/staff/check-in')
    await staff.getByRole('button', { name: 'فتح الكاميرا' }).click()
    await staff.getByRole('button', { name: 'تأكيد تسجيل الحضور' }).click()
    await staff
      .getByText('تم تسجيل الحضور اليوم', { exact: false })
      .first()
      .waitFor()
    await member.goto(base + '/dashboard/workouts/new')
    await member.getByLabel('اسم الخطة').fill('جلسة التحقق')
    await member.locator('button[aria-label="إضافة تمرين"]').click()
    await member
      .getByRole('option')
      .filter({ hasText: 'الضغط' })
      .first()
      .click()
    await member.getByRole('button', { name: 'حفظ الخطة' }).click()
    await member.getByRole('button', { name: 'بدء الجلسة' }).click()
    await member.reload()
    await member.getByRole('button', { name: 'إتمام التمرين' }).click()
    await member.waitForURL('**/dashboard/history')
    await member.getByText('جلسة التحقق', { exact: false }).waitFor()
    await member.getByRole('button', { name: 'تسجيل الخروج' }).click()
    await member.waitForURL(base + '/')
    console.log(
      'PASS browser registration, membership payment and activation, digital card, second browser QR camera-stream scan, explicit check-in, workout refresh, history and logout',
    )
  } catch (e) {
    for (const c of contexts) {
      for (const p of c.pages()) {
        console.error(
          'Browser route',
          new URL(p.url()).pathname,
          'status:',
          await p.locator('[role=status]').allTextContents(),
        )
        await p.screenshot({
          path: '.data/checks/journey-' + contexts.indexOf(c) + '.png',
        })
      }
    }
    throw e
  } finally {
    await Promise.all(contexts.map((c) => c.close()))
    await browser.close()
  }
}
