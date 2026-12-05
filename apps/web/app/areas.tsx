import Link from 'next/link'
import { ArrowUpLeft } from 'lucide-react'
export const areas = [
  {
    slug: 'free-weights',
    img: 'weights',
    name: 'منطقة الأوزان الحرة',
    subtitle: 'تدريب القوة',
    description:
      'مساحة للحركات التي تتحكم فيها بمسار الوزن بنفسك، من الرفع بالبار إلى تمارين الدمبل.',
    equipment: ['بار', 'أقراص أوزان', 'دمبل'],
    activities: ['رفع الأوزان', 'تدريب القوة'],
  },
  {
    slug: 'functional-training',
    img: 'strength',
    name: 'التدريب الوظيفي',
    subtitle: 'الحركة والتحمّل',
    description:
      'مساحة مفتوحة لتدريب الجسم بحركات متتابعة تجمع بين القوة والتوازن والتحمّل.',
    equipment: ['حبال التدريب', 'مساحة أرضية مفتوحة'],
    activities: ['تمارين الحبال', 'تمارين وزن الجسم'],
  },
  {
    slug: 'fitness-floor',
    img: 'gym',
    name: 'صالة اللياقة',
    subtitle: 'اللياقة العامة',
    description:
      'صالة تجمع محطات التدريب المختلفة لتنتقل بينها حسب خطتك اليومية.',
    equipment: ['مقاعد تدريب', 'أجهزة لياقة'],
    activities: ['الإحماء', 'التدريب العام'],
  },
]
export function AreaCards() {
  return (
    <div className="grid areaGrid">
      {areas.map((a) => (
        <Link
          className="areaCard"
          href={'/training-areas/' + a.slug}
          key={a.slug}
        >
          <img loading="lazy" src={'/' + a.img + '.jpg'} alt="" />
          <div>
            <small>{a.subtitle}</small>
            <h3>{a.name}</h3>
          </div>
          <ArrowUpLeft />
        </Link>
      ))}
    </div>
  )
}
