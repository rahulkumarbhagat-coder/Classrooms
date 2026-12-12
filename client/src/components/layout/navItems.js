import { History, KeyRound, LayoutDashboard, Plus, Sparkles } from 'lucide-react'

export const TEACHER_NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/generate-quiz', label: 'Create quiz', icon: Sparkles },
  { to: '/create-classroom', label: 'New class', icon: Plus },
]

export const STUDENT_NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/join-classroom', label: 'Join a class', icon: KeyRound },
  { to: '/display-my-quiz', label: 'Quiz history', icon: History },
]
