import Link from 'next/link'
export default function Missing() {
  return (
    <main className="wrap page">
      <div className="emptyState">
        <strong dir="ltr">404</strong>
        <h1>الصفحة غير موجودة</h1>
        <p>تحقّق من الرابط أو تابع من الصفحة الرئيسية.</p>
        <Link className="btn" href="/">
          العودة إلى الرئيسية
        </Link>
      </div>
    </main>
  )
}
