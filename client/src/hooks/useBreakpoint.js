import { startTransition, useEffect, useState } from 'react'

/**
 * Same idea as the `useBreakpoint` hook in one-cx: prefer CSS (Tailwind's
 * `md:` / `lg:`) for layout and use this only for *behaviour* (e.g. closing the
 * mobile drawer when the window grows to desktop).
 *
 *   mobile  < 768px
 *   tablet  768px – 1023px
 *   desktop >= 1024px   (open-ended on purpose)
 */
const QUERIES = {
  mobile: '(max-width: 767px)',
  tablet: '(min-width: 768px) and (max-width: 1023px)',
  desktop: '(min-width: 1024px)',
}

const read = () => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'desktop'
  if (window.matchMedia(QUERIES.mobile).matches) return 'mobile'
  if (window.matchMedia(QUERIES.tablet).matches) return 'tablet'
  return 'desktop'
}

export default function useBreakpoint() {
  const [breakpoint, setBreakpoint] = useState(read)

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined
    const mqls = Object.values(QUERIES).map((q) => window.matchMedia(q))
    const onChange = () => startTransition(() => setBreakpoint(read()))
    mqls.forEach((m) => m.addEventListener('change', onChange))
    return () => mqls.forEach((m) => m.removeEventListener('change', onChange))
  }, [])

  return breakpoint
}
