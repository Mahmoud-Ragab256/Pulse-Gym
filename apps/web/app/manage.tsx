'use client'
import { Choice } from './fields'
import { useState } from 'react'
import { api } from './store'
import { Player } from './player'
const fieldNames: Record<string, string> = {
  name: 'الاسم',
  slug: 'المعرّف في الرابط',
  amount: 'السعر بالقروش',
  days: 'عدد الأيام',
  visits: 'عدد الزيارات',
  benefits: 'المزايا، سطر لكل ميزة',
  specialty: 'التخصص',
  bio: 'نبذة المدرب',
  description: 'وصف الحصة',
  contactEmail: 'بريد الاستقبال',
  title: 'اسم الحصة',
  trainerId: 'المدرب',
  room: 'الصالة',
  start: 'البداية',
  end: 'النهاية',
  cutoff: 'آخر وقت للحجز',
  cancelCutoff: 'آخر وقت للإلغاء',
  capacity: 'السعة',
  status: 'حالة الحصة',
  hours: 'ساعات العمل',
  location: 'الموقع',
  muscle: 'العضلة',
  equipment: 'المعدات',
  level: 'المستوى',
  mediaId: 'الفيديو',
  instructions: 'خطوات التمرين، سطر لكل خطوة',
  published: 'منشور',
}
const templates: Record<string, any> = {
  plans: { name: '', amount: 0, days: 30, visits: null, benefits: [] },
  trainers: { name: '', slug: '', specialty: '', bio: '' },
  classes: {
    title: '',
    trainerId: '',
    description: '',
    room: '',
    start: '',
    end: '',
    cutoff: '',
    cancelCutoff: '',
    capacity: 12,
    status: 'Scheduled',
  },
  exercises: {
    name: '',
    slug: '',
    muscle: '',
    equipment: '',
    level: '',
    mediaId: '',
    instructions: [],
    published: false,
  },
  settings: { name: '', hours: '', location: '', contactEmail: '' },
}
export function Manage({ kind }: { kind: string }) {
  const { data = [], isLoading, error } = api.useReadQuery('manage/' + kind),
    [write, status] = api.useWriteMutation(),
    [item, I] = useState<any>(),
    [msg, M] = useState(''),
    [preview, V] = useState<any>()
  const trainers = api.useReadQuery('trainers', { skip: kind !== 'classes' }),
    media = api.useReadQuery('manage/media', { skip: kind !== 'exercises' })
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    try {
      if (kind === 'media') {
        const form = new FormData(e.currentTarget)
        await write({ path: 'manage/upload', body: form }).unwrap()
      } else {
        await write({
          path: 'manage/' + kind + '/' + item.id,
          body: item,
        }).unwrap()
        I(null)
      }
      M('تم الحفظ')
    } catch {
      M('تعذّر الحفظ. راجع الحقول والملفات.')
    }
  }
  return (
    <section>
      {isLoading && <p>جارٍ التحميل…</p>}
      {error && <p>تعذّر تحميل السجلات</p>}
      {kind === 'media' ? (
        <form className="panel form" onSubmit={submit}>
          {[
            ['video', 'فيديو MP4 أو WebM', 'video/mp4,video/webm'],
            ['poster', 'صورة الغلاف', 'image/jpeg,image/png'],
          ].map(([k, t, a]) => (
            <label key={k}>
              {t}
              <input type="file" name={k} accept={a} required />
            </label>
          ))}
          {[
            ['creator', 'صانع الفيديو'],
            ['source', 'رابط المصدر'],
            ['license', 'رابط الترخيص'],
          ].map(([k, t]) => (
            <label key={k}>
              {t}
              <input
                name={k}
                type={k === 'creator' ? 'text' : 'url'}
                required
              />
            </label>
          ))}
          <button className="btn" disabled={status.isLoading}>
            رفع الفيديو والغلاف
          </button>
        </form>
      ) : (
        kind !== 'settings' && (
          <button
            className="btn"
            onClick={() => I({ ...templates[kind], id: crypto.randomUUID() })}
          >
            إضافة سجل
          </button>
        )
      )}
      {item && (
        <form className="panel form" onSubmit={submit}>
          {Object.keys(templates[kind]).map((k) => {
            const value = item[k],
              set = (v: any) => I({ ...item, [k]: v })
            let field
            if (k === 'published')
              field = (
                <input
                  type="checkbox"
                  checked={!!value}
                  onChange={(e) => set(e.target.checked)}
                />
              )
            else if (k === 'instructions' || k === 'benefits')
              field = (
                <textarea
                  required
                  value={value.join('\n')}
                  onChange={(e) => set(e.target.value.split('\n'))}
                />
              )
            else if (k === 'trainerId' || k === 'mediaId' || k === 'status') {
              const options =
                k === 'trainerId'
                  ? trainers.data
                  : k === 'mediaId'
                    ? media.data
                    : [
                        { id: 'Scheduled', name: 'مجدولة' },
                        { id: 'Cancelled', name: 'ملغاة' },
                      ]
              field = (
                <Choice
                  required
                  aria-label={fieldNames[k]}
                  value={value}
                  onValueChange={(next) => set(next)}
                >
                  <option value="">اختر</option>
                  {options?.map((o: any) => (
                    <option key={o.id} value={o.id}>
                      {o.name || o.url}
                    </option>
                  ))}
                </Choice>
              )
            } else if (['start', 'end', 'cutoff', 'cancelCutoff'].includes(k))
              field = (
                <input
                  required
                  aria-label="UTC"
                  placeholder="2026-12-10T14:00:00Z"
                  value={value}
                  onChange={(e) => set(e.target.value)}
                />
              )
            else if (['amount', 'days', 'visits', 'capacity'].includes(k))
              field = (
                <input
                  type="number"
                  min="1"
                  required={k !== 'visits'}
                  value={value ?? ''}
                  onChange={(e) => set(e.target.value ? +e.target.value : null)}
                />
              )
            else
              field = (
                <input
                  required
                  value={value}
                  onChange={(e) => set(e.target.value)}
                />
              )
            return (
              <label key={k}>
                {fieldNames[k]}
                {field}
              </label>
            )
          })}
          <button className="btn" disabled={status.isLoading}>
            حفظ التغييرات
          </button>
        </form>
      )}
      {data.map((s: any) => (
        <article className="panel" key={s.id}>
          <h3>{s.name || s.title || s.url}</h3>
          {s.bookings && (
            <p>
              المشاركون ·{' '}
              {s.bookings.map((b: any) => b.user.name).join('، ') ||
                'لا توجد حجوزات'}
            </p>
          )}
          <button
            className="chip"
            onClick={() => (kind === 'media' ? V(s) : I(s))}
          >
            {kind === 'media' ? 'معاينة' : 'تعديل'}
          </button>
        </article>
      ))}
      {preview && <Player media={preview} />}
      <p role="status">{msg}</p>
    </section>
  )
}
