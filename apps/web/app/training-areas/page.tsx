import { AreaCards } from '../areas'
export const metadata = { title: 'مساحات التدريب | PULSE GYM' }
export default function Areas() {
  return (
    <main className="wrap page">
      <div className="pageHead">
        <h1>مساحات التدريب</h1>
        <p>تعرّف على المعدات والأنشطة في كل مساحة.</p>
      </div>
      <AreaCards />
    </main>
  )
}
