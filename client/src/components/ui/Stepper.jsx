import { Check } from 'lucide-react'

const STEPS = ['Create', 'Review', 'Publish']

/** Create -> Review -> Publish progress shown across the three quiz-building pages. */
export default function Stepper({ current = 0, className = '' }) {
  return (
    <ol className={`flex items-center ${className}`} aria-label="Quiz creation progress">
      {STEPS.map((label, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={label} className="flex flex-1 items-center last:flex-none" aria-current={active ? 'step' : undefined}>
            <span className="flex items-center gap-2.5">
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors ${
                  done ? 'bg-brand-600 text-white' : active ? 'bg-ink-900 text-white ring-4 ring-ink-900/10' : 'bg-ink-100 text-ink-400'
                }`}
              >
                {done ? <Check size={16} strokeWidth={3} /> : i + 1}
              </span>
              <span className={`text-sm font-semibold ${active ? 'text-ink-900' : 'text-ink-400'} ${active ? '' : 'hidden xs:inline'}`}>
                {label}
              </span>
            </span>
            {i < STEPS.length - 1 && <span className={`mx-3 h-0.5 flex-1 rounded-full ${done ? 'bg-brand-500' : 'bg-ink-100'}`} />}
          </li>
        )
      })}
    </ol>
  )
}
