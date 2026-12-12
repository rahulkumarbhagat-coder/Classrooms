import { GraduationCap } from 'lucide-react'
import { motion } from 'framer-motion'
import { EASE } from '../ui/motion'

/** Gradient welcome banner at the top of both dashboards. */
export default function DashboardHero({ eyebrow, title, subtitle, children }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="relative overflow-hidden rounded-3xl bg-linear-to-br from-brand-700 via-brand-800 to-ink-950 p-5 text-white shadow-lift md:p-8 lg:p-10"
    >
      <span className="absolute -right-16 -top-20 size-72 rounded-full bg-brand-400/25 blur-3xl" aria-hidden="true" />
      <span className="absolute -bottom-24 left-1/4 size-64 rounded-full bg-sky-400/15 blur-3xl" aria-hidden="true" />
      <span
        className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:22px_22px]"
        aria-hidden="true"
      />
      <GraduationCap
        aria-hidden="true"
        className="absolute -bottom-6 right-4 hidden size-44 -rotate-12 text-white/[0.07] md:block lg:right-10 lg:size-56"
        strokeWidth={1.2}
      />

      <div className="relative max-w-2xl">
        {eyebrow && <p className="text-sm font-semibold text-brand-100/90">{eyebrow}</p>}
        <h1 className="text-h1 mt-1 !text-white">{title}</h1>
        {subtitle && <p className="mt-2 max-w-xl text-[15px] text-brand-50/85">{subtitle}</p>}
        {children && <div className="mt-5 flex flex-col gap-2.5 xs:flex-row xs:flex-wrap md:mt-6">{children}</div>}
      </div>
    </motion.section>
  )
}
