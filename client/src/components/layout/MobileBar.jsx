import { Link } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { useAuth } from '../../utils/authUtils'
import Logo from '../ui/Logo'
import Avatar from '../ui/Avatar'

/** Sticky top bar shown below the `lg` breakpoint (the sidebar takes over from lg up). */
export default function MobileBar({ onMenu }) {
  const { userData } = useAuth()
  return (
    <div className="pt-safe sticky top-0 z-30 border-b border-ink-100 bg-white/80 backdrop-blur-xl lg:hidden">
      <div className="container-app flex h-14 items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onMenu}
            aria-label="Open menu"
            className="btn btn-ghost btn-icon -ml-2.5"
          >
            <Menu size={22} />
          </button>
          <Link to="/" aria-label="QuizCraft home">
            <Logo />
          </Link>
        </div>
        {userData.user && <Avatar first={userData.firstName} last={userData.lastName} size="sm" />}
      </div>
    </div>
  )
}
