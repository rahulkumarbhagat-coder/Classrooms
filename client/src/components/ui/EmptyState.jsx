/** Friendly "nothing here yet" block with an optional call to action. */
export default function EmptyState({ icon: Icon, title, description, children, className = '' }) {
  return (
    <div
      className={`flex flex-col items-center rounded-2xl border border-dashed border-ink-200 bg-ink-50/60 px-5 py-10 text-center md:py-14 ${className}`}
    >
      {Icon && (
        <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-white text-brand-600 shadow-card">
          <Icon size={26} />
        </span>
      )}
      <h3 className="text-base font-bold md:text-lg">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-ink-500">{description}</p>}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2.5">{children}</div>}
    </div>
  )
}
