/** A bright bar across the very top of the page while something is loading, so the app never looks frozen. */
export default function TopProgress({ active }) {
  if (!active) return null
  return (
    <div role="progressbar" aria-label="Loading" className="pointer-events-none fixed inset-x-0 top-0 z-[300] h-1 overflow-hidden bg-brand-100">
      <div className="h-full w-2/5 animate-indeterminate rounded-full bg-linear-to-r from-brand-500 via-teal-400 to-brand-600" />
    </div>
  )
}
