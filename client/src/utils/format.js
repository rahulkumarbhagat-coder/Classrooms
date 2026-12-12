export const formatDate = (value, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => {
  if (!value) return '-'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleDateString(undefined, opts)
}

export const formatDateTime = (value) => {
  if (!value) return '-'
  const d = new Date(value)
  return Number.isNaN(d.getTime())
    ? '-'
    : d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}

export const greeting = (date = new Date()) => {
  const h = date.getHours()
  if (h < 5) return 'Working late'
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

export const initials = (first = '', last = '') =>
  `${first.trim().charAt(0)}${last.trim().charAt(0)}`.toUpperCase() || 'Q'

export const pluralise = (n, word, plural = `${word}s`) => `${n} ${n === 1 ? word : plural}`

/** mm:ss for the quiz timer. */
export const formatClock = (totalSeconds) => {
  const s = Math.max(0, Math.floor(totalSeconds))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}
