import { motion } from 'framer-motion'
import { BadgeCheck, Brain, TrendingUp, Users, Zap } from 'lucide-react'
import Logo from '../ui/Logo'
import loginImage from '../../pages/AuthPages/assets/login-image.png'
import { EASE } from '../ui/motion'

const FEATURES = [
  { icon: Brain, text: 'AI writes the questions from a topic, notes or a photo' },
  { icon: Zap, text: 'Instant grading, even for written answers' },
  { icon: Users, text: 'Classrooms with one-tap invite codes' },
]

function Hero() {
  return (
    <aside className="relative hidden h-svh overflow-hidden bg-brand-950 text-white lg:sticky lg:top-0 lg:flex">
      <img
        src={loginImage}
        alt=""
        loading="lazy"
        className="absolute inset-0 size-full object-cover opacity-40 mix-blend-luminosity"
      />
      <div className="absolute inset-0 bg-linear-to-br from-brand-900/90 via-brand-950/85 to-ink-950" />
      <div className="absolute -left-24 top-1/3 size-96 rounded-full bg-brand-500/30 blur-3xl" aria-hidden="true" />
      <div className="absolute -right-24 bottom-0 size-96 rounded-full bg-sky-500/20 blur-3xl" aria-hidden="true" />

      <div className="relative z-10 flex w-full flex-col justify-between p-10 xl:p-14">
        <Logo tone="light" size="lg" />

        <div className="max-w-xl">
          <motion.h2
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE }}
            className="text-display !text-white"
          >
            Quizzes that{' '}
            <span className="bg-linear-to-r from-brand-300 to-teal-200 bg-clip-text text-transparent">
              write themselves.
            </span>
          </motion.h2>
          <p className="mt-5 max-w-md text-base text-brand-50/80 xl:text-lg">
            Describe a topic, drop in a photo of your notes, and QuizCraft builds, grades and tracks the
            whole quiz for your class.
          </p>
          <ul className="mt-8 space-y-3.5">
            {FEATURES.map(({ icon: Icon, text }, i) => (
              <motion.li
                key={text}
                initial={{ opacity: 0, x: -14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, ease: EASE, delay: 0.25 + i * 0.1 }}
                className="flex items-center gap-3 text-sm text-brand-50/90 xl:text-[15px]"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15">
                  <Icon size={18} className="text-brand-200" />
                </span>
                {text}
              </motion.li>
            ))}
          </ul>
        </div>

        <div className="relative h-32">
          <div className="glass absolute bottom-0 left-0 flex animate-float items-center gap-3 rounded-2xl !border-white/20 !bg-white/10 p-3.5 pr-5 text-white shadow-lift">
            <span className="grid size-10 place-items-center rounded-xl bg-brand-400/20 text-brand-200">
              <BadgeCheck size={22} />
            </span>
            <div>
              <p className="text-sm font-bold">Quiz ready</p>
              <p className="text-xs text-brand-100/80">10 questions · 8 seconds</p>
            </div>
          </div>
          <div className="glass absolute bottom-10 left-52 flex animate-float-slow items-center gap-3 rounded-2xl !border-white/20 !bg-white/10 p-3.5 pr-5 text-white shadow-lift xl:left-60">
            <span className="grid size-10 place-items-center rounded-xl bg-sky-400/20 text-sky-200">
              <TrendingUp size={22} />
            </span>
            <div>
              <p className="text-sm font-bold">Class average 86%</p>
              <p className="text-xs text-brand-100/80">up 7% this week</p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}

/**
 * Shared frame for login / register / reset password.
 *   phones   brand banner on top, form sheet overlapping it
 *   tablets  same banner, form becomes a centred card
 *   >= lg    split screen: brand panel on the left, form on the right
 */
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-svh bg-white lg:grid lg:grid-cols-[1.05fr_1fr] lg:bg-transparent">
      <Hero />

      <div className="flex min-h-svh flex-col bg-ink-50 lg:min-h-0 lg:bg-white">
        <div className="pt-safe relative overflow-hidden bg-linear-to-br from-brand-700 via-brand-800 to-ink-950 px-5 pb-16 pt-6 text-white md:px-9 lg:hidden">
          <span className="absolute -right-10 -top-10 size-44 rounded-full bg-brand-400/25 blur-2xl" aria-hidden="true" />
          <span className="absolute -bottom-12 left-1/3 size-40 rounded-full bg-sky-400/20 blur-2xl" aria-hidden="true" />
          <div className="relative mx-auto max-w-lg">
            <Logo tone="light" />
            <p className="mt-3 max-w-xs text-sm text-brand-50/85">
              AI-powered quizzes for modern classrooms.
            </p>
          </div>
        </div>

        <div className="-mt-8 flex flex-1 flex-col md:px-6 lg:mt-0 lg:px-0">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="relative mx-auto flex w-full flex-1 flex-col rounded-t-[1.75rem] bg-white px-5 pb-10 pt-8 shadow-lift md:max-w-lg md:flex-none md:rounded-3xl md:px-10 md:pb-10 lg:max-w-none lg:flex-1 lg:justify-center lg:rounded-none lg:px-16 lg:shadow-none xl:px-24"
          >
            <div className="mx-auto w-full max-w-md">
              <h1 className="text-h1">{title}</h1>
              {subtitle && <p className="mt-2 text-[15px] text-ink-500">{subtitle}</p>}
              <div className="mt-7">{children}</div>
              {footer && <div className="mt-7 text-center text-sm text-ink-500">{footer}</div>}
            </div>
          </motion.div>
          <div className="h-6 md:h-10 lg:hidden" />
        </div>
      </div>
    </div>
  )
}
