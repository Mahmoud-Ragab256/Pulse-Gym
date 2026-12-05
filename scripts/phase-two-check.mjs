import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1366, height: 850 } })
const base = process.env.WEB_ORIGIN || 'http://localhost:4271'
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
mkdirSync('.data', { recursive: true })
try {
  await page.goto(base + '/exercises')
  for (const name of ['كل العضلات', 'كل المعدات', 'كل المستويات']) {
    const trigger = page
      .locator('.pulseChoice button')
      .filter({ hasText: name })
    await trigger.click()
    await page.getByRole('listbox').waitFor()
    await page.keyboard.press('Escape')
    await page.getByRole('listbox').waitFor({ state: 'hidden' })
  }
  await page
    .locator('.pulseChoice button')
    .filter({ hasText: 'كل المعدات' })
    .click()
  await page.getByRole('option', { name: 'دمبل', exact: true }).click()
  await page.getByRole('button', { name: 'إزالة دمبل' }).waitFor()
  assert.equal(await page.locator('.exerciseCard').count(), 3)
  await page.screenshot({ path: '.data/exercises-phase2-after.png' })
  await page.getByRole('button', { name: 'إزالة دمبل' }).click()
  await page.goto(base + '/schedule')
  for (const name of ['كل المدربين', 'كل الحصص']) {
    await page
      .locator('.pulseChoice button')
      .filter({ hasText: name })
      .press('Enter')
    await page.getByRole('listbox').waitFor()
    await page.keyboard.press('Escape')
    await page.getByRole('listbox').waitFor({ state: 'hidden' })
  }
  await page.getByRole('button', { name: 'تاريخ البداية' }).click()
  const cells = page.locator('.calendarPopup td [role=button]')
  await cells.first().waitFor()
  await page.locator('.calendarPopup header button').last().click()
  await page.screenshot({ path: '.data/schedule-phase2-after.png' })
  await cells.nth(12).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await page.goto(base)
  await page.mouse.wheel(0, 700)
  await page.locator('.siteHeader.scrolled').waitFor()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await page.locator('.scrollMeter').isVisible(), false)
  assert.deepEqual(errors, [])
  console.log(
    'PASS dropdowns, keyboard dismissal, filter removal, calendar navigation, scroll and reduced motion',
  )
} finally {
  await browser.close()
}
