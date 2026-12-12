import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { LogIn, LogOut, Sparkles, X } from 'lucide-react'
import { useAuth } from '../../utils/authUtils'
import { useClassroom } from '../../utils/classroomUtils'
import { getClassTheme } from '../../utils/classTheme'
import useBreakpoint from '../../hooks/useBreakpoint'
import useLockBodyScroll from '../../hooks/useLockBodyScroll'
import Logo from '../ui/Logo'
import Avatar from '../ui/Avatar'
import { STUDENT_NAV, TEACHER_NAV } from './navItems'

const linkClass = ({ isActive }) =>
  `group flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
    isActive
      ? 'bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-100'
      : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900'
  }`

function SidebarContent({ onNavigate }) {
  const { userData, handleLogout } = useAuth()
  const { classroomData } = useClassroom()
  const items = userData.isTeacher ? TEACHER_NAV : STUDENT_NAV
  const classes = classroomData.classrooms.slice(0, 6)

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-5">
        <NavLink to="/" onClick={onNavigate} aria-label="QuizCraft home" className="inline-block rounded-lg">
          <Logo />
        </NavLink>
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-4">
        <ul className="space-y-1">
          {items.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink to={to} end={end} onClick={onNavigate} className={linkClass}>
                <Icon size={19} className="shrink-0" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>

        {classes.length > 0 && (
          <div className="mt-6">
            <p className="eyebrow mb-2 px-3.5 !text-ink-400">Your classes</p>
            <ul className="space-y-1">
              {classes.map((c) => (
                <li key={c._id}>
                  <NavLink to={`/classroom/${c._id}`} onClick={onNavigate} className={linkClass}>
                    <span className={`size-2.5 shrink-0 rounded-full ${getClassTheme(c._id).dot}`} />
                    <span className="truncate">{c.name}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        )}
      </nav>

      <div className="hidden px-3 [@media(min-height:700px)]:block">
        <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-brand-600 to-teal-700 p-4 text-white">
          <span className="absolute -right-6 -top-6 size-24 rounded-full bg-white/10" aria-hidden="true" />
          <Sparkles size={18} className="mb-2 text-brand-200" />
          <p className="text-sm font-bold">
            {userData.isTeacher ? 'Quiz from a photo' : 'Practice makes progress'}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-brand-50/90">
            {userData.isTeacher
              ? 'Snap your notes or a textbook page and let AI write the questions.'
              : 'Check your quiz history to see how your scores are trending.'}
          </p>
        </div>
      </div>

      <div className="mt-4 border-t border-ink-100 p-3">
        {userData.user ? (
          <div className="flex items-center gap-3 rounded-xl p-2">
            <Avatar first={userData.firstName} last={userData.lastName} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-ink-900">
                {userData.firstName} {userData.lastName}
              </p>
              <p className="text-xs font-medium text-ink-500">
                {userData.isTeacher ? 'Teacher' : 'Student'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
              className="btn btn-ghost btn-icon btn-sm hover:!bg-rose-50 hover:!text-rose-600"
            >
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          <NavLink to="/login" onClick={onNavigate} className="btn btn-primary w-full">
            <LogIn size={18} /> Log in
          </NavLink>
        )}
      </div>
    </div>
  )
}

/**
 * Desktop (>= lg): a fixed 18rem sidebar.
 * Below lg: the same content in a slide-over drawer opened from the top bar.
 */
export default function Sidebar({ open, onClose }) {
  const breakpoint = useBreakpoint()
  const { pathname } = useLocation()
  const drawerOpen = open && breakpoint !== 'desktop'
  useLockBodyScroll(drawerOpen)

  // Close the drawer when navigating or when the window grows to desktop.
  useEffect(() => {
    onClose()
  }, [pathname, breakpoint, onClose])

  useEffect(() => {
    if (!drawerOpen) return undefined
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [drawerOpen, onClose])

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden h-svh w-72 border-r border-ink-100 bg-white/85 backdrop-blur-xl lg:block">
        <SidebarContent />
      </aside>

      {createPortal(
        <AnimatePresence>
          {drawerOpen && (
            <div className="fixed inset-0 z-[90] lg:hidden">
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-ink-950/50 backdrop-blur-[3px]"
              />
              <motion.aside
                role="dialog"
                aria-modal="true"
                aria-label="Navigation"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'tween', duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-y-0 left-0 h-svh w-[min(20rem,86vw)] bg-white pt-safe shadow-lift"
              >
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close menu"
                  className="btn btn-ghost btn-icon btn-sm absolute right-3 top-4 z-10"
                >
                  <X size={20} />
                </button>
                <SidebarContent onNavigate={onClose} />
              </motion.aside>
            </div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}
