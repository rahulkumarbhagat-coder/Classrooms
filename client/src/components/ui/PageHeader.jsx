import { ChevronLeft } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

/**
 * Page title block.
 *   back="/path"  -> back arrow that links there
 *   back={true}   -> back arrow that goes to the previous page
 * Stacks on phones; title and actions sit side by side from `md:` up.
 */
export default function PageHeader({ title, subtitle, eyebrow, back, actions, className = '' }) {
  const navigate = useNavigate()
  const backButton =
    typeof back === 'string' ? (
      <Link to={back} aria-label="Go back" className="btn btn-outline btn-icon btn-sm shrink-0">
        <ChevronLeft size={18} />
      </Link>
    ) : back ? (
      <button
        type="button"
        onClick={() => navigate(-1)}
        aria-label="Go back"
        className="btn btn-outline btn-icon btn-sm shrink-0"
      >
        <ChevronLeft size={18} />
      </button>
    ) : null

  return (
    <header
      className={`mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between ${className}`}
    >
      <div className="flex min-w-0 items-start gap-3">
        {backButton && <div className="pt-0.5 md:pt-1.5">{backButton}</div>}
        <div className="min-w-0">
          {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
          <h1 className="text-h1 break-words">{title}</h1>
          {subtitle && <p className="mt-1.5 max-w-2xl text-[15px] text-ink-500">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 md:shrink-0">{actions}</div>}
    </header>
  )
}
