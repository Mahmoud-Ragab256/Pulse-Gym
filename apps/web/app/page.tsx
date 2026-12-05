import { AreaCards } from './areas'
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
        <div className="heroPhoto" aria-hidden="true">
          <img src="/training.jpg" alt="" fetchPriority="high" />
        </div>
        <div className="wrap heroInner">
          <div className="eyebrow">
            <i /> نادي بَلس الرياضي <span>/</span> القاهرة
          </div>
          <h1>
            <span className="heroLine">
              <span>
                <b>قوّتك</b> <b>تبدأ</b>
              </span>
            </span>
            <span className="heroLine">
              <em>
                <b>من</b> <b>هنا.</b>
              </em>
            </span>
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
          <Link className="heroExplore" href="/training-areas">
            استكشف مساحات التدريب <ArrowUpLeft size={16} />
          </Link>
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
          <Link href="/training-areas">
            كل المساحات <ArrowLeft size={18} />
          </Link>
        </div>
        <AreaCards />
      </section>
      <Previews />
    </main>
  )
}
