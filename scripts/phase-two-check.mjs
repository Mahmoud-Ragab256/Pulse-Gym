import 'dotenv/config'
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
  const login = await page.request.post(base + '/api/auth/login', {
    data: {
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    },
  })
  assert.equal(login.status(), 201)
  for (const [path, mode] of [
    ['/admin/classes', 'add'],
    ['/admin/exercises', 'add'],
    ['/admin/memberships', ''],
    ['/admin/members', 'details'],
    ['/dashboard/workouts/new', ''],
  ]) {
    await page.goto(base + path)
    if (mode === 'add')
      await page.getByRole('button', { name: 'إضافة سجل' }).click()
    if (mode === 'details') {
      const details = page.locator('summary').first()
      if (!(await page.locator('summary').count()))
        await page.waitForTimeout(600)
      if (!(await details.count())) continue
      await details.click()
    }
    const triggers = page.locator('.pulseChoice .fieldTrigger:visible')
    await triggers.first().waitFor()
    for (const button of await triggers.all()) {
      await button.click()
      const list = page.getByRole('listbox')
      await list.waitFor()
      const search = page.locator('.fieldPopup input')
      if (await search.isVisible()) {
        await search.fill('zzzzzz')
        await page.getByText('لا توجد نتائج', { exact: true }).waitFor()
        await search.fill('')
      }
      await page.keyboard.press('Escape')
      await list.waitFor({ state: 'hidden' })
    }
  }
  await page.goto(base + '/admin/attendance')
  for (const name of ['من', 'إلى']) {
    await page.getByRole('button', { name, exact: true }).click()
    await page.getByRole('dialog').waitFor()
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
  }
  assert.deepEqual(errors, [])
  console.log(
    'PASS dropdowns, keyboard dismissal, filter removal, calendar navigation, scroll and reduced motion',
  )
} finally {
  await browser.close()
}
