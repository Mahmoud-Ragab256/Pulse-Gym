'use client'
import { motion, useReducedMotion } from 'motion/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Activity, Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { AccountLink } from './account-link'
export function Logo() {
  return (
    <Link className="brand" href="/" dir="ltr" aria-label="PULSE GYM">
      <Activity aria-hidden="true" />
      PULSE<span>GYM</span>
    </Link>
  )
}
const links = [
  ['/', 'الرئيسية'],
  ['/training-areas', 'مساحات التدريب'],
  ['/schedule', 'الحصص'],
  ['/trainers', 'المدربون'],
  ['/exercises', 'مكتبة التمارين'],
  ['/plans', 'العضويات'],
]
export function Navigation() {
  const reduced = useReducedMotion()
  const path = usePathname(),
    [open, setOpen] = useState(false),
    toggle = useRef<HTMLButtonElement>(null),
    header = useRef<HTMLElement>(null)
  useEffect(() => {
    setOpen(false)
  }, [path])
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    const outside = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', esc)
    document.addEventListener('pointerdown', outside)
    return () => {
      document.removeEventListener('keydown', esc)
      document.removeEventListener('pointerdown', outside)
    }
  }, [open])
  return (
    <header className="siteHeader" ref={header}>
      <div className="bar">
        <Logo />
        <nav
          id="main-navigation"
          className={'mainNav ' + (open ? 'navOpen' : '')}
          aria-label="التنقل الرئيسي"
        >
          {links.map(([url, title], index) => (
            <Link
              href={url}
              key={url}
              style={{ '--i': index } as React.CSSProperties}
              onClick={() => setOpen(false)}
              aria-current={
                (url === '/' ? path === '/' : path.startsWith(url))
                  ? 'page'
                  : undefined
              }
            >
              {title}
              {(url === '/' ? path === '/' : path.startsWith(url)) && (
                <motion.i
                  aria-hidden
                  className="navIndicator"
                  layoutId="active-navigation"
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 420, damping: 36 }
                  }
                />
              )}
            </Link>
          ))}
        </nav>
        <div className="navActions">
          <AccountLink />
          <button
            className="menuButton"
            aria-controls="main-navigation"
            aria-expanded={open}
            aria-label={open ? 'إغلاق القائمة' : 'فتح القائمة'}
            ref={toggle}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}
