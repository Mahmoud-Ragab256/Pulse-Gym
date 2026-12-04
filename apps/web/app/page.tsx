import { Previews } from './previews'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowUpLeft,
  MapPin,
  Clock3,
  CalendarDays,
  Dumbbell,
  UsersRound,
  Activity,
} from 'lucide-react'
const facilities = [
  ['weights', 'منطقة الأوزان الحرة', 'قوة وتحكّم مع كل تكرار'],
  ['strength', 'التدريب الوظيفي', 'حركة متكاملة للجسم'],
  ['gym', 'صالة اللياقة', 'أجهزة متنوعة لتمرينك اليومي'],
]
export default async function Home() {
  const settings = await fetch(
    (process.env.API_INTERNAL_URL || 'http://127.0.0.1:4101/api') + '/settings',
    { next: { revalidate: 60 } },
  )
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
  return (
    <main>
      <section className="hero">
        <div className="heroPhoto" />
        <div className="wrap heroInner">
          <div className="eyebrow">
            <i /> نادي بَلس الرياضي <span>/</span> القاهرة
          </div>
          <h1>
            قوّتك تبدأ
            <br />
            <em>من هنا.</em>
          </h1>
          <p>
            مساحة للتدريب، ومدربون بجانبك، وحصص تناسب إيقاعك.
            <br />
            ابدأ رحلتك مع بَلس جيم.
          </p>
          <div className="actions">
            <Link className="btn" href="/plans">
              اكتشف العضويات <ArrowLeft />
            </Link>
            <Link className="secondary" href="/schedule">
              <CalendarDays size={18} /> جدول الحصص
            </Link>
          </div>
          <div className="photoLabel" dir="ltr">
            <Activity /> PULSE TRAINING CLUB
          </div>
        </div>
      </section>
      <div className="info">
        <div className="wrap">
          <span>
            <MapPin /> {settings?.location || 'القاهرة، مصر'}
          </span>
          <span>
            <Clock3 /> {settings?.hours || 'ساعات العمل متاحة لدى الاستقبال'}
          </span>
          <Link href="/contact">
            معلومات النادي <ArrowUpLeft size={15} />
          </Link>
        </div>
      </div>
      <section className="wrap section">
        <div className="eyebrow">
          <i /> داخل النادي
        </div>
        <div className="sectionHead">
          <h2>مساحات التدريب</h2>
          <Link href="/about">
            اكتشف النادي <ArrowLeft size={18} />
          </Link>
        </div>
        <div className="grid">
          {facilities.map(([img, name, sub], i) => {
            const Icon = [Dumbbell, Activity, UsersRound][i]
            return (
              <Link href="/about" className="tile" key={img}>
                <img src={'/' + img + '.jpg'} alt={name} />
                <div className="tileBody">
                  <Icon />
                  <div>
                    <h3>{name}</h3>
                    <small>{sub}</small>
                  </div>
                  <ArrowUpLeft />
                </div>
              </Link>
            )
          })}
        </div>
      </section>
      <section className="wrap section">
        <h2>خطّط لتمرينك القادم</h2>
        <div className="grid">
          {[
            ['/plans', 'العضويات', 'اختر بين العضوية الزمنية وباقات الزيارات.'],
            ['/schedule', 'الحصص الجماعية', 'تعرّف على مواعيد الحصص والمدربين.'],
            [
              '/exercises',
              'مكتبة التمارين',
              'شاهد طريقة أداء الحركة خطوة بخطوة.',
            ],
          ].map(([u, t, d]) => (
            <Link className="panel" key={u} href={u}>
              <h3>{t}</h3>
              <p>{d}</p>
              <ArrowLeft />
            </Link>
          ))}
        </div>
      </section>
      <Previews />
    </main>
  )
}
