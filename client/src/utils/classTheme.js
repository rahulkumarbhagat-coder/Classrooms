/* Every classroom gets a stable colour so cards are easy to tell apart.
   Class names are written out in full (not built from strings) so Tailwind can see them. */
const THEMES = [
  { banner: 'from-emerald-500 to-teal-600', soft: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  { banner: 'from-sky-500 to-indigo-600', soft: 'bg-sky-50 text-sky-700', dot: 'bg-sky-500' },
  { banner: 'from-violet-500 to-fuchsia-600', soft: 'bg-violet-50 text-violet-700', dot: 'bg-violet-500' },
  { banner: 'from-amber-500 to-orange-600', soft: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
  { banner: 'from-rose-500 to-pink-600', soft: 'bg-rose-50 text-rose-700', dot: 'bg-rose-500' },
  { banner: 'from-cyan-500 to-blue-600', soft: 'bg-cyan-50 text-cyan-700', dot: 'bg-cyan-500' },
]

export const getClassTheme = (key = '') => {
  let hash = 0
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) >>> 0
  return THEMES[hash % THEMES.length]
}
