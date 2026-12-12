import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import useLockBodyScroll from '../../hooks/useLockBodyScroll'

const SIZES = { sm: 'md:max-w-md', md: 'md:max-w-xl', lg: 'md:max-w-3xl' }
const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])'

function Panel({ onClose, title, description, footer, size, hideClose, children }) {
  const ref = useRef(null)
  const titleId = useId()
  const descId = useId()
  // Parents usually pass a fresh `onClose` every render; keep it in a ref so the
  // focus effect below runs exactly once per open instead of stealing focus again.
  const closeRef = useRef(onClose)
  useLockBodyScroll(true)

  useEffect(() => {
    closeRef.current = onClose
  })

  // Move focus into the dialog, trap Tab inside it, and give focus back on close.
  useEffect(() => {
    const node = ref.current
    const previous = document.activeElement
    const auto = node.querySelector('[data-autofocus]')
    ;(auto ?? node).focus({ preventScroll: true })

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeRef.current?.()
        return
      }
      if (e.key !== 'Tab') return
      const items = [...node.querySelectorAll(FOCUSABLE)]
      if (!items.length) {
        e.preventDefault()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      previous?.focus?.({ preventScroll: true })
    }
  }, [])

  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descId : undefined}
      tabIndex={-1}
      initial={{ opacity: 0, y: 28, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 28, scale: 0.98 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={`relative flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-lift outline-none md:max-h-[88svh] md:rounded-3xl ${SIZES[size]}`}
    >
      {(title || !hideClose) && (
        <div className="flex items-start justify-between gap-4 px-5 pt-5 md:px-7 md:pt-6">
          <div className="min-w-0">
            {title && (
              <h2 id={titleId} className="text-lg font-bold md:text-xl">
                {title}
              </h2>
            )}
            {description && (
              <p id={descId} className="mt-1 text-sm text-ink-500">
                {description}
              </p>
            )}
          </div>
          {!hideClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="btn btn-ghost btn-icon btn-sm -mr-2 -mt-1 shrink-0"
            >
              <X size={18} />
            </button>
          )}
        </div>
      )}
      <div className="overflow-y-auto px-5 py-4 md:px-7 md:py-5">{children}</div>
      {footer && (
        <div className="pb-safe flex flex-col-reverse gap-2 border-t border-ink-100 bg-ink-50/60 px-5 pt-4 sm:flex-row sm:justify-end md:px-7">
          {footer}
        </div>
      )}
    </motion.div>
  )
}

/**
 * Accessible dialog. A bottom sheet on phones, a centred dialog from `md:` up.
 * Rendered in a portal so page transforms can never break `position: fixed`.
 */
export default function Modal({
  open,
  onClose,
  title,
  description,
  footer,
  size = 'md',
  hideClose = false,
  dismissable = true,
  children,
}) {
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center md:items-center md:p-6">
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={dismissable ? onClose : undefined}
            className="absolute inset-0 bg-ink-950/55 backdrop-blur-[3px]"
          />
          <Panel
            onClose={dismissable ? onClose : undefined}
            title={title}
            description={description}
            footer={footer}
            size={size}
            hideClose={hideClose}
          >
            {children}
          </Panel>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
