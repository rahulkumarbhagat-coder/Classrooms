export default function SectionHeader({ title, count, action, className = '' }) {
  return (
    <div className={`mb-4 flex items-center justify-between gap-3 ${className}`}>
      <h2 className="flex items-center gap-2.5 text-h2">
        {title}
        {count !== undefined && <span className="chip">{count}</span>}
      </h2>
      {action}
    </div>
  )
}
