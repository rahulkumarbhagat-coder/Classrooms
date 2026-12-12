import { Check, LoaderCircle, Sparkles, X } from 'lucide-react'

const STAGES = [
  { at: 0, label: 'Reading your topic' },
  { at: 25, label: 'Drafting the questions' },
  { at: 55, label: 'Writing answer options' },
  { at: 80, label: 'Polishing the final quiz' },
]

/** Full-width progress card shown while the AI builds the quiz. */
export default function QuizLoader({ progress = 0, onCancel }) {
  const pct = Math.round(Math.min(100, Math.max(0, progress)))
  return (
    <div role="status" aria-live="polite" className="card card-pad mx-auto flex max-w-2xl flex-col items-center py-10 text-center md:py-14">
      <div className="relative mb-8 grid size-28 place-items-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-brand-400/20 [animation-duration:2.4s]" aria-hidden="true" />
        <span className="absolute inset-3 rounded-full bg-brand-100" aria-hidden="true" />
        <span className="relative grid size-20 animate-float place-items-center rounded-3xl bg-linear-to-br from-brand-400 to-brand-700 text-white shadow-glow">
          <Sparkles size={34} />
        </span>
      </div>

      <h2 className="text-h2">Generating your quiz…</h2>
      <p className="mt-1.5 max-w-sm text-sm text-ink-500">This usually takes 10–30 seconds. Photos and long topics can take a little longer.</p>

      <div className="mt-8 w-full max-w-md">
        <div className="mb-2 flex justify-between text-xs font-bold text-ink-500">
          <span>Progress</span>
          <span className="tabular-nums text-ink-900">{pct}%</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-ink-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-linear-to-r from-brand-500 to-teal-500 transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
        </div>

        <ul className="mt-6 space-y-2.5 text-left">
          {STAGES.map((stage, i) => {
            const next = STAGES[i + 1]?.at ?? 101
            const done = pct >= next
            const active = pct >= stage.at && pct < next
            return (
              <li key={stage.label} className={`flex items-center gap-3 text-sm font-semibold transition-colors ${done || active ? 'text-ink-900' : 'text-ink-300'}`}>
                <span className={`grid size-6 place-items-center rounded-full ${done ? 'bg-brand-600 text-white' : active ? 'bg-brand-100 text-brand-700' : 'bg-ink-100'}`}>
                  {done ? <Check size={14} strokeWidth={3} /> : active ? <LoaderCircle size={14} className="animate-spin" /> : null}
                </span>
                {stage.label}
              </li>
            )
          })}
        </ul>
      </div>

      <button type="button" onClick={onCancel} className="btn btn-outline mt-9">
        <X size={16} /> Cancel generation
      </button>
    </div>
  )
}
