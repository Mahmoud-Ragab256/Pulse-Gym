import Link from 'next/link'
import { notFound } from 'next/navigation'
import { areas } from '../../areas'
export function generateStaticParams() {
  return areas.map(({ slug }) => ({ slug }))
}
export const dynamicParams = true
export default async function Detail({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const area = areas.find((item) => item.slug === slug)
  if (!area) notFound()
  return (
    <main className="wrap page">
      <div className="crumb">
        <Link href="/">الرئيسية</Link> /{' '}
        <Link href="/training-areas">مساحات التدريب</Link> / {area.name}
      </div>
      <div className="splitFeature">
        <div>
          <small>{area.subtitle}</small>
          <h1>{area.name}</h1>
          <p>{area.description}</p>
          <h3>المعدات المتاحة</h3>
          <div className="tags">
            {area.equipment.map((e) => (
              <span key={e}>{e}</span>
            ))}
          </div>
          <h3>الأنشطة</h3>
          <p>{area.activities.join(' · ')}</p>
          <div className="actions">
            <Link className="btn" href="/plans">
              اكتشف العضويات
            </Link>
            <Link className="secondary" href="/training-areas">
              كل المساحات
            </Link>
          </div>
        </div>
        <img src={'/' + area.img + '.jpg'} alt={area.name} />
      </div>
    </main>
  )
}
