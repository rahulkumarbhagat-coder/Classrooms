import { useCallback, useMemo, useRef, useState } from 'react'
import { TriangleAlert, CircleHelp } from 'lucide-react'
import Modal from './Modal'
import { ConfirmContext } from './confirmContext'

export default function ConfirmProvider({ children }) {
  const [state, setState] = useState(null)
  const resolver = useRef(null)

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        resolver.current = resolve
        setState({ tone: 'default', confirmLabel: 'Confirm', cancelLabel: 'Cancel', ...options })
      }),
    [],
  )

  const close = useCallback((result) => {
    resolver.current?.(result)
    resolver.current = null
    setState((s) => (s ? { ...s, closing: true } : s))
  }, [])

  const value = useMemo(() => confirm, [confirm])
  const danger = state?.tone === 'danger'

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <Modal
        open={Boolean(state) && !state?.closing}
        onClose={() => close(false)}
        size="sm"
        hideClose
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => close(false)}>
              {state?.cancelLabel}
            </button>
            <button
              type="button"
              data-autofocus
              className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
              onClick={() => close(true)}
            >
              {state?.confirmLabel}
            </button>
          </>
        }
      >
        <div className="flex items-start gap-4">
          <span
            className={`grid size-11 shrink-0 place-items-center rounded-2xl ${
              danger ? 'bg-rose-50 text-rose-600' : 'bg-brand-50 text-brand-700'
            }`}
          >
            {danger ? <TriangleAlert size={22} /> : <CircleHelp size={22} />}
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold">{state?.title}</h2>
            {state?.message && <p className="mt-1.5 text-sm text-ink-500">{state.message}</p>}
          </div>
        </div>
      </Modal>
    </ConfirmContext.Provider>
  )
}
