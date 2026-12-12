import { useCallback, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import { ToastContext } from './toastContext'

const TONES = {
  success: { icon: CircleCheck, ring: 'text-brand-600 bg-brand-50' },
  error: { icon: CircleAlert, ring: 'text-rose-600 bg-rose-50' },
  info: { icon: Info, ring: 'text-sky-600 bg-sky-50' },
}

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const counter = useRef(0)

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), [])

  const push = useCallback(
    (type, message, { duration = 4500 } = {}) => {
      if (!message) return
      counter.current += 1
      const id = counter.current
      setToasts((list) => [...list.slice(-3), { id, type, message }])
      if (duration) setTimeout(() => dismiss(id), duration)
    },
    [dismiss],
  )

  const api = useMemo(
    () => ({
      success: (m, o) => push('success', m, o),
      error: (m, o) => push('error', m, { duration: 7000, ...o }),
      info: (m, o) => push('info', m, o),
    }),
    [push],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[120] flex flex-col items-center gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:inset-x-auto md:right-0 md:items-end md:p-6"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const { icon: Icon, ring } = TONES[t.type]
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                role={t.type === 'error' ? 'alert' : 'status'}
                className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border border-ink-100 bg-white p-3.5 shadow-lift"
              >
                <span className={`grid size-8 shrink-0 place-items-center rounded-xl ${ring}`}>
                  <Icon size={18} />
                </span>
                <p className="min-w-0 flex-1 pt-1 text-sm font-medium text-ink-800">{t.message}</p>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  aria-label="Dismiss"
                  className="btn btn-ghost btn-icon btn-sm -mr-1 -mt-0.5 shrink-0"
                >
                  <X size={16} />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}
