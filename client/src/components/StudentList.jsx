import { Mail, UserMinus } from 'lucide-react'
import Avatar from './ui/Avatar'

export function ScoreBar({ value }) {
  if (value === null || value === undefined) return <span className="text-sm text-ink-400">No attempts yet</span>
  const tone = value >= 75 ? 'bg-brand-500' : value >= 50 ? 'bg-amber-500' : 'bg-rose-500'
  return (
    <div className="flex items-center gap-3">
      <span className="w-10 text-sm font-bold tabular-nums">{value}%</span>
      <div className="h-2 w-20 shrink-0 overflow-hidden rounded-full bg-ink-100 lg:max-xl:w-12 xl:w-28" role="img" aria-label={`Average score ${value} percent`}>
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}

/**
 * Students as a table on tablets and up, and as cards on phones (a 4-column
 * table simply doesn't fit in 360px).
 *   students: [{ _id, firstName, lastName, email, quizzesTaken, averageScore, classes? }]
 *   showClasses: add a "Classes" column / chips
 *   onRemove(student): shows a Remove button when provided
 */
export default function StudentList({ students, showClasses = false, onRemove }) {
  return (
    <>
      <div className="card hidden overflow-x-auto md:block">
        <table className="w-full text-left">
          <thead className="bg-ink-50 text-xs font-bold uppercase tracking-wider text-ink-500">
            <tr>
              <th scope="col" className="w-full px-5 py-3.5 lg:px-6">Student</th>
              {showClasses && <th scope="col" className="hidden px-5 py-3.5 xl:table-cell xl:px-6">Classes</th>}
              <th scope="col" className="px-4 py-3.5 text-center xl:px-6">Quizzes taken</th>
              <th scope="col" className="px-4 py-3.5 xl:px-6">Average score</th>
              {onRemove && <th scope="col" className="px-4 py-3.5 text-right xl:px-6"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {students.map((s) => (
              <tr key={s._id} className="transition-colors hover:bg-ink-50/70">
                <td className="w-full max-w-0 px-5 py-4 lg:px-6">
                  <div className="flex items-center gap-3">
                    <Avatar first={s.firstName} last={s.lastName} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{s.firstName} {s.lastName}</p>
                      <p className="truncate text-sm text-ink-500">{s.email}</p>
                      {showClasses && (s.classes ?? []).length > 0 && (
                        <p className="mt-0.5 truncate text-xs text-ink-400 xl:hidden">{s.classes.map((c) => c.name).join(' · ')}</p>
                      )}
                    </div>
                  </div>
                </td>
                {showClasses && (
                  <td className="hidden px-5 py-4 xl:table-cell xl:px-6">
                    <div className="flex max-w-xs flex-wrap gap-1.5">
                      {(s.classes ?? []).map((c) => (
                        <span key={c._id} className="chip max-w-40" title={c.name}><span className="truncate">{c.name}</span></span>
                      ))}
                    </div>
                  </td>
                )}
                <td className="px-4 py-4 text-center font-semibold tabular-nums xl:px-6">{s.quizzesTaken}</td>
                <td className="whitespace-nowrap px-4 py-4 xl:px-6"><ScoreBar value={s.averageScore} /></td>
                {onRemove && (
                  <td className="whitespace-nowrap px-4 py-4 text-right xl:px-6">
                    <button type="button" onClick={() => onRemove(s)} aria-label={`Remove ${s.firstName} ${s.lastName}`} title="Remove from class" className="btn btn-danger-soft btn-sm lg:max-xl:px-2.5">
                      <UserMinus size={15} /> <span className="lg:max-xl:hidden">Remove</span>
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {students.map((s) => (
          <li key={s._id} className="card p-4">
            <div className="flex items-center gap-3">
              <Avatar first={s.firstName} last={s.lastName} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{s.firstName} {s.lastName}</p>
                <p className="flex items-center gap-1.5 text-sm text-ink-500">
                  <Mail size={13} className="shrink-0" /> <span className="truncate">{s.email}</span>
                </p>
              </div>
            </div>
            {showClasses && (s.classes ?? []).length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {s.classes.map((c) => (
                  <span key={c._id} className="chip max-w-full" title={c.name}><span className="truncate">{c.name}</span></span>
                ))}
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-3">
              <p className="text-sm text-ink-500"><span className="font-bold text-ink-900">{s.quizzesTaken}</span> {s.quizzesTaken === 1 ? 'quiz' : 'quizzes'} taken</p>
              <ScoreBar value={s.averageScore} />
            </div>
            {onRemove && (
              <button type="button" onClick={() => onRemove(s)} className="btn btn-danger-soft btn-sm mt-3 w-full">
                <UserMinus size={15} /> Remove from class
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
