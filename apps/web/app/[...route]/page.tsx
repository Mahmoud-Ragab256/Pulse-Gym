import { Portal } from '../portal'
import { notFound } from 'next/navigation'
import { pageNames } from '../tagging'
export async function generateMetadata({
  params,
}: {
  params: Promise<{ route: string[] }>
}) {
  const [root, slug] = (await params).route
  let title = pageNames[root]
  if (slug && ['exercises', 'trainers'].includes(root)) {
    try {
      const res = await fetch(
        (process.env.API_INTERNAL_URL || 'http://127.0.0.1:4101/api') +
          '/' +
          root,
        { next: { revalidate: 60 } },
      )
      if (res.ok)
        title =
          (await res.json()).find((item: any) => item.slug === slug)?.name ||
          title
    } catch {}
  }
  return {
    title: title + ' | PULSE GYM',
    robots: ['dashboard', 'admin', 'staff', 'register', 'login'].includes(root)
      ? { index: false, follow: false }
      : undefined,
  }
}
export default async function Page({
  params,
}: {
  params: Promise<{ route: string[] }>
}) {
  const { route } = await params
  if (!pageNames[route[0]]) notFound()
  return <Portal key={route.join('/')} path={route.join('/')} />
}
