import { initials } from '../../utils/format'

const PALETTE = [
  'from-emerald-400 to-teal-600',
  'from-sky-400 to-indigo-600',
  'from-violet-400 to-fuchsia-600',
  'from-amber-400 to-orange-600',
  'from-rose-400 to-pink-600',
]

export default function Avatar({ first = '', last = '', size = 'md', className = '' }) {
  const key = `${first}${last}`
  let hash = 0
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) >>> 0
  const dims = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-14 text-lg' }[size]
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-linear-to-br ${PALETTE[hash % PALETTE.length]} font-bold text-white ${dims} ${className}`}
    >
      {initials(first, last)}
    </span>
  )
}
