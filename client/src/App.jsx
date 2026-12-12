import { Suspense, useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import Sidebar from './components/layout/Sidebar'
import MobileBar from './components/layout/MobileBar'
import { FullPageLoader } from './components/layout/RequireAuth'
import { PageSkeleton } from './components/ui/Skeletons'

// Screens that render on their own, without the sidebar / top bar.
const BARE_ROUTES = ['/login', '/register', '/reset-password', '/new-password', '/display-quiz']

function App() {
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const bare = BARE_ROUTES.some((route) => pathname.startsWith(route))

  // New page = start at the top.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  if (bare) {
    return (
      <Suspense fallback={<FullPageLoader />}>
        <Outlet />
      </Suspense>
    )
  }

  return (
    <div className="min-h-svh">
      <a
        href="#main"
        className="fixed left-3 top-3 z-[200] -translate-y-20 rounded-xl bg-ink-900 px-4 py-2.5 text-sm font-semibold text-white focus:translate-y-0"
      >
        Skip to content
      </a>

      <Sidebar open={menuOpen} onClose={closeMenu} />

      <div className="lg:pl-72">
        <MobileBar onMenu={() => setMenuOpen(true)} />
        <main id="main" className="container-app py-5 md:py-8 lg:py-10">
          {/* Opacity only: a transform here would create a containing block for fixed children. */}
          <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </motion.div>
        </main>
      </div>
    </div>
  )
}

export default App
