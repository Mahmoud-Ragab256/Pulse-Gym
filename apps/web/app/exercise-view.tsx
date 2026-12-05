import { Choice } from './fields'
import Link from 'next/link'
import {
  Play,
  Search,
  SlidersHorizontal,
  ArrowUpLeft,
  RotateCcw,
} from 'lucide-react'
import { Player, stamp } from './cinema'
type Exercise = {
  id: string
  slug: string
  name: string
  muscle: string
  equipment: string
  level: string
  instructions: string[]
  description?: string
  mistakes?: string[]
  media: {
    poster: string
    duration: number
    url: string
    source: string
    creator: string
  }
}
const thumbnails = new Set(
  [
    'pushup',
    'squat',
    'lunge',
    'press',
    'curl',
    'split-jack',
    'stretch',
    'row',
    'jack',
    'raise',
    'plank',
    'lateral',
  ].map((s) => '/' + s + '.jpg'),
)
export function ExerciseCard({ exercise: e }: { exercise: Exercise }) {
  const poster = thumbnails.has(e.media.poster)
    ? '/thumbs' + e.media.poster.replace('.jpg', '.webp')
    : e.media.poster
  return (
    <Link className="tile exerciseCard" href={'/exercises/' + e.slug}>
      <div
        className="exercisePhoto"
        style={{ backgroundImage: 'url(' + JSON.stringify(poster) + ')' }}
      >
        <img loading="lazy" src={poster} alt="" />
        <span className="playBadge">
          <Play size={18} fill="currentColor" />
        </span>
        {e.media.duration > 0 && (
          <time dir="ltr">{stamp(e.media.duration)}</time>
        )}
      </div>
      <div className="exerciseBody">
        <small>{e.muscle}</small>
        <h3>{e.name}</h3>
        <div className="tags">
          <span>{e.equipment}</span>
          <span>{e.level}</span>
          <ArrowUpLeft size={18} />
        </div>
      </div>
    </Link>
  )
}
export function Library({
  rows,
  term,
  setTerm,
  filters,
  setFilters,
}: {
  rows: Exercise[]
  term: string
  setTerm: (v: string) => void
  filters: Record<string, string>
  setFilters: (v: Record<string, string>) => void
}) {
  const out = rows.filter(
    (e) =>
      e.name.includes(term.trim()) &&
      Object.entries(filters).every(
        ([k, v]) => !v || e[k as 'equipment'] === v,
      ),
  )
  const reset = () => {
    setTerm('')
    setFilters({})
  }
  return (
    <>
      <div className="filterTray">
        <label className="searchBox">
          <Search size={18} />
          <input
            aria-label="بحث باسم التمرين"
            placeholder="ابحث عن تمرين…"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
        </label>
        {Object.entries({
          muscle: 'كل العضلات',
          equipment: 'كل المعدات',
          level: 'كل المستويات',
        }).map(([k, text]) => (
          <Choice
            key={k}
            aria-label={text}
            value={filters[k] || ''}
            onValueChange={(next) => setFilters({ ...filters, [k]: next })}
          >
            <option value="">{text}</option>
            {Array.from(new Set(rows.map((e) => e[k as 'equipment']))).map(
              (o) => (
                <option key={o}>{o}</option>
              ),
            )}
          </Choice>
        ))}
        <button
          title="إعادة ضبط الفلاتر"
          aria-label="إعادة ضبط الفلاتر"
          onClick={reset}
        >
          <RotateCcw size={18} />
        </button>
      </div>
      <div className="filterTags">
        {Object.entries({ ...filters, term })
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <button
              key={k}
              aria-label={'إزالة ' + v}
              onClick={() =>
                k === 'term' ? setTerm('') : setFilters({ ...filters, [k]: '' })
              }
            >
              {v} ×
            </button>
          ))}
      </div>
      <p className="resultCount" role="status">
        <SlidersHorizontal size={15} /> التمارين المطابقة <b>{out.length}</b>
      </p>
      {out.length ? (
        <div key={out.map((e) => e.id).join(',')} className="grid exerciseGrid">
          {out.map((e) => (
            <ExerciseCard key={e.id} exercise={e} />
          ))}
        </div>
      ) : (
        <div className="emptyState">
          <Search />
          <h2>لا توجد تمارين مطابقة</h2>
          <p>جرّب اسمًا آخر أو اعرض المكتبة كاملة.</p>
          <button onClick={reset}>عرض كل التمارين</button>
        </div>
      )}
    </>
  )
}
export function ExerciseDetail({
  e,
  rows,
  children,
}: {
  e: Exercise
  rows: Exercise[]
  children: React.ReactNode
}) {
  const related = rows
    .filter(
      (x) =>
        x.id !== e.id && (x.muscle === e.muscle || x.equipment === e.equipment),
    )
    .slice(0, 3)
  return (
    <>
      <div className="detailGrid">
        <div>
          <Player key={e.id} media={e.media} />
          <p className="source">
            <a href={e.media.source}>مصدر العرض · {e.media.creator}</a>
          </p>
        </div>
        <aside className="panel exerciseFacts">
          <h2>تفاصيل التمرين</h2>
          <dl>
            {[
              ['العضلة المستهدفة', e.muscle],
              ['المعدات', e.equipment],
              ['المستوى', e.level],
              ...(e.media.duration
                ? [['مدة العرض', stamp(e.media.duration)]]
                : []),
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {children}
        </aside>
      </div>
      <section className="panel instructionPanel">
        <h2>خطوات الأداء</h2>
        {e.description && <p>{e.description}</p>}
        <ol>
          {e.instructions.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ol>
        <h3>أثناء التمرين</h3>
        <p>تحرّك بتحكّم وتجنّب الاندفاع أو حبس النفس. توقّف إذا شعرت بألم.</p>
        {!!e.mistakes?.length && (
          <>
            <h3>الأخطاء الشائعة</h3>
            <ul>
              {e.mistakes.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </>
        )}
      </section>
      {!!related.length && (
        <section>
          <div className="sectionHead">
            <h2>تمارين ذات صلة</h2>
            <Link href="/exercises">العودة للمكتبة</Link>
          </div>
          <div className="grid">
            {related.map((x) => (
              <ExerciseCard key={x.id} exercise={x} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}
export function SkeletonGrid() {
  return (
    <div className="grid" role="status" aria-label="جارٍ تحميل التمارين">
      {[1, 2, 3].map((i) => (
        <div key={i} className="skeleton" />
      ))}
    </div>
  )
}
