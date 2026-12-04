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
    await page.getByLabel('سرعة التشغيل').selectOption('1.5')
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
  console.log('PASS mobile viewport, RTL homepage and player')
} finally {
  await browser.close()
}
