import { useEffect } from 'react'

/** Prevents the page behind a modal / drawer from scrolling while `locked`. */
export default function useLockBodyScroll(locked = true) {
  useEffect(() => {
    if (!locked) return undefined
    const { overflow, paddingRight } = document.body.style
    const scrollbar = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`
    return () => {
      document.body.style.overflow = overflow
      document.body.style.paddingRight = paddingRight
    }
  }, [locked])
}
