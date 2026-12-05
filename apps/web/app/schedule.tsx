'use client'
import { Choice, DateControl } from './fields'
import Link from 'next/link'
import { useState } from 'react'
import { api } from './store'
import { date } from './scanner'
const key = (t: Date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(t)
export function Schedule({
  rows,
  act,
  sessionId,
}: {
  rows: any[]
  sessionId?: string
  act: (p: string, b: any, m: string) => Promise<any>
}) {
  const [start, S] = useState(key(new Date())),
    [week, W] = useState(true),
    [trainer, T] = useState(''),
    [type, Y] = useState('')
  const auth = api.useReadQuery('auth/status'),
    mine = api.useReadQuery('mine', { skip: !auth.data })
  const until = new Date(start + 'T12:00:00Z')
  until.setUTCDate(until.getUTCDate() + (week ? 6 : 0))
  const end = Number.isFinite(+until) ? key(until) : start
  const list = rows.filter((s) => {
    if (sessionId) return s.id === sessionId
    const d = key(new Date(s.start))
    return (
      d >= start &&
      d <= end &&
      (!trainer || s.trainerId === trainer) &&
      (!type || s.title === type)
    )
  })
  return (
    <>
      {!sessionId && (
        <div className="row scheduleTools">
          <button
            className="chip"
            aria-pressed={!week}
            onClick={() => W(false)}
          >
            عرض اليوم
          </button>
          <button className="chip" aria-pressed={week} onClick={() => W(true)}>
            عرض الأسبوع
          </button>
          <DateControl
            aria-label="تاريخ البداية"
            value={start}
            onValueChange={(next) => S(next || key(new Date()))}
          />
          <Choice
            aria-label="المدرب"
            value={trainer}
            onValueChange={(next) => T(next)}
          >
            <option value="">كل المدربين</option>
            {rows
              .filter(
                (s, i) =>
                  rows.findIndex((t) => t.trainerId === s.trainerId) === i,
              )
              .map((s) => (
                <option key={s.trainerId} value={s.trainerId}>
                  {s.trainer.name}
                </option>
              ))}
          </Choice>
          <Choice
            aria-label="نوع الحصة"
            value={type}
            onValueChange={(next) => Y(next)}
          >
            <option value="">كل الحصص</option>
            {Array.from(new Set<string>(rows.map((s) => s.title))).map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Choice>
        </div>
      )}
      {!sessionId && (trainer || type) && (
        <div className="filterTags">
          {trainer && (
            <button onClick={() => T('')}>
              إزالة {rows.find((s) => s.trainerId === trainer)?.trainer.name} ×
            </button>
          )}
          {type && <button onClick={() => Y('')}>إزالة {type} ×</button>}
          <button
            onClick={() => {
              T('')
              Y('')
              W(true)
              S(key(new Date()))
            }}
          >
            إعادة ضبط الفلاتر
          </button>
        </div>
      )}
      {!list.length && <p>لا توجد حصص في الفترة المحددة.</p>}
      {list.map((s) => {
        const booked = mine.data?.bookings.some((b: any) => b.classId === s.id),
          seats = s.capacity - s._count.bookings
        return (
          <article key={s.id} className="panel">
            <h3>
              {sessionId ? (
                s.title
              ) : (
                <Link href={'/schedule/' + s.id}>{s.title} ↖</Link>
              )}
            </h3>
            <p>{s.description}</p>
            <p>
              {s.trainer.name} · {s.room} · {date(s.start)} –{' '}
              {new Date(s.end).toLocaleTimeString('ar-EG', {
                timeZone: 'Africa/Cairo',
                hour: 'numeric',
                minute: 'numeric',
              })}
            </p>
            <small>
              آخر حجز {date(s.cutoff)} · آخر إلغاء {date(s.cancelCutoff)}
            </small>
            <p>
              {s.status === 'Cancelled' ? (
                'الحصة ملغاة'
              ) : booked ? (
                'لديك حجز مؤكد'
              ) : new Date(s.end) <= new Date() ? (
                'انتهت الحصة'
              ) : !seats ? (
                'الحصة مكتملة'
              ) : new Date(s.cutoff) <= new Date() ? (
                'أُغلق الحجز'
              ) : (
                <button
                  className="btn"
                  onClick={() => act('book/' + s.id, {}, 'تم حجز مقعدك')}
                >
                  حجز مقعد · {seats} متاح
                </button>
              )}
            </p>
          </article>
        )
      })}
    </>
  )
}
