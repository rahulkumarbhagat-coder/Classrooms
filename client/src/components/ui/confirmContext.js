import { createContext, useContext } from 'react'

export const ConfirmContext = createContext(null)

/**
 * const confirm = useConfirm()
 * if (await confirm({ title: 'Delete class?', message: '...', confirmLabel: 'Delete', tone: 'danger' })) { ... }
 */
export const useConfirm = () => {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm must be used within <ConfirmProvider>')
  return ctx
}
