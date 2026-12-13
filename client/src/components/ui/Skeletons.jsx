import Spinner from './Spinner'
import useAfterDelay from '../../hooks/useAfterDelay'

export const Skeleton = ({ className = '' }) => <div className={`skeleton ${className}`} aria-hidden="true" />

/** Placeholder shown while a page's data (or its code) is loading. */
export function PageSkeleton() {
  const slow = useAfterDelay(5000)
  return (
    <div role="status" aria-label="Loading" className="animate-pop">
      <p className="mb-5 flex items-center gap-2.5 text-sm font-semibold text-ink-600">
        <Spinner size={18} className="text-brand-600" /> Loading…
        {slow && <span className="font-normal text-ink-400">still working, the server may be waking up</span>}
      </p>
      <Skeleton className="mb-3 h-4 w-28" />
      <Skeleton className="mb-8 h-9 w-72 max-w-full" />
      <div className="mb-8 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-44" />
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  )
}
