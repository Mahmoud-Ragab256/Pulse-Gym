import '@fontsource/cairo/arabic-400.css'
import '@fontsource/cairo/arabic-700.css'
import '@fontsource/cairo/arabic-900.css'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import './style.css'
import Link from 'next/link'
import { AccountLink } from './account-link'
import { Activity } from 'lucide-react'
import { Providers } from './store'
export const metadata = {
  title: 'PULSE GYM | نادي بَلس الرياضي',
  description: 'اكتشف حصص بَلس جيم وخطط العضوية ومكتبة التمارين.',
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <Providers>
          <header>
            <div className="bar">
              <Link className="brand" href="/" dir="ltr">
                <Activity /> PULSE<span>GYM</span>
              </Link>
              <nav>
                {[
                  ['/', 'الرئيسية'],
                  ['/about', 'عن النادي'],
                  ['/schedule', 'الحصص'],
                  ['/trainers', 'المدربون'],
                  ['/exercises', 'مكتبة التمارين'],
                  ['/plans', 'العضويات'],
                ].map(([url, t]) => (
                  <Link key={url} href={url}>
                    {t}
                  </Link>
                ))}
              </nav>
              <AccountLink />
            </div>
          </header>
          {children}
          <footer>
            <div className="wrap">
              <b dir="ltr">PULSE GYM</b>
              <a href="/contact">تواصل معنا</a>
              <small>نادي تجريبي · القاهرة، مصر</small>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  )
}
