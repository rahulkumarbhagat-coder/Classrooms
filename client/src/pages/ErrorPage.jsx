import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom'
import { Compass, Home, RefreshCw } from 'lucide-react'
import Logo from '../components/ui/Logo'
import useDocumentTitle from '../hooks/useDocumentTitle'

/** Used both for unknown URLs (notFound) and as the router's errorElement. */
export default function ErrorPage({ notFound = false }) {
  const error = useRouteError()
  const is404 = notFound || (isRouteErrorResponse(error) && error.status === 404)
  useDocumentTitle(is404 ? 'Page not found' : 'Something went wrong')

  return (
    <div className="grid min-h-svh place-items-center px-5 py-12">
      <div className="w-full max-w-md text-center">
        <Logo className="mb-10" />
        <span className="mx-auto mb-6 grid size-20 place-items-center rounded-3xl bg-white text-brand-600 shadow-lift">
          <Compass size={38} />
        </span>
        <p className="eyebrow mb-2">{is404 ? 'Error 404' : 'Unexpected error'}</p>
        <h1 className="text-h1">{is404 ? 'We can’t find that page' : 'Something went wrong'}</h1>
        <p className="mt-3 text-ink-500">
          {is404
            ? 'The link may be broken, or the page may have moved.'
            : 'An unexpected problem stopped this page from loading. Please try again.'}
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 xs:flex-row">
          <Link to="/" className="btn btn-primary btn-lg">
            <Home size={18} /> Back to dashboard
          </Link>
          {!is404 && (
            <button type="button" onClick={() => window.location.reload()} className="btn btn-outline btn-lg">
              <RefreshCw size={18} /> Reload
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
