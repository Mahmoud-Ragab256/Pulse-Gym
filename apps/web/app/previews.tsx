import { Reveal } from './motion'
import Link from 'next/link'
import { ArrowLeft, Clock3, UserRound, Play } from 'lucide-react'
async function list(path: string) {
  try {
    const r = await fetch(
      (process.env.API_INTERNAL_URL || 'http://127.0.0.1:4101/api') +
        '/' +
        path,
      { next: { revalidate: 60 }, signal: AbortSignal.timeout(2500) },
    )
    return r.ok ? await r.json() : []
  } catch {
    return []
  }
}
export async function Previews() {
  const [plans, classes, trainers, exercises] = await Promise.all(
    ['plans', 'classes', 'trainers', 'exercises'].map(list),
  )
  return (
    <>
      {[
        [
          'العضويات',
          '/plans',
          plans.map((p: any) => [
            p.name,
            p.amount / 100 + ' ج.م. · ' + p.days + ' يوماً',
            '/plans',
          ]),
        ],
        [
          'الحصص القادمة',
          '/schedule',
          classes
            .filter(
              (s: any) =>
                s.status === 'Scheduled' && new Date(s.start) > new Date(),
            )
            .slice(0, 3)
            .map((s: any) => [
              s.title,
              new Date(s.start).toLocaleString('ar-EG', {
                timeZone: 'Africa/Cairo',
                weekday: 'long',
                hour: 'numeric',
                minute: 'numeric',
              }) +
                ' · ' +
                s.trainer.name,
              '/schedule/' + s.id,
            ]),
        ],
        [
          'فريق التدريب',
          '/trainers',
          trainers
            .slice(0, 3)
            .map((t: any) => [t.name, t.specialty, '/trainers/' + t.slug]),
        ],
        [
          'مكتبة التمارين',
          '/exercises',
          exercises
            .slice(0, 3)
            .map((e: any) => [
              e.name,
              e.muscle + ' · ' + e.equipment,
              '/exercises/' + e.slug,
              e.media.poster,
            ]),
        ],
      ].map(([title, url, rows]: any) => (
        <section key={url} className="wrap section">
          <div className="sectionHead">
            <h2>{title}</h2>
            <Link href={url}>
              عرض الكل <ArrowLeft size={17} />
            </Link>
          </div>
          <Reveal>
            <div className="grid">
              {rows.map(([name, detail, href, img]: string[]) => (
                <Link className="tile" key={name + detail} href={href}>
                  {img && <img src={img} alt={name} />}
                  <div className="tileBody">
                    {url === '/trainers' ? (
                      <UserRound />
                    ) : img ? (
                      <Play />
                    ) : (
                      <Clock3 />
                    )}
                    <div>
                      <h3>{name}</h3>
                      <small>{detail}</small>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </Reveal>
        </section>
      ))}
    </>
  )
}
