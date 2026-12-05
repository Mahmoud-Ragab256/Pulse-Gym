import 'dotenv/config'
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const base = process.env.WEB_ORIGIN || 'http://localhost:4271'
const browser = await chromium.launch({ channel: 'chrome' }),
  context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'reduce',
  }),
  page = await context.newPage()
let nextVisit = 0
page.on('response', (res) => {
  if (!new URL(res.url()).pathname.startsWith('/api/auth/')) return
  const h = res.headers()
  if (
    h['x-ratelimit-remaining'] !== undefined &&
    Number(h['x-ratelimit-remaining']) < 5
  )
    nextVisit = Number(h['x-ratelimit-reset']) * 1000 + 1000
})
const errors = []
let expectedMissing = false
page.on('response', (r) => {
  if (
    r.status() >= 400 &&
    !(
      expectedMissing &&
      r.status() === 404 &&
      r.url().includes('/invalid-area')
    )
  )
    errors.push(r.status() + ' ' + new URL(r.url()).pathname)
})
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text())
})
mkdirSync('.data/redesign', { recursive: true })
async function visit(path, selector = 'h1') {
  if (Date.now() < nextVisit)
    await new Promise((resolve) => setTimeout(resolve, nextVisit - Date.now()))
  await page.goto(base + path)
  await page.locator(selector).first().waitFor()
  await page.evaluate(() => document.fonts.ready)
}
async function widthOK(w, path) {
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  )
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > innerWidth,
  )
  if (overflow) {
    const diagnostic = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      viewport: innerWidth,
      elements: [...document.querySelectorAll('body *')]
        .filter(
          (e) =>
            e.getBoundingClientRect().left < 0 ||
            e.getBoundingClientRect().right > innerWidth,
        )
        .slice(0, 12)
        .map((e) => [
          e.tagName,
          e.className?.toString(),
          e.getBoundingClientRect().left,
          e.getBoundingClientRect().right,
        ]),
    }))
    throw new Error(
      'Overflow ' + w + ' ' + path + ' ' + JSON.stringify(diagnostic),
    )
  }
}
try {
  await visit('/')
  await page.screenshot({ path: '.data/redesign/after-home.png' })
  const logo = page.locator('header .brand')
  const colors = () =>
    logo.evaluate((l) => [
      getComputedStyle(l).color,
      getComputedStyle(l.querySelector('span')).color,
      getComputedStyle(l.querySelector('svg')).color,
    ])
  const initial = await colors()
  await logo.hover()
  assert.deepEqual(await colors(), initial)
  await logo.focus()
  assert.deepEqual(await colors(), initial)
  const foot = page.locator('footer .brand')
  await foot.hover()
  assert.equal(
    await foot.evaluate((el) => getComputedStyle(el).color),
    initial[0],
  )
  await foot.focus()
  assert.equal(
    await foot.evaluate((el) => getComputedStyle(el).color),
    initial[0],
  )
  await visit('/training-areas', '.areaCard')
  const urls = await page
    .locator('.areaCard')
    .evaluateAll((cards) => cards.map((c) => c.pathname))
  assert.equal(new Set(urls).size, 3)
  for (const u of urls) {
    await page
      .locator('a[href="' + u + '"]')
      .first()
      .click()
    await page.waitForURL(base + u)
    const title = await page.locator('.splitFeature h1').innerText()
    await page.reload()
    assert.equal(await page.locator('h1').innerText(), title)
    await page.goBack()
    await page.locator('.areaCard').first().waitFor()
    await page.goForward()
    await page.waitForURL(base + u)
    await page.locator('.splitFeature h1').waitFor()
    assert.equal(await page.locator('h1').innerText(), title)
    await visit('/training-areas', '.areaCard')
  }
  expectedMissing = true
  assert.equal(
    (await page.goto(base + '/training-areas/invalid-area')).status(),
    404,
  )
  expectedMissing = false
  const sessions = await (
    await context.request.get(base + '/api/classes')
  ).json()
  const widths = [320, 375, 768, 1024, 1440, 1920]
  for (const [p, s] of [
    ['/', 'h1'],
    ['/exercises', '.exerciseCard'],
    ['/exercises/push-up', 'video'],
    ['/training-areas/free-weights', '.splitFeature'],
    ['/about', '.splitFeature'],
    ['/contact', '.contactFacts'],
    ['/plans', '.view-plans article'],
    ['/trainers', '.trainerCard'],
    ['/trainers/trainer-0', '.splitFeature'],
    ['/schedule', '.scheduleTools'],
    ...(sessions.length ? [['/schedule/' + sessions[0].id, 'article']] : []),
    ['/login', 'form'],
    ['/register', 'form'],
  ]) {
    await visit(p, s)
    for (const w of widths) {
      await page.setViewportSize({ width: w, height: 940 })
      await widthOK(w, p)
      if (p === '/exercises/push-up') {
        const dims = await page.evaluate(() => [
          document.querySelector('.seekTrack').clientWidth,
          document.querySelector('.cinema').clientWidth,
        ])
        assert(dims[0] / dims[1] > 0.9)
      }
      if (
        ['/exercises', '/exercises/push-up'].includes(p) &&
        [1440, 375].includes(w)
      )
        await page.screenshot({
          path:
            '.data/redesign/after-' +
            (p === '/exercises' ? 'library' : 'player') +
            '-' +
            w +
            '.png',
        })
    }
    console.log('PASS all six widths', p)
  }
  await page.setViewportSize({ width: 375, height: 830 })
  await visit('/')
  await page.getByRole('button', { name: 'فتح القائمة' }).click()
  await page.locator('#main-navigation a[href="/exercises"]').click()
  await page.waitForURL('**/exercises')
  await page.getByLabel('بحث باسم التمرين').fill('zzzz')
  await page.locator('.emptyState').waitFor()
  await page.getByLabel('إعادة ضبط الفلاتر').click()
  assert.equal(await page.locator('.exerciseCard').count(), 12)
  const login = await context.request.post(base + '/api/auth/login', {
    data: {
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    },
  })
  assert.equal(login.status(), 201)
  for (const p of [
    '/admin',
    '/staff/check-in',
    '/admin/media',
    '/admin/classes',
    '/admin/members',
    '/admin/memberships',
    '/admin/attendance',
    '/admin/payments',
    '/admin/plans',
    '/admin/trainers',
    '/admin/exercises',
    '/admin/settings',
    '/dashboard',
    '/dashboard/profile',
    '/dashboard/workouts',
    '/dashboard/workouts/new',
    '/dashboard/bookings',
    '/dashboard/history',
    '/dashboard/favorites',
    '/dashboard/membership',
  ]) {
    await visit(p)
    await page.getByRole('button', { name: 'تسجيل الخروج' }).waitFor()
    for (const w of widths) {
      await page.setViewportSize({ width: w, height: 940 })
      await widthOK(w, p)
    }
  }
  assert.deepEqual(errors, [])
  console.log(
    'PASS logo, mobile navigation, filter reset, training area direct links, history, refresh, 404, staff screens and console',
  )
} finally {
  await browser.close()
}
