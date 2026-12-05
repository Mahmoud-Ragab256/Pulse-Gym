import 'dotenv/config'
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'fs'
const base = process.env.WEB_ORIGIN || 'http://localhost:4271',
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
  }),
  page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
mkdirSync('.data/checks', { recursive: true })
try {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(base)
  await page.locator('h1').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: '.data/checks/desktop.png' })
  const manifest = JSON.parse(
    readFileSync('apps/api/prisma/media.json', 'utf8'),
  )
  for (const m of manifest) {
    await page.goto(
      base + '/exercises/' + (m.slug === 'pushup' ? 'push-up' : m.slug),
    )
    const v = page.locator('video')
    await v.waitFor()
    await page.getByRole('button', { name: 'تشغيل أو إيقاف' }).click()
    await page.waitForFunction(
      () => document.querySelector('video')?.currentTime > 0.15,
    )
    await page.locator('button[aria-label="سرعة التشغيل"]').click()
    await page.getByRole('option').filter({ hasText: '1.5×' }).first().click()
    await page
      .getByLabel('موضع التشغيل')
      .fill(String(Math.floor(m.duration / 2)))
    await page.waitForFunction(
      (n) => Math.abs(document.querySelector('video').currentTime - n) < 2,
      Math.floor(m.duration / 2),
    )
    assert.equal(await v.evaluate((v) => v.playbackRate), 1.5)
    console.log('Played and sought', m.slug)
  }
  await page.goto(base + '/exercises')
  await page.getByLabel('بحث باسم التمرين').fill('الضغط')
  await page.waitForFunction(
    () => document.querySelectorAll('.grid .tile').length === 1,
  )
  await page.getByLabel('بحث باسم التمرين').fill('')
  await page.locator('button[aria-label="كل المعدات"]').click()
  await page.getByRole('option').filter({ hasText: 'دمبل' }).first().click()
  await page.waitForFunction(
    () => document.querySelectorAll('.grid .tile').length === 3,
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(base)
  await page.screenshot({ path: '.data/checks/mobile.png' })
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  )
  await page.goto(base + '/exercises/push-up')
  await page.getByRole('button', { name: 'تشغيل أو إيقاف' }).click()
  await page.waitForFunction(
    () => document.querySelector('video')?.currentTime > 0.2,
  )
  const player = page.getByLabel('مشغل بَلس')
  await player.focus()
  await page.keyboard.press('k')
  assert(await page.locator('video').evaluate((v) => v.paused))
  await page.keyboard.press('ArrowRight')
  assert(await page.locator('video').evaluate((v) => v.currentTime >= 5))
  await page.getByLabel('مستوى الصوت').fill('0.25')
  assert.equal(await page.locator('video').evaluate((v) => v.volume), 0.25)
  await page.getByLabel('كتم الصوت').click()
  assert(await page.locator('video').evaluate((v) => v.muted))
  assert.deepEqual(errors, [])
  await page.route('**/pushup.mp4', (r) => r.abort())
  await page.reload()
  await page.getByText('تعذّر تشغيل الفيديو · إعادة المحاولة').waitFor()
  await page.unroute('**/pushup.mp4')
  await page.getByText('تعذّر تشغيل الفيديو · إعادة المحاولة').click()
  await page.waitForFunction(
    () => document.querySelector('video')?.readyState >= 1,
  )
  console.log(
    'PASS keyboard controls, volume, mute, search, equipment filter, media error and retry, clean console',
  )
  console.log('PASS mobile viewport, RTL homepage and player')
} finally {
  await browser.close()
}
