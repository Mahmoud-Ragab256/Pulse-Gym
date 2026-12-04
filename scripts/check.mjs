import 'dotenv/config'
import { readFileSync, unlinkSync } from 'node:fs'
import { resolve as resolvePath, basename } from 'node:path'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { spawn, execFileSync } from 'node:child_process'
import { PrismaClient } from '@prisma/client'
const url = new URL(process.env.DATABASE_URL),
  schema = 'test_' + randomUUID().replaceAll('-', '')
url.searchParams.set('schema', schema)
const env = {
  ...process.env,
  DATABASE_URL: url.href,
  API_PORT: '25442',
  MEDIA_DIR: resolvePath('.data', 'test-media'),
  MEDIA_BUCKET: '',
  ADMIN_EMAIL: 'admin@test.example',
  ADMIN_PASSWORD: randomUUID(),
  RECEPTIONIST_EMAIL: 'desk@test.example',
  RECEPTIONIST_PASSWORD: randomUUID(),
}
const db = new PrismaClient({ datasourceUrl: url.href }),
  base = 'http://127.0.0.1:' + env.API_PORT + '/api/'
let child
async function call(path, body, cookie, expected) {
  const res = await fetch(base + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const json = await res.json()
  if (expected)
    assert.equal(res.status, expected, path + ' ' + JSON.stringify(json))
  return {
    status: res.status,
    data: json,
    cookie: res.headers.get('set-cookie')?.split(';')[0],
  }
}
try {
  execFileSync(
    process.execPath,
    [
      'node_modules/prisma/build/index.js',
      'migrate',
      'deploy',
      '--schema',
      'apps/api/prisma/schema.prisma',
    ],
    { env, stdio: 'pipe' },
  )
  execFileSync(process.execPath, ['apps/api/dist/seed.js'], { env })
  child = spawn(process.execPath, ['apps/api/dist/main.js'], {
    env,
    stdio: 'ignore',
  })
  for (let i = 0; i < 80; i++) {
    try {
      await call('plans')
      break
    } catch {
      await new Promise((r) => setTimeout(r, 200))
    }
  }
  const admin = (
    await call(
      'auth/login',
      { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD },
      null,
      201,
    )
  ).cookie
  const desk = (
    await call(
      'auth/login',
      { email: env.RECEPTIONIST_EMAIL, password: env.RECEPTIONIST_PASSWORD },
      null,
      201,
    )
  ).cookie
  async function setup(n) {
    const account = {
      name: 'Test ' + n,
      email: n + '@test.example',
      phone: '01000000000',
      password: randomUUID(),
    }
    const u = await call('auth/register', account, null, 201),
      c = (await call('auth/login', account, null, 201)).cookie
    const m = (await call('memberships/visits', {}, c, 201)).data
    await call('staff/activate/' + m.id, { method: 'cash' }, desk, 201)
    await call('staff/activate/' + m.id, { method: 'cash' }, desk, 409)
    return {
      c,
      m,
      uid: u.data.id,
      token: (await call('card/' + m.id, undefined, c, 200)).data.token,
    }
  }
  const a = await setup('one'),
    b = await setup('two')
  const resolve = async () =>
    (await call('staff/resolve', { token: a.token }, desk, 201)).data.result
  assert.equal(await resolve(), 'Eligible')
  await call('staff/resolve', { token: a.token }, a.c, 403)
  assert.ok((await call('card/' + a.m.id, undefined, b.c)).status >= 400)
  await call('staff/state/' + a.m.id, { action: 'freeze' }, desk, 403)
  await call('staff/state/' + a.m.id, { action: 'freeze' }, admin, 201)
  assert.equal(await resolve(), 'Frozen')
  await call('staff/state/' + a.m.id, { action: 'resume' }, admin, 201)
  const retryKey = randomUUID()
  const scan = (key = randomUUID()) =>
    call('staff/check-in', { token: a.token, key }, desk, 201)
  const scans = await Promise.all([scan(retryKey), scan(), scan()])
  assert.equal(new Set(scans.map((x) => x.data.id)).size, 1)
  assert.equal(await resolve(), 'Already')
  const balance = async () =>
    (await db.membership.findUnique({ where: { id: a.m.id } })).remaining
  assert.equal(await balance(), 9)
  await Promise.all(
    [1, 2].map(() => call('staff/correct/' + scans[0].data.id, {}, admin, 201)),
  )
  assert.equal(await balance(), 10)
  await call('staff/check-in', { token: a.token, key: retryKey }, desk, 201)
  assert.equal(await balance(), 10)
  await scan()
  assert.equal(await balance(), 9)
  const s = await db.classSession.findFirst()
  await db.classSession.update({ where: { id: s.id }, data: { capacity: 1 } })
  const booking = await Promise.all(
    [a, b].map((u) => call('book/' + s.id, {}, u.c)),
  )
  assert.deepEqual(booking.map((x) => x.status).sort(), [201, 409])
  const winner = booking[0].status === 201 ? a : b
  await call('book/' + s.id, {}, winner.c, 409)
  await call('unbook/' + s.id, {}, winner.c, 201)
  assert.equal(await db.booking.count(), 0)
  const w = (
      await call(
        'workout/new',
        {
          name: 'قوة',
          items: [
            { exerciseId: 'push-up', sets: 2, reps: 8, rest: 30, duration: 0 },
          ],
        },
        a.c,
        201,
      )
    ).data,
    key = randomUUID()
  await Promise.all(
    [1, 2].map(() => call('complete/' + w.id, { key }, a.c, 201)),
  )
  assert.equal(await db.workoutSession.count(), 1)
  assert.equal((await call('mine', undefined, b.c)).data.history.length, 0)
  await call('staff/state/' + a.m.id, { action: 'replace' }, admin, 201)
  await call('staff/resolve', { token: a.token }, desk, 404)
  for (const [values, result] of [
    [{ status: 'Cancelled' }, 'Cancelled'],
    [{ status: 'Active', remaining: 0 }, 'Exhausted'],
    [{ status: 'Active', end: new Date(0) }, 'Expired'],
  ]) {
    await db.membership.update({ where: { id: b.m.id }, data: values })
    assert.equal(
      (await call('staff/resolve', { token: b.token }, desk, 201)).data.result,
      result,
    )
    await call(
      'staff/check-in',
      { token: b.token, key: randomUUID() },
      desk,
      409,
    )
  }
  assert.equal(
    (
      await fetch(base + 'manage/upload', {
        method: 'POST',
        headers: { cookie: a.c },
      })
    ).status,
    403,
  )
  await call('auth/logout', {}, a.c, 201)
  await call('auth/me', undefined, a.c, 401)
  const proposal = (await call('manage/renew/' + a.m.id, {}, desk, 201)).data
  const renewal = (
    await call(
      'manage/renew/' + a.m.id,
      {
        confirm: true,
        expectedStart: proposal.start,
        expectedAmount: proposal.amount,
      },
      desk,
      201,
    )
  ).data
  assert.equal(renewal.start, proposal.start)
  assert.equal(renewal.status, 'Pending')
  await call('staff/activate/' + renewal.id, { method: 'card' }, desk, 201)
  const receipt = await db.paymentRecord.findUnique({
    where: { membershipId: renewal.id },
  })
  await call('manage/reverse/' + receipt.id, {}, desk, 403)
  await call('manage/reverse/' + receipt.id, {}, admin, 201)
  await call('manage/reverse/' + receipt.id, {}, admin, 201)
  assert.equal(
    await db.auditEvent.count({
      where: { recordId: receipt.id, action: 'reverse-payment' },
    }),
    1,
  )
  assert.equal(
    (await call('reports/metrics', undefined, desk, 200)).data.amount,
    90000,
  )
  assert.equal(
    (await call('reports/attendance', undefined, desk, 200)).data.count,
    2,
  )
  console.log(
    'PASS renewal period preview and preservation, card payment, auditable reversal and reception reports',
  )
  const upload = new FormData()
  upload.set(
    'video',
    new Blob([readFileSync('apps/web/public/pushup.mp4')], {
      type: 'video/mp4',
    }),
    'sample.mp4',
  )
  upload.set(
    'poster',
    new Blob([readFileSync('apps/web/public/pushup.jpg')], {
      type: 'image/jpeg',
    }),
    'sample.jpg',
  )
  upload.set('creator', 'Test')
  upload.set('source', 'https://example.test/video')
  upload.set('license', 'https://example.test/license')
  const uploaded = await fetch(base + 'manage/upload', {
    method: 'POST',
    headers: { cookie: admin, 'x-pulse-upload': '1' },
    body: upload,
  })
  const asset = await uploaded.json()
  assert.equal(uploaded.status, 201, JSON.stringify(asset))
  try {
    assert(asset.duration > 0)
    const res = await fetch(new URL(asset.url, base), {
      headers: { Range: 'bytes=0-15' },
    })
    assert.equal(res.status, 206)
    assert.equal((await res.arrayBuffer()).byteLength, 16)
    await call(
      'manage/exercises/sample',
      {
        name: 'تمرين فحص',
        slug: 'sample',
        muscle: 'الصدر',
        equipment: 'وزن الجسم',
        level: 'أساسي',
        mediaId: asset.id,
        instructions: ['اتبع العرض'],
        published: true,
      },
      admin,
      201,
    )
  } finally {
    for (const ref of [asset.url, asset.poster])
      unlinkSync(resolvePath(env.MEDIA_DIR, basename(ref)))
  }
  console.log(
    'PASS authorized media upload, validated duration, publication and byte-range delivery',
  )
  if (process.env.CHECK_UI === '1') {
    const { journey } = await import('./journey.mjs')
    await journey(base, env)
  }
  const { day } = await import('../apps/api/dist/shared.js')
  assert.equal(day(new Date('2026-12-01T21:59:59Z')), '2026-12-01')
  assert.equal(day(new Date('2026-12-01T22:00:00Z')), '2026-12-02')
  console.log(
    'PASS authentication, activation, payments, booking race, isolation, visit deduction, daily uniqueness, correction, status rejection, revocation, workout retries, Cairo midnight, upload authorization and logout',
  )
} finally {
  child?.kill()
  await db.$executeRawUnsafe('DROP SCHEMA IF EXISTS "' + schema + '" CASCADE')
  await db.$disconnect()
}
