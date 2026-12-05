'use client'
import {
  animate,
  motion,
  useInView,
  useScroll,
  useReducedMotion,
} from 'motion/react'
import { useEffect, useRef } from 'react'
export function Reveal({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0.85, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: reduced ? 0 : 0.62 }}
    >
      {children}
    </motion.div>
  )
}

export function ScrollMeter() {
  const { scrollYProgress } = useScroll()
  useEffect(() => {
    const header = document.querySelector('.siteHeader')
    const sync = () => header?.classList.toggle('scrolled', window.scrollY > 16)
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    const pointer = (e: PointerEvent) => {
      if (
        e.pointerType !== 'mouse' ||
        matchMedia('(prefers-reduced-motion: reduce)').matches
      )
        return
      const card = (e.target as HTMLElement).closest<HTMLElement>(
        '.areaCard,.exerciseCard,.trainerCard',
      )
      if (card) {
        const r = card.getBoundingClientRect()
        card.style.setProperty(
          '--tilt',
          ((e.clientX - r.left) / r.width - 0.5) * 1.2 + 'deg',
        )
      }
    }
    const navigate = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href]')
      if (
        !a ||
        e.defaultPrevented ||
        e.button ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.shiftKey ||
        a.target ||
        a.origin !== location.origin ||
        a.pathname === location.pathname
      )
        return
      const route = document.querySelector('.routeEntrance')
      if (route)
        route.animate([{ opacity: 1 }, { opacity: 0.8 }], {
          duration: matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 0
            : 180,
        })
    }
    const magnet = (e: PointerEvent) => {
      const btn = (e.target as Element).closest<HTMLElement>('.btn')
      if (!btn || e.pointerType !== 'mouse') return
      const r = btn.getBoundingClientRect()
      btn.style.setProperty(
        '--mx',
        ((e.clientX - r.left) / r.width - 0.5) * 4 + 'px',
      )
      btn.style.setProperty(
        '--my',
        ((e.clientY - r.top) / r.height - 0.5) * 4 + 'px',
      )
    }
    document.addEventListener('click', navigate, true)
    document.addEventListener('pointerover', magnet)
    document.addEventListener('pointerover', pointer)
    return () => {
      window.removeEventListener('scroll', sync)
      document.removeEventListener('click', navigate, true)
      document.removeEventListener('pointerover', magnet)
      document.removeEventListener('pointerover', pointer)
    }
  }, [])
  return (
    <motion.div
      aria-hidden
      className="scrollMeter"
      style={{ scaleX: scrollYProgress }}
    />
  )
}
export function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLElement>(null),
    visible = useInView(ref, { once: true }),
    reduced = useReducedMotion()
  useEffect(() => {
    if (!visible || reduced) return
    const control = animate(0, value, {
      duration: 0.56,
      onUpdate: (n) => {
        if (ref.current) ref.current.textContent = String(Math.round(n))
      },
    })
    return () => control.stop()
  }, [visible, value, reduced])
  return <strong ref={ref}>{value}</strong>
}
