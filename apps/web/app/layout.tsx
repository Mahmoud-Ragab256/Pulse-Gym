import '@fontsource/cairo/arabic-400.css'
import '@fontsource/cairo/arabic-700.css'
import '@fontsource/cairo/arabic-900.css'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import './style.css'
import Link from 'next/link'
import './redesign.css'
import './media-ui.css'
import './portal-ui.css'
import { Logo, Navigation } from './navigation'
import './phase-two.css'
import { ArabicFields } from './fields'
import { ScrollMeter } from './motion'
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
          <ArabicFields>
            <ScrollMeter />
            <Navigation />
            {children}
            <footer>
              <div className="wrap">
                <Logo />
                <div className="footerLinks">
                  <Link href="/about">عن النادي</Link>
                  <Link href="/training-areas">مساحات التدريب</Link>
                  <Link href="/contact">تواصل معنا</Link>
                </div>
                <small>نادي تجريبي · القاهرة، مصر</small>
              </div>
            </footer>
          </ArabicFields>
        </Providers>
      </body>
    </html>
  )
}
