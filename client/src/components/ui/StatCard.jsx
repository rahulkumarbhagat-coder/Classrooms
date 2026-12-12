import { motion } from 'framer-motion'
import { fadeUp } from './motion'

const TONES = {
  brand: 'bg-brand-50 text-brand-700',
  sky: 'bg-sky-50 text-sky-700',
  amber: 'bg-amber-50 text-amber-700',
  violet: 'bg-violet-50 text-violet-700',
  rose: 'bg-rose-50 text-rose-700',
}

/** Number tile for dashboards. Wrap a group in a motion `stagger` parent to animate in. */
export default function StatCard({ icon: Icon, label, value, hint, tone = 'brand' }) {
  return (
    <motion.div variants={fadeUp} className="card card-pad flex flex-col items-start gap-3 xl:flex-row xl:items-center xl:gap-4">
      <span className={`grid size-11 shrink-0 place-items-center rounded-2xl md:size-12 ${TONES[tone]}`}>
        <Icon size={22} />
      </span>
      <div className="min-w-0 max-w-full">
        <p className="text-[13px] font-semibold text-ink-500">{label}</p>
        <p className="text-2xl font-extrabold leading-tight tracking-tight text-ink-950 md:text-[1.7rem]">
          {value}
        </p>
        {hint && <p className="text-xs leading-snug text-ink-400">{hint}</p>}
      </div>
    </motion.div>
  )
}
