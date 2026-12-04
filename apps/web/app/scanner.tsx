'use client'
import { useRef, useEffect, useState } from 'react'
import { api } from './store'
export const labels: Record<string, string> = {
  Active: 'سارية',
  Pending: 'قيد المراجعة',
  Frozen: 'مجمّدة',
  Expired: 'منتهية',
  Cancelled: 'ملغاة',
  Exhausted: 'نفدت الزيارات',
  Eligible: 'مؤهل للدخول',
  Already: 'تم تسجيل الحضور اليوم',
}
export function Scanner() {
  const v = useRef<HTMLVideoElement>(null),
    stop = useRef<() => void>(() => {}),
    mounted = useRef(false),
    [number, N] = useState(''),
    [result, R] = useState<any>(),
    [cred, C] = useState<any>(),
    [msg, M] = useState(''),
    [write, status] = api.useWriteMutation()
  const [search, Q] = useState('')
  const matches = api.useReadQuery(
    'staff/overview?q=' + encodeURIComponent(search),
    { skip: search.trim().length < 2 },
  )
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      stop.current()
    }
  }, [])
  async function resolve(body: any) {
    R(null)
    M('')
    try {
      const data = await write({ path: 'staff/resolve', body }).unwrap()
      C({ ...body, key: crypto.randomUUID() })
      R(data)
    } catch {
      M('رقم العضوية أو رمز البطاقة غير صالح')
    }
  }
  async function camera() {
    stop.current()
    M('')
    try {
      const { BrowserQRCodeReader } = await import('@zxing/browser')
      let seen = false
      const ctrl = await new BrowserQRCodeReader().decodeFromConstraints(
        { video: { facingMode: { ideal: 'environment' } } },
        v.current!,
        (res, _, control) => {
          if (res && !seen && mounted.current) {
            seen = true
            control.stop()
            void resolve({ token: res.getText() })
          }
        },
      )
      stop.current = () => ctrl.stop()
      if (!mounted.current) ctrl.stop()
    } catch {
      M('تعذّر فتح الكاميرا. تحقق من الإذن أو أدخل رقم العضوية.')
    }
  }
  return (
    <div className="panel">
      <video ref={v} muted playsInline style={{ maxWidth: 350 }} />
      <div className="row">
        <button className="btn" onClick={camera}>
          فتح الكاميرا
        </button>
        <button className="chip" onClick={() => stop.current()}>
          إغلاق الكاميرا
        </button>
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          resolve({ number })
        }}
      >
        <label>
          رقم العضوية{' '}
          <input value={number} onChange={(e) => N(e.target.value)} required />
        </label>
        <button>بحث</button>
      </form>
      <details>
        <summary>بحث بالاسم أو الهاتف</summary>
        <label>
          اسم العضو أو الهاتف{' '}
          <input value={search} onChange={(e) => Q(e.target.value)} />
        </label>
        {matches.currentData?.members.map((m: any) => (
          <div key={m.id}>
            <b>{m.name}</b>{' '}
            {matches.currentData.memberships
              .filter((x: any) => x.userId === m.id)
              .map((x: any) => (
                <button
                  key={x.id}
                  onClick={() => {
                    N(x.id)
                    resolve({ number: x.id })
                  }}
                >
                  {x.terms.name} · {labels[x.status]}
                </button>
              ))}
          </div>
        ))}
      </details>
      {result && (
        <div>
          <h3>
            {result.membership.user.name} · {labels[result.result]}
          </h3>
          <p dir="ltr">{result.membership.id}</p>
          <p>حالة العضوية · {labels[result.membership.status]}</p>
          {result.existing && (
            <p>الحضور السابق اليوم · {date(result.existing.createdAt)}</p>
          )}
          <p>
            تاريخ الانتهاء {date(result.membership.end)} · الزيارات{' '}
            {result.membership.remaining ?? 'غير محدودة'}
          </p>
          {result.result === 'Eligible' && (
            <button
              className="btn"
              disabled={status.isLoading}
              onClick={async () => {
                try {
                  await write({ path: 'staff/check-in', body: cred }).unwrap()
                  await resolve(cred)
                  M('تم تسجيل الحضور')
                } catch {
                  M('تعذّر تأكيد الحضور. أعد البحث.')
                }
              }}
            >
              تأكيد تسجيل الحضور
            </button>
          )}
        </div>
      )}
      <p role="status">{msg}</p>
    </div>
  )
}
export const date = (s: string) =>
  s
    ? new Date(s).toLocaleString('ar-EG', {
        timeZone: 'Africa/Cairo',
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '—'
