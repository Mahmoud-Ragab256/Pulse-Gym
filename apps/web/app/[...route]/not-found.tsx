import Link from 'next/link'
export default function Missing() {
  return (
    <main className="wrap page">
      <h1>الصفحة غير موجودة</h1>
      <Link href="/">العودة إلى الرئيسية</Link>
    </main>
  )
}
