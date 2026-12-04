import { readFileSync } from 'fs'
import { db, password } from './shared'
async function seed() {
  for (const [id, name, amount, days, visits] of [
    ['visits', 'باقة الزيارات', 45000, 45, 10],
    ['monthly', 'العضوية الشهرية', 65000, 30, null],
    ['quarter', 'عضوية ثلاثة أشهر', 165000, 90, null],
  ] as const) {
    await db.membershipPlan.upsert({
      where: { id },
      update: {},
      create: {
        id,
        name,
        amount,
        days,
        visits,
        benefits: ['دخول صالة التدريب', 'حجز الحصص الجماعية'],
      },
    })
  }
  for (const [i, name] of ['عمر خالد', 'سارة أمين', 'نور علي'].entries()) {
    const slug = 'trainer-' + i,
      specialty = ['تدريب القوة', 'اللياقة الوظيفية', 'المرونة والتوازن'][i]
    const bio = [
      'يشرف عمر على حصص الأوزان الحرة، ويتدرّب المشاركون معه على ضبط الحركة قبل زيادة الحمل.',
      'تجمع سارة في حصصها بين تمارين وزن الجسم ومحطات اللياقة الوظيفية.',
      'تركّز نور على التوازن ومدى الحركة من خلال حصص المرونة الجماعية.',
    ][i]
    await db.trainer.upsert({
      where: { slug },
      update: {},
      create: { id: slug, slug, name, specialty, bio },
    })
    await db.trainer.updateMany({ where: { slug, bio: '' }, data: { bio } })
    for (let j = 0; j < 3; j++) {
      const start = new Date()
      start.setUTCDate(start.getUTCDate() + i + j + 1)
      start.setUTCHours(14 + j, 0, 0, 0)
      const id = slug + start.toISOString().slice(0, 10)
      await db.classSession.upsert({
        where: { id },
        update: {},
        create: {
          id,
          description:
            'حصة جماعية بإشراف المدرب تشمل الإحماء والتدريب والتهدئة.',
          title: specialty,
          trainerId: slug,
          room: 'الصالة الرئيسية',
          capacity: 12,
          start,
          end: new Date(+start + 3600000),
          cutoff: new Date(+start - 600000),
          cancelCutoff: new Date(+start - 3600000),
        },
      })
    }
  }
  await db.gymSettings.upsert({
    where: { id: 'gym' },
    update: {},
    create: {
      id: 'gym',
      name: 'بَلس جيم',
      hours: 'يومياً من ٦ صباحاً إلى ١٢ منتصف الليل',
      location: 'القاهرة، مصر',
    },
  })
  await db.mediaAsset.upsert({
    where: { id: 'pushup' },
    update: {},
    create: {
      id: 'pushup',
      url: '/pushup.mp4',
      poster: '/pushup.jpg',
      creator: 'Marine Corps Training and Education Command',
      source: 'https://www.dvidshub.net/video/638236/pushups',
      license: 'Public domain, per publisher',
    },
  })
  await db.exercise.upsert({
    where: { slug: 'push-up' },
    update: {},
    create: {
      id: 'push-up',
      slug: 'push-up',
      name: 'تمرين الضغط',
      muscle: 'الصدر',
      equipment: 'وزن الجسم',
      level: 'أساسي',
      mediaId: 'pushup',
      published: true,
      instructions: [
        'ضع يديك على الأرض أسفل كتفيك وامدد ساقيك.',
        'حافظ على استقامة جسمك أثناء ثني المرفقين.',
        'ادفع الأرض للعودة إلى وضع البداية بتحكّم.',
      ],
    },
  })
  const cues: Record<string, string[]> = {
    squat: [
      'قف وقدماك متباعدتان بعرض الكتفين.',
      'اثنِ الوركين والركبتين ثم قف بتحكم.',
    ],
    lunge: [
      'تقدّم بخطوة مع إبقاء الجذع منتصباً.',
      'اخفض الوركين ثم ادفع بالقدم الأمامية للعودة.',
    ],
    press: [
      'أمسك الدمبلين عند الكتفين.',
      'مد الذراعين فوق الرأس ثم اخفضهما بتحكم.',
    ],
    curl: [
      'ثبت المرفقين بجانب الجسم.',
      'اثنِ المرفقين لرفع الدمبلين ثم اخفضهما ببطء.',
    ],
    'split-jack': ['ابدأ بقدم أمام الأخرى.', 'اقفز بخفة وبدّل موضع القدمين.'],
    stretch: [
      'استلقِ وارفع الفخذ مع ثني الركبة.',
      'مد الركبة برفق ثم اثنها من جديد.',
    ],
    row: [
      'اثنِ الوركين مع ثبات الظهر.',
      'اسحب الدمبلين نحو الجذع ثم اخفضهما بتحكم.',
    ],
    jack: [
      'ابدأ والقدمان متقاربتان.',
      'اقفز وافتح القدمين مع رفع الذراعين ثم عد إلى البداية.',
    ],
    raise: [
      'استلقِ واثنِ إحدى الركبتين.',
      'ارفع الساق المستقيمة ثم أنزلها بتحكم.',
    ],
    plank: [
      'اسند جسمك على اليدين وأصابع القدمين.',
      'ارفع ذراعاً مع ثبات الحوض ثم بدّل الجانب.',
    ],
    lateral: [
      'ابدأ واقفاً وخذ خطوة جانبية.',
      'اخفض الوركين في وضع القرفصاء ثم قف.',
    ],
  }
  for (const m of JSON.parse(
    readFileSync('apps/api/prisma/media.json', 'utf8'),
  )) {
    const media = {
      url: m.url,
      duration: m.duration,
      poster: m.poster,
      creator: m.creator,
      source: m.source,
      license: m.license,
    }
    await db.mediaAsset.upsert({
      where: { id: m.slug },
      create: { id: m.slug, ...media },
      update: media,
    })
    if (m.slug === 'pushup') continue
    const data = {
      name: m.name,
      muscle: m.muscle,
      equipment: m.equipment,
      level: 'أساسي',
      mediaId: m.slug,
      published: true,
      instructions: cues[m.slug],
    }
    await db.exercise.upsert({
      where: { slug: m.slug },
      create: { id: m.slug, slug: m.slug, ...data },
      update: data,
    })
  }
  for (const role of ['ADMIN', 'RECEPTIONIST']) {
    const email = process.env[role + '_EMAIL'],
      pw = process.env[role + '_PASSWORD']
    if (email && pw)
      await db.user.upsert({
        where: { email },
        create: { email, password: password(pw), name: role, phone: '', role },
        update: {},
      })
  }
}
seed().finally(() => db.$disconnect())
