'use client'
import { Choice } from './fields'
import { useEffect, useState } from 'react'
import { Player } from './player'
import { api } from './store'
export function Workout({
  plan,
  exercises,
  uid,
}: {
  plan: any
  exercises: any[]
  uid: string
}) {
  const [name, N] = useState(plan?.name || ''),
    [items, I] = useState<any[]>(plan?.items || []),
    [session, S] = useState<any>(null),
    [now, clock] = useState(Date.now()),
    [msg, M] = useState(''),
    [write] = api.useWriteMutation()
  const key = 'pulse:workout:' + uid + ':' + (plan?.id || 'new')
  useEffect(() => {
    const s = localStorage.getItem(key)
    if (s) S(JSON.parse(s))
    else if (!plan) {
      const chosen = new URLSearchParams(location.search).get('exercise')
      if (exercises.some((e) => e.id === chosen))
        I([{ exerciseId: chosen, sets: 3, reps: 10, rest: 60, duration: 0 }])
    }
    const t = setInterval(() => clock(Date.now()), 500)
    return () => clearInterval(t)
  }, [key])
  function progress(s: any) {
    S(s)
    if (s) localStorage.setItem(key, JSON.stringify(s))
    else localStorage.removeItem(key)
  }
  async function save() {
    try {
      const p = await write({
        path: 'workout/' + (plan?.id || 'new'),
        body: { name, items },
      }).unwrap()
      location.href = '/dashboard/workouts/' + p.id
    } catch {
      M('تحقق من اسم التمرين والتكرارات')
    }
  }
  if (session) {
    const item = plan.items[session.index],
      ex = exercises.find((e) => e.id === item.exerciseId)
    return (
      <div className="panel">
        <h2>{ex?.name}</h2>
        {ex && <Player media={ex.media} />}
        <p>
          المجموعات {item.sets} · التكرارات {item.reps} · الراحة{' '}
          {session.until
            ? Math.max(0, Math.ceil((session.until - now) / 1000))
            : (session.left ?? item.rest)}{' '}
          ثانية
        </p>
        <div className="row">
          <button
            onClick={() =>
              progress({
                ...session,
                until: Date.now() + 1000 * (session.left ?? item.rest),
              })
            }
          >
            بدء الراحة
          </button>
          <button
            onClick={() =>
              progress({
                ...session,
                left: Math.max(
                  0,
                  Math.ceil((session.until - Date.now()) / 1000),
                ),
                until: null,
              })
            }
          >
            إيقاف الراحة
          </button>
          <button
            onClick={() =>
              progress({ ...session, left: item.rest, until: null })
            }
          >
            إعادة ضبط
          </button>
          <button
            className="btn"
            onClick={async () => {
              if (session.index + 1 < plan.items.length)
                progress({
                  ...session,
                  index: session.index + 1,
                  until: null,
                  left: null,
                })
              else
                try {
                  await write({
                    path: 'complete/' + plan.id,
                    body: { key: session.key },
                  }).unwrap()
                  progress(null)
                  location.href = '/dashboard/history'
                } catch {
                  M('تعذّر الحفظ، حاول مجدداً')
                }
            }}
          >
            إتمام التمرين
          </button>
        </div>
        {msg}
      </div>
    )
  }
  return (
    <div className="panel">
      <label>
        اسم الخطة <input value={name} onChange={(e) => N(e.target.value)} />
      </label>
      {items.map((it, i) => (
        <div className="panel" key={i}>
          <b>{exercises.find((e) => e.id === it.exerciseId)?.name}</b>
          <div className="row">
            {Object.entries({
              sets: 'المجموعات',
              reps: 'التكرارات',
              rest: 'الراحة بالثواني',
              duration: 'المدة بالثواني',
            }).map(([k, t]) => (
              <label key={k}>
                {t}
                <input
                  type="number"
                  style={{ width: 65 }}
                  value={it[k]}
                  onChange={(e) =>
                    I(
                      items.map((a, j) =>
                        j === i ? { ...a, [k]: +e.target.value } : a,
                      ),
                    )
                  }
                />
              </label>
            ))}
            <button
              disabled={!i}
              onClick={() => {
                const a = [...items]
                ;[a[i - 1], a[i]] = [a[i], a[i - 1]]
                I(a)
              }}
            >
              تقديم
            </button>
            <button onClick={() => I(items.filter((_, j) => j !== i))}>
              إزالة
            </button>
          </div>
        </div>
      ))}
      <Choice
        aria-label="إضافة تمرين"
        value=""
        onValueChange={(next) =>
          I([
            ...items,
            {
              exerciseId: next,
              sets: 3,
              reps: 10,
              rest: 60,
              duration: 0,
            },
          ])
        }
      >
        <option value="">أضف تمريناً</option>
        {exercises.map((e) => (
          <option key={e.id} value={e.id}>
            {e.name}
          </option>
        ))}
      </Choice>
      <div className="actions">
        <button className="btn" onClick={save}>
          حفظ الخطة
        </button>
        {plan && (
          <>
            <button
              onClick={() => progress({ key: crypto.randomUUID(), index: 0 })}
            >
              بدء الجلسة
            </button>
            <button
              onClick={async () => {
                await write({ path: 'archive/' + plan.id }).unwrap()
                location.href = '/dashboard/workouts'
              }}
            >
              حذف الخطة
            </button>
          </>
        )}
      </div>
      <p role="status">{msg}</p>
    </div>
  )
}
