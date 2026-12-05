import { Counter } from './motion'
import Link from 'next/link'
import {
  MapPin,
  Clock3,
  Mail,
  ArrowUpLeft,
  UserRound,
  Dumbbell,
} from 'lucide-react'
export function ClubPanel({ info, contact }: { info: any; contact: boolean }) {
  return (
    <div className="splitFeature clubFeature">
      <div>
        <h2>{contact ? 'استقبال النادي' : info.name}</h2>
        {!contact && (
          <p>
            تجمع بَلس جيم بين مساحات الأوزان الحرة، والتدريب الوظيفي، وصالة
            اللياقة. يمكنك حجز حصصك ومتابعة خطة تدريبك من حساب العضو.
          </p>
        )}
        <dl className="contactFacts">
          {[
            [MapPin, 'موقع الفرع', info.location],
            [Clock3, 'ساعات العمل', info.hours],
            [Mail, 'البريد الإلكتروني', info.contactEmail],
          ].map(([Icon, k, v]: any) => (
            <div key={k}>
              <Icon size={21} />
              <dt>{k}</dt>
              <dd>
                {k === 'البريد الإلكتروني' ? (
                  <a dir="ltr" href={'mailto:' + v}>
                    {v}
                  </a>
                ) : (
                  v
                )}
              </dd>
            </div>
          ))}
        </dl>
        <p>
          <small>معلومات فرع تجريبي.</small>
        </p>
        <Link
          className="secondary"
          href={contact ? '/plans' : '/training-areas'}
        >
          {contact ? 'عرض العضويات' : 'اكتشف مساحات التدريب'}{' '}
          <ArrowUpLeft size={18} />
        </Link>
      </div>
      <img
        src={contact ? '/gym.jpg' : '/strength.jpg'}
        alt="مساحة التدريب في النادي"
      />
    </div>
  )
}
export function Trainers({ rows, slug }: { rows: any[]; slug?: string }) {
  if (slug) {
    const t = rows.find((v) => v.slug === slug)
    return t ? (
      <div className="splitFeature">
        <div>
          <UserRound size={32} />
          <h2>{t.name}</h2>
          <div className="tags">
            <span>{t.specialty}</span>
          </div>
          <p>{t.bio}</p>
          <small>ملف مدرّب تجريبي</small>
          <div className="actions">
            <Link href="/schedule" className="btn">
              عرض جدول الحصص
            </Link>
          </div>
        </div>
        <img src="/gym.jpg" alt="صالة التدريب" />
      </div>
    ) : (
      <Link href="/trainers">العودة إلى المدربين</Link>
    )
  }
  return (
    <div className="grid trainerGrid">
      {rows.map((t) => (
        <Link
          className="panel trainerCard"
          key={t.id}
          href={'/trainers/' + t.slug}
        >
          <span className="profileIcon">
            <UserRound />
          </span>
          <h2>{t.name}</h2>
          <p>{t.specialty}</p>
          <div className="trainerBottom">
            <small>ملف مدرّب تجريبي</small>
            <ArrowUpLeft size={19} />
          </div>
        </Link>
      ))}
    </div>
  )
}
export function Stats({ values }: { values: [string, number][] }) {
  return (
    <div className="statGrid">
      {values.map(([label, count]) => (
        <div className="panel" key={label}>
          <Dumbbell size={18} />
          <Counter value={count} />
          <small>{label}</small>
        </div>
      ))}
    </div>
  )
}
