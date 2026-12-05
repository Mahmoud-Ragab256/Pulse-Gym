'use client'
import { Choice, DateControl } from './fields'
import { useState } from 'react'
import { api } from './store'
import { date, labels } from './scanner'
export function Reports({ kind, admin }: { kind: string; admin: boolean }) {
  const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Cairo',
    }).format(new Date()),
    [from, F] = useState(today),
    [to, T] = useState(today),
    [q, Q] = useState(''),
    [page, P] = useState(1),
    [msg, M] = useState(''),
    [write] = api.useWriteMutation(),
    [load] = api.useLazyReadQuery()
  const query = new URLSearchParams({ from, to, q }).toString(),
    endpoint = 'reports/' + kind + '?' + query,
    { data, error } = api.useReadQuery(endpoint + '&page=' + page)
  async function download() {
    try {
      let rows: any[] = []
      for (let p = 1; ; p++) {
        const x = await load(endpoint + '&page=' + p).unwrap()
        rows = rows.concat(x.rows)
        if (rows.length >= x.count || !x.rows.length) break
      }
      const escape = (v: string) =>
        '"' +
        String(v)
          .replace(/^[=+@-]/, "'$&")
          .replaceAll('"', '""') +
        '"'
      const csv = [
        ['الاسم', 'تاريخ النادي', 'الوقت', 'الزيارات', 'تصحيح'],
        ...rows.map((a) => [
          a.user.name,
          a.day,
          a.createdAt,
          a.deducted,
          a.corrected || '',
        ]),
      ]
        .map((r) => r.map(escape).join(','))
        .join('\r\n')
      const url = URL.createObjectURL(
        new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }),
      )
      const a = document.createElement('a')
      a.href = url
      a.download = 'attendance.csv'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 500)
    } catch {
      M('تعذّر تصدير السجل')
    }
  }
  return (
    <div className="panel">
      <div className="row">
        <label>
          من{' '}
          <DateControl
            aria-label="من"
            value={from}
            onValueChange={(next) => {
              F(next)
              P(1)
            }}
          />
        </label>
        <label>
          إلى{' '}
          <DateControl
            aria-label="إلى"
            value={to}
            onValueChange={(next) => {
              T(next)
              P(1)
            }}
          />
        </label>
        {kind === 'attendance' && (
          <>
            <input
              aria-label="بحث عن عضو"
              placeholder="اسم العضو أو هاتفه"
              value={q}
              onChange={(e) => {
                Q(e.target.value)
                P(1)
              }}
            />
            <button onClick={download}>تصدير CSV</button>
          </>
        )}
      </div>
      {error && <p>تعذّر تحميل التقرير، تحقق من التواريخ.</p>}
      {data &&
        (kind === 'metrics' ? (
          <div className="grid">
            {Object.entries({
              active: 'عضويات سارية',
              pending: 'طلبات معلّقة',
              today: 'حضور اليوم',
              expiring: 'تنتهي خلال أسبوع',
              classes: 'حصص قادمة',
              amount: 'مدفوعات الفترة (ج.م.)',
            }).map(([k, t]) => (
              <div className="panel" key={k}>
                <small>{t}</small>
                <h2>{k === 'amount' ? data[k] / 100 : data[k]}</h2>
              </div>
            ))}
          </div>
        ) : (
          <>
            <p>{data.count} سجل</p>
            {data.rows.map((a: any) => (
              <article className="panel" key={a.id}>
                <b>{a.user.name}</b>
                <p>
                  {date(a.createdAt)} · زيارات مخصومة {a.deducted}
                </p>
                {a.corrected
                  ? 'تم تصحيح الحضور'
                  : admin && (
                      <button
                        onClick={async () => {
                          try {
                            await write({
                              path: 'staff/correct/' + a.id,
                            }).unwrap()
                            M('تم التصحيح')
                          } catch {
                            M('تعذّر التصحيح')
                          }
                        }}
                      >
                        عكس تسجيل الحضور
                      </button>
                    )}
              </article>
            ))}
            <button disabled={page === 1} onClick={() => P(page - 1)}>
              السابق
            </button>{' '}
            <button
              disabled={page * 50 >= data.count}
              onClick={() => P(page + 1)}
            >
              التالي
            </button>
          </>
        ))}
      <p role="status">{msg}</p>
    </div>
  )
}
export function MemberDetails({ id }: { id: string }) {
  const { data } = api.useReadQuery('reports/member/' + id),
    plans = api.useReadQuery('plans'),
    [write] = api.useWriteMutation(),
    [text, T] = useState(''),
    [msg, M] = useState('')
  async function save(path: string, body: any) {
    try {
      await write({ path: 'reports/member/' + id + '/' + path, body }).unwrap()
      M('تم الحفظ')
      T('')
    } catch {
      M('تعذّر تنفيذ الطلب')
    }
  }
  return (
    data && (
      <details>
        <summary>سجل العضو والملاحظات</summary>
        {data.memberships.map((m: any) => (
          <div key={m.id}>
            <b>
              {m.terms.name} · {labels[m.status]}
            </b>
            <p>
              {m.qrEnabled ? 'بطاقة صالحة' : 'لا يوجد رمز فعّال'} · {date(m.end)}
            </p>
            {m.payments.map((p: any) => (
              <p key={p.id}>
                {p.amount / 100} ج.م. · {date(p.createdAt)}
              </p>
            ))}
          </div>
        ))}
        <p>سجل الحضور</p>
        {data.attendance.map((a: any) => (
          <small key={a.id}>{date(a.createdAt)} · </small>
        ))}
        <p>ملاحظات الموظفين</p>
        {data.notes.map((n: any) => (
          <p key={n.id}>{n.details.text}</p>
        ))}
        <label>
          ملاحظة <input value={text} onChange={(e) => T(e.target.value)} />
        </label>
        <button disabled={!text.trim()} onClick={() => save('note', { text })}>
          حفظ الملاحظة
        </button>
        <p>
          <Choice
            aria-label="طلب عضوية للعضو"
            value=""
            onValueChange={(next) => save('request', { planId: next })}
          >
            <option value="">طلب عضوية للعضو</option>
            {plans.data?.map((p: any) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Choice>
        </p>
        <p>{msg}</p>
      </details>
    )
  )
}
