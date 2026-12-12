import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../utils/authUtils'
import Logo from '../ui/Logo'

export function FullPageLoader() {
  return (
    <div role="status" className="grid min-h-svh place-items-center">
      <div className="flex flex-col items-center gap-5">
        <div className="animate-pop">
          <Logo size="lg" />
        </div>
        <div className="h-1 w-32 overflow-hidden rounded-full bg-ink-100">
          <div className="skeleton h-full w-full !rounded-full !bg-brand-300" />
        </div>
        <span className="sr-only">Loading…</span>
      </div>
    </div>
  )
}

/**
 * Route guard.
 *   <RequireAuth>                    any signed-in user
 *   <RequireAuth role="teacher">     teachers only (students are sent home)
 *   <RequireAuth role="student">     students only
 */
export default function RequireAuth({ role, children }) {
  const { userData } = useAuth()
  const location = useLocation()

  if (userData.loading) return <FullPageLoader />
  if (!userData.user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (role === 'teacher' && !userData.isTeacher) return <Navigate to="/" replace />
  if (role === 'student' && userData.isTeacher) return <Navigate to="/" replace />
  return children
}
