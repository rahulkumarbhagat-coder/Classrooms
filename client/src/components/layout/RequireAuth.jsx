import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../utils/authUtils'
import Logo from '../ui/Logo'
import Spinner from '../ui/Spinner'
import TopProgress from '../ui/TopProgress'
import useAfterDelay from '../../hooks/useAfterDelay'

export function FullPageLoader({ message = 'Loading your dashboard…' }) {
  const slow = useAfterDelay(5000)
  return (
    <div role="status" className="grid min-h-svh place-items-center px-6">
      <TopProgress active />
      <div className="flex max-w-xs flex-col items-center gap-5 text-center">
        <div className="animate-pop">
          <Logo size="lg" />
        </div>
        <div className="flex items-center gap-2.5 text-[15px] font-semibold text-ink-700">
          <Spinner size={20} className="text-brand-600" />
          {message}
        </div>
        {slow && (
          <p className="animate-pop text-sm text-ink-500">
            Still working on it. The server can take a few seconds to wake up, so this is normal if it has been idle.
          </p>
        )}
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
