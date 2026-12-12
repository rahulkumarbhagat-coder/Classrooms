import { GraduationCap } from 'lucide-react'

/** QuizCraft mark + wordmark. `tone="light"` is for use on dark backgrounds. */
export default function Logo({ tone = 'dark', size = 'md', className = '' }) {
  const tile = size === 'lg' ? 'size-11 rounded-2xl' : 'size-9 rounded-xl'
  const icon = size === 'lg' ? 24 : 20
  const text = size === 'lg' ? 'text-2xl' : 'text-xl'
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span
        className={`grid ${tile} shrink-0 place-items-center bg-linear-to-br from-brand-400 to-brand-700 text-white shadow-glow`}
      >
        <GraduationCap size={icon} strokeWidth={2.2} aria-hidden="true" />
      </span>
      <span
        className={`${text} font-extrabold tracking-tight ${tone === 'light' ? 'text-white' : 'text-ink-950'}`}
      >
        Quiz<span className={tone === 'light' ? 'text-brand-300' : 'text-brand-600'}>Craft</span>
      </span>
    </span>
  )
}
