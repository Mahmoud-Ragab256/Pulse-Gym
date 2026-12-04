import { Portal } from '../portal'
export default async function Page({
  params,
}: {
  params: Promise<{ route: string[] }>
}) {
  return <Portal path={(await params).route.join('/')} />
}
