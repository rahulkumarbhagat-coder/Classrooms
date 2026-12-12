import { CircleAlert, CircleCheck, Info } from 'lucide-react'

const TONES = {
  error: { icon: CircleAlert, box: 'border-rose-200 bg-rose-50 text-rose-800', role: 'alert' },
  success: { icon: CircleCheck, box: 'border-brand-200 bg-brand-50 text-brand-900', role: 'status' },
  info: { icon: Info, box: 'border-sky-200 bg-sky-50 text-sky-900', role: 'status' },
}

/** Inline message for forms: errors (announced to screen readers), success and info. */
export default function FormAlert({ tone = 'error', children, className = '' }) {
  if (!children) return null
  const { icon: Icon, box, role } = TONES[tone]
  return (
    <div role={role} className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-medium ${box} ${className}`}>
      <Icon size={18} className="mt-0.5 shrink-0" />
      <span className="min-w-0">{children}</span>
    </div>
  )
}
