'use client'
import Link from 'next/link'
import { useEffect, useState, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { useDispatch, useSelector } from 'react-redux'
import QRCode from 'qrcode'
import { api, search } from './store'
import { Reports, MemberDetails } from './reports'
import { Manage } from './manage'
import { Player } from './player'
import { Schedule } from './schedule'
import { downloadCard } from './card-download'
import { printRecord } from './print'
import { Workout } from './workout'
import { Scanner, labels, date } from './scanner'
const titles: Record<string, string> = {
  plans: 'خطط العضوية',
  about: 'عن النادي',
  contact: 'تواصل معنا',
  schedule: 'جدول الحصص',
  trainers: 'مدرّبو النادي',
  exercises: 'مكتبة التمارين',
  login: 'تسجيل الدخول',
  register: 'إنشاء حساب',
  dashboard: 'لوحة العضو',
  membership: 'عضويتي',
  card: 'بطاقة العضوية',
  workouts: 'خطط التمرين',
  bookings: 'حجوزاتي',
  favorites: 'تماريني المفضلة',
  history: 'سجل التمارين',
  profile: 'الملف الشخصي',
  admin: 'إدارة النادي',
  staff: 'مكتب الاستقبال',
  'check-in': 'تسجيل الحضور',
  members: 'الأعضاء',
  memberships: 'إدارة الاشتراكات',
  attendance: 'سجل الحضور',
  payments: 'المدفوعات',
  classes: 'إدارة الحصص',
  settings: 'إعدادات النادي',
  media: 'ملفات الفيديو',
}
function Card({ id }: { id: string }) {
  const { data } = api.useReadQuery('card/' + id),
    [img, I] = useState('')
  useEffect(() => {
    let live = true
    if (data?.token)
      QRCode.toDataURL(data.token, { width: 300, margin: 4 }).then((s) => {
        if (live) I(s)
      })
    return () => {
      live = false
    }
  }, [data?.token])
  if (!data) return <p>جارٍ تحميل البطاقة…</p>
  return (
    <article className="panel" id={'card-' + id}>
      <b>PULSE GYM</b>
      <h2>{data.name}</h2>
      <p>
        {data.terms.name} · {labels[data.status]}
      </p>
      <p dir="ltr">{data.id}</p>
      <p>
        {date(data.start)} — {date(data.end)}
      </p>
      <p>الزيارات المتبقية {data.remaining ?? 'غير محدودة'}</p>
      {data.token && img && (
        <>
          <img src={img} alt="رمز العضوية" />
          <div>
            <button className="chip" onClick={() => downloadCard(data, img)}>
              تنزيل البطاقة
            </button>{' '}
            <button onClick={() => printRecord('card-' + id)}>
              طباعة البطاقة أو حفظها PDF
            </button>
          </div>
        </>
      )}
    </article>
  )
}
export function Portal({ path }: { path: string }) {
  const [root, sub, detail] = path.split('/'),
    privatePage = ['admin', 'staff', 'dashboard'].includes(root),
    staff = root === 'staff' || root === 'admin',
    auth = root === 'login' || root === 'register'
  const viewer = api.useReadQuery('auth/status', {
    skip: root !== 'exercises' || !sub,
  })
  const me = api.useReadQuery('auth/me', { skip: !privatePage }),
    mine = api.useReadQuery('mine', {
      skip: staff || (!me.data && !viewer.data),
    }),
    [q, Q] = useState(''),
    [page, P] = useState(1),
    [filter, F] = useState<Record<string, string>>({}),
    [msg, M] = useState(''),
    [write, status] = api.useWriteMutation(),
    dispatch = useDispatch(),
    term = useSelector((s: any) => s.library.search)
  const dataKey =
    ({ schedule: 'classes', about: 'settings', contact: 'settings' } as any)[
      root
    ] || root
  const catalog = api.useReadQuery(dataKey, { skip: privatePage || auth }),
    ex = api.useReadQuery('exercises', { skip: sub !== 'workouts' }),
    overview = api.useReadQuery(
      'staff/overview?q=' + encodeURIComponent(q) + '&page=' + page,
      { skip: !staff || !me.data || me.data.role === 'MEMBER' },
    )
  const loggingOut = useRef(false)
  const form = useForm<any>()
  useEffect(() => {
    if (
      privatePage &&
      !loggingOut.current &&
      me.error &&
      'status' in me.error &&
      me.error.status === 401
    ) {
      sessionStorage.setItem(
        'pulse:return',
        location.pathname + location.search,
      )
      location.replace('/login')
    }
  }, [privatePage, me.error])
  async function act(p: string, body: any = {}, success = 'تم حفظ التغيير') {
    M('')
    try {
      const x = await write({ path: p, body }).unwrap()
      M(success)
      return x
    } catch (e: any) {
      if (e.status === 401) {
        sessionStorage.setItem('pulse:return', location.pathname)
        location.href = '/login'
      } else M(e.data?.message || 'تعذّر تنفيذ الطلب. حاول مجدداً.')
    }
  }
  function select(k: string, options: string[], label: string) {
    return (
      <select
        aria-label={label}
        value={filter[k] || ''}
        onChange={(e) => F({ ...filter, [k]: e.target.value })}
      >
        <option value="">{label}</option>
        {Array.from(new Set(options)).map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    )
  }
  const button = (t: string, onClick: () => any) => (
    <button className="chip" disabled={status.isLoading} onClick={onClick}>
      {t}
    </button>
  )
  const link = (u: string, t: string) => (
    <Link className="chip" key={u} href={u}>
      {t}
    </Link>
  )
  let content: React.ReactNode = null,
    title = titles[sub] || titles[root] || 'الصفحة غير موجودة'
  if (auth)
    content = (
      <form
        className="panel form"
        onSubmit={form.handleSubmit(async (b) => {
          const u = await act('auth/' + root, b)
          if (u) {
            dispatch(api.util.resetApiState())
            const back = sessionStorage.getItem('pulse:return')
            sessionStorage.removeItem('pulse:return')
            location.href =
              u.role === 'MEMBER'
                ? back?.startsWith('/') && !back.startsWith('//')
                  ? back
                  : '/dashboard'
                : u.role === 'ADMIN'
                  ? '/admin'
                  : '/staff/check-in'
          }
        })}
      >
        {(root === 'register'
          ? ['name', 'phone', 'email', 'password']
          : ['email', 'password']
        ).map((k) => (
          <label key={k}>
            {
              (
                {
                  name: 'الاسم',
                  phone: 'رقم الهاتف',
                  email: 'البريد الإلكتروني',
                  password: 'كلمة المرور',
                } as any
              )[k]
            }
            <input
              dir={k === 'name' ? 'rtl' : 'ltr'}
              type={
                k === 'password'
                  ? 'password'
                  : k === 'email'
                    ? 'email'
                    : k === 'phone'
                      ? 'tel'
                      : 'text'
              }
              required
              minLength={k === 'password' ? 8 : 1}
              {...form.register(k)}
            />
          </label>
        ))}
        <button className="btn" disabled={status.isLoading}>
          {title}
        </button>
        <p>
          {link(
            root === 'login' ? '/register' : '/login',
            root === 'login' ? 'إنشاء حساب جديد' : 'لدي حساب',
          )}
        </p>
      </form>
    )
  else if (privatePage) {
    const u = me.data,
      d = mine.data,
      o = overview.data
    if (!u)
      content = me.isError ? (
        <p>
          تعذّر التحقق من الحساب. {button('إعادة المحاولة', () => me.refetch())}
        </p>
      ) : (
        <p>جارٍ التحقق من الحساب…</p>
      )
    else if (
      staff &&
      (u.role === 'MEMBER' || (root === 'admin' && u.role !== 'ADMIN'))
    )
      content = <p>هذه الصفحة مخصصة لفريق النادي.</p>
    else if (
      root === 'admin' &&
      [
        'plans',
        'trainers',
        'classes',
        'exercises',
        'media',
        'settings',
      ].includes(sub)
    )
      content = <Manage kind={sub} />
    else if (staff && sub === 'check-in') content = <Scanner />
    else if (staff && o) {
      const ms = o.memberships
      content = (
        <>
          <div className="row">
            {['members', 'memberships', 'payments', 'attendance'].map((k) =>
              link('/' + root + '/' + k, titles[k]),
            )}
            {link('/staff/check-in', 'مسح بطاقة العضوية')}
            {u.role === 'ADMIN' &&
              [
                'plans',
                'classes',
                'trainers',
                'exercises',
                'media',
                'settings',
              ].map((k) => link('/admin/' + k, titles[k]))}
          </div>
          {!sub && <Reports kind="metrics" admin={u.role === 'ADMIN'} />}
          {sub === 'members' && (
            <>
              <label>
                بحث بالاسم أو الهاتف أو رقم العضوية{' '}
                <input
                  value={q}
                  onChange={(e) => {
                    Q(e.target.value)
                    P(1)
                  }}
                />
              </label>
              {o.members.map((m: any) => (
                <article className="panel" key={m.id}>
                  <b>{m.name}</b>
                  <p>
                    {m.phone} · {m.email}
                  </p>
                  <MemberDetails id={m.id} />
                  {ms
                    .filter((s: any) => s.userId === m.id)
                    .map((s: any) => (
                      <p key={s.id}>
                        {s.terms.name} · {labels[s.status]} · {s.id}
                      </p>
                    ))}
                </article>
              ))}
              {button('السابق', () => P(Math.max(page - 1, 1)))}{' '}
              {button('التالي', () => P(page + 1))}
            </>
          )}
          {sub === 'memberships' && (
            <div className="row">
              {select(
                'status',
                Object.keys(labels)
                  .filter((k) =>
                    [
                      'Pending',
                      'Active',
                      'Frozen',
                      'Expired',
                      'Cancelled',
                    ].includes(k),
                  )
                  .map((k) => labels[k]),
                'كل الحالات',
              )}
              {select(
                'remaining',
                ['تنتهي خلال أسبوع', 'زيارة واحدة أو أقل'],
                'فلترة الاشتراكات',
              )}
            </div>
          )}
          {(!sub || sub === 'memberships') &&
            ms
              .filter(
                (m: any) =>
                  (!filter.status || labels[m.status] === filter.status) &&
                  (!filter.remaining ||
                    (filter.remaining === 'تنتهي خلال أسبوع'
                      ? m.end &&
                        +new Date(m.end) > Date.now() &&
                        +new Date(m.end) < Date.now() + 604800000
                      : m.remaining !== null && m.remaining <= 1)),
              )
              .map((m: any) => (
                <article className="panel" key={m.id}>
                  <h3>
                    {m.user.name} · {m.terms.name}
                  </h3>
                  <p>
                    {labels[m.status]} · {m.terms.amount / 100} ج.م. · {m.id}
                  </p>
                  <div className="row">
                    {m.status === 'Pending' &&
                      button('تأكيد استلام المبلغ نقداً وتفعيل العضوية', () =>
                        act('staff/activate/' + m.id, { method: 'cash' }),
                      )}
                    {m.status !== 'Pending' &&
                      button('تجديد العضوية', async () => {
                        const p = await act('manage/renew/' + m.id)
                        if (
                          p &&
                          confirm(
                            date(p.start) +
                              ' — ' +
                              date(p.end) +
                              ' · ' +
                              p.amount / 100 +
                              ' ج.م.',
                          )
                        )
                          await act('manage/renew/' + m.id, {
                            confirm: true,
                            expectedStart: p.start,
                            expectedAmount: p.amount,
                          })
                      })}
                    {u.role === 'ADMIN' &&
                      m.status !== 'Pending' &&
                      Object.entries({
                        freeze: 'تجميد',
                        resume: 'استئناف',
                        cancel: 'إلغاء العضوية',
                        replace: 'استبدال الرمز',
                        revoke: 'إبطال الرمز',
                      })
                        .filter(([a]) =>
                          a === 'freeze'
                            ? m.status === 'Active'
                            : a === 'resume'
                              ? m.status === 'Frozen'
                              : true,
                        )
                        .map(([action, t]) => (
                          <span key={action}>
                            {button(t, () =>
                              act('staff/state/' + m.id, {
                                action,
                                ...(action === 'resume'
                                  ? {
                                      extensionDays: Number(
                                        prompt(
                                          'تمديد الصلاحية بعدد أيام',
                                          '0',
                                        ) || 0,
                                      ),
                                    }
                                  : {}),
                              }),
                            )}
                          </span>
                        ))}
                  </div>
                </article>
              ))}
          {(sub === 'payments' || sub === 'memberships') && (
            <div className="row">
              {button('السابق', () => P(Math.max(1, page - 1)))}
              <small>{page}</small>
              {button('التالي', () => P(page + 1))}
            </div>
          )}
          {sub === 'payments' &&
            o.payments.map((p: any) => (
              <article className="panel" id={'receipt-' + p.id} key={p.id}>
                <h3>إيصال {p.amount / 100} ج.م.</h3>
                <p>
                  {date(p.createdAt)} · {p.method} · {p.receipt}
                </p>
                {button('طباعة', () => printRecord('receipt-' + p.id))}{' '}
                {p.reversed
                  ? 'تم عكس الدفعة'
                  : u.role === 'ADMIN' &&
                    button('عكس الدفعة', () => act('manage/reverse/' + p.id))}
              </article>
            ))}
          {sub === 'attendance' && (
            <Reports kind="attendance" admin={u.role === 'ADMIN'} />
          )}
        </>
      )
    } else if (d) {
      const ms = d.memberships,
        plan = d.workouts.find((w: any) => w.id === detail)
      content = (
        <>
          <div className="row">
            {[
              'membership',
              'bookings',
              'workouts',
              'history',
              'favorites',
              'profile',
            ].map((k) => link('/dashboard/' + k, titles[k]))}
          </div>
          {(!sub || sub === 'membership') && !detail && (
            <>
              <h2>عضويتك الحالية</h2>
              {ms.map((m: any) => (
                <article key={m.id} className="panel">
                  <h3>
                    {m.terms.name} · {labels[m.status]}
                  </h3>
                  <p>
                    {m.status === 'Pending'
                      ? 'بانتظار الدفع والتفعيل في الاستقبال'
                      : date(m.start) + ' — ' + date(m.end)}
                  </p>
                  {m.qrEnabled &&
                    link('/dashboard/membership/card', 'عرض بطاقة العضوية')}
                </article>
              ))}
              {!ms.length && <p>اختر عضوية لبدء التدريب.</p>}
              {link('/plans', 'عرض العضويات')}
            </>
          )}
          {detail === 'card' &&
            ms
              .filter((m: any) => m.qrEnabled)
              .map((m: any) => <Card key={m.id} id={m.id} />)}
          {(!sub || sub === 'bookings') && (
            <>
              <h2>الحجوزات</h2>
              {d.bookings.map((b: any) => (
                <div key={b.id} className="panel">
                  {b.session.title} · {date(b.session.start)} ·{' '}
                  {b.session.status === 'Cancelled'
                    ? 'ملغاة'
                    : button('إلغاء الحجز', () => act('unbook/' + b.classId))}
                </div>
              ))}
              {!d.bookings.length && <p>ليس لديك حجوزات بعد.</p>}
              {link('/schedule', 'جدول الحصص')}
            </>
          )}
          {sub === 'workouts' &&
            (detail ? (
              ex.data && (detail === 'new' || plan) ? (
                <Workout plan={plan} exercises={ex.data} uid={u.id} />
              ) : (
                <p>جارٍ تحميل الخطة…</p>
              )
            ) : (
              <>
                <p>{link('/dashboard/workouts/new', 'إنشاء خطة تمرين')}</p>
                {d.workouts.map((w: any) => (
                  <p key={w.id}>
                    {link('/dashboard/workouts/' + w.id, w.name)}
                  </p>
                ))}
              </>
            ))}
          {!sub && (
            <section className="panel">
              <h3>نشاطك التدريبي</h3>
              <p>
                خطط محفوظة {d.workouts.length} · جلسات مكتملة {d.history.length}{' '}
                · تمارين مفضلة {d.favorites.length}
              </p>
              {d.history.slice(0, 3).map((s: any) => (
                <p key={s.id}>
                  {s.snapshot.name} · {date(s.createdAt)}
                </p>
              ))}
            </section>
          )}
          {sub === 'history' &&
            (d.history.length ? (
              d.history.map((h: any) => (
                <div className="panel" key={h.id}>
                  {h.snapshot.name} · {date(h.createdAt)}
                </div>
              ))
            ) : (
              <p>ستظهر جلساتك المكتملة هنا.</p>
            ))}
          {sub === 'favorites' && (
            <>
              {d.favorites.map((f: any) => (
                <p key={f.id}>
                  {link('/exercises/' + f.exercise.slug, f.exercise.name)}{' '}
                  {button('إزالة', () =>
                    act('favorite/' + f.exerciseId, { enabled: false }),
                  )}
                </p>
              ))}
              {link('/exercises', 'تصفح التمارين')}
            </>
          )}
          {sub === 'profile' && (
            <form
              className="panel form"
              onSubmit={form.handleSubmit((b) => act('auth/profile', b))}
            >
              <label>
                الاسم
                <input defaultValue={u.name} {...form.register('name')} />
              </label>
              <label>
                الهاتف
                <input defaultValue={u.phone} {...form.register('phone')} />
              </label>
              <button className="btn">حفظ</button>
            </form>
          )}
        </>
      )
    }
    if (u)
      content = (
        <>
          {content}
          <p>
            {button('تسجيل الخروج', async () => {
              loggingOut.current = true
              if (await act('auth/logout')) {
                Object.keys(localStorage)
                  .filter((k) => k.startsWith('pulse:workout:' + u.id + ':'))
                  .forEach((k) => localStorage.removeItem(k))
                dispatch(api.util.resetApiState())
                location.replace('/')
              } else loggingOut.current = false
            })}
          </p>
        </>
      )
  } else if (catalog.isLoading) content = <p>جارٍ التحميل…</p>
  else if (catalog.isError)
    content = (
      <p>
        تعذّر تحميل البيانات. {button('إعادة المحاولة', () => catalog.refetch())}
      </p>
    )
  else {
    const rows = catalog.data || []
    if (root === 'about' || root === 'contact')
      content = (
        <div className="panel">
          <img
            style={{ width: '100%', maxHeight: 380, objectFit: 'cover' }}
            src="/gym.jpg"
            alt="صالة التدريب"
          />
          <h2>{rows.name}</h2>
          <p>
            {rows.location} · {rows.hours}
          </p>
          <p>
            <a dir="ltr" href={'mailto:' + rows.contactEmail}>
              {rows.contactEmail}
            </a>
          </p>
          <small>معلومات فرع تجريبي.</small>
        </div>
      )
    if (root === 'plans')
      content = (
        <div className="grid">
          {rows.map((p: any) => (
            <article className="panel" key={p.id}>
              <h3>{p.name}</h3>
              <h2>
                {p.amount / 100} <small>ج.م.</small>
              </h2>
              <p>
                {p.days} يوماً ·{' '}
                {p.visits ? p.visits + ' زيارات' : 'زيارات غير محدودة'}
              </p>
              <ul>
                {p.benefits.map((s: string) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              <p>الدفع في النادي</p>
              <button
                className="btn"
                onClick={() =>
                  act(
                    'memberships/' + p.id,
                    {},
                    'تم إرسال طلبك. تابع حالته من لوحة العضو.',
                  )
                }
              >
                طلب العضوية
              </button>
            </article>
          ))}
        </div>
      )
    if (root === 'trainers')
      content = (
        <div className="grid">
          {rows
            .filter((t: any) => !sub || t.slug === sub)
            .map((t: any) => (
              <Link className="panel" key={t.id} href={'/trainers/' + t.slug}>
                <h2>{t.name}</h2>
                <p>{t.specialty}</p>
                {sub && <p>{t.bio}</p>}
                <small>ملف مدرّب تجريبي</small>
              </Link>
            ))}
        </div>
      )
    if (root === 'schedule') content = <Schedule rows={rows} act={act} />
    if (root === 'exercises') {
      const e = rows.find((v: any) => v.slug === sub)
      if (sub && e) {
        title = e.name
        content = (
          <>
            <Player media={e.media} />
            <p>
              {e.muscle} · {e.equipment} · {e.level}
            </p>
            <h2>خطوات الأداء</h2>
            <ol>
              {e.instructions.map((s: string) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <h3>أثناء التمرين</h3>
            <p>تحرّك بتحكّم وتجنّب الاندفاع أو حبس النفس. توقّف إذا شعرت بألم.</p>
            <div className="row">
              {button(
                mine.data?.favorites.some((f: any) => f.exerciseId === e.id)
                  ? 'إزالة من المفضلة'
                  : 'حفظ في المفضلة',
                () =>
                  act('favorite/' + e.id, {
                    enabled: !mine.data?.favorites.some(
                      (f: any) => f.exerciseId === e.id,
                    ),
                  }),
              )}
              {link(
                '/dashboard/workouts/new?exercise=' + encodeURIComponent(e.id),
                'أضف إلى خطة تمرين',
              )}
            </div>
            <p>
              <a href={e.media.source}>مصدر العرض · {e.media.creator}</a>
            </p>
          </>
        )
      } else {
        const out = rows.filter(
          (v: any) =>
            v.name.includes(term) &&
            Object.entries(filter).every(([k, f]) => !f || v[k] === f),
        )
        content = (
          <>
            <div className="row">
              <input
                aria-label="بحث باسم التمرين"
                placeholder="ابحث عن تمرين…"
                value={term}
                onChange={(e) => dispatch(search(e.target.value))}
              />
              {Object.entries({
                muscle: 'كل العضلات',
                equipment: 'كل المعدات',
                level: 'كل المستويات',
              }).map(([k, t]) => (
                <span key={k}>
                  {select(
                    k,
                    rows.map((e: any) => e[k]),
                    t,
                  )}
                </span>
              ))}
            </div>
            <div className="grid">
              {out.map((v: any) => (
                <Link key={v.id} className="tile" href={'/exercises/' + v.slug}>
                  <img src={v.media.poster} alt={v.name} />
                  <div className="tileBody">
                    <div>
                      <h3>{v.name}</h3>
                      <small>
                        {v.muscle} · {v.equipment}{' '}
                        {v.media.duration &&
                          ' · ' + v.media.duration + ' ثانية'}
                      </small>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            {!out.length && <p>لا توجد تمارين تطابق بحثك.</p>}
          </>
        )
      }
    }
  }
  return (
    <main className="wrap page">
      <h1>{title}</h1>
      {content}
      {msg && (
        <p className="message" role="status">
          {msg}
        </p>
      )}
    </main>
  )
}
