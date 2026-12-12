import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChartColumn, ClipboardList, Target, TrendingDown, TrendingUp, Users } from 'lucide-react'
import quizStore from '../../store/quizStore'
import { useAuth } from '../../utils/authUtils'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { formatDateTime } from '../../utils/format'
import { averagePercent, getQuestionCount, resultPercent } from '../../utils/quiz'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import EmptyState from '../../components/ui/EmptyState'
import Avatar from '../../components/ui/Avatar'
import { ScoreBar } from '../../components/StudentList'
import { stagger } from '../../components/ui/motion'

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
const idOf = (ref) => String(ref?._id ?? ref ?? '')

/** Every attempt at one quiz. Teachers see the whole class; students only see their own. */
const AllResult = () => {
  useDocumentTitle('Quiz results')
  const { userData } = useAuth()
  const quizData = quizStore((s) => s.quizData)
  const isTeacher = userData.isTeacher
  const [names, setNames] = useState({})

  const entries = useMemo(
    () =>
      (quizData?.results ?? [])
        .filter((e) => isTeacher || idOf(e.user) === String(userData.mongoId))
        .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0)),
    [quizData, isTeacher, userData.mongoId],
  )

  // Results only carry a student id, so look the names up (teachers only: that endpoint is teacher-only).
  const idsKey = useMemo(() => [...new Set(entries.map((e) => idOf(e.user)))].filter(Boolean).sort().join(','), [entries])
  useEffect(() => {
    if (!isTeacher || !idsKey || !userData.user) return undefined
    let cancelled = false
    ;(async () => {
      try {
        const token = await userData.user.getIdToken()
        const response = await fetch(`${BASE_URL}/class/students-in-class`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ studentIds: idsKey.split(',') }),
        })
        if (!response.ok) return
        const list = await response.json()
        if (!cancelled) setNames(Object.fromEntries(list.map((s) => [s._id, { first: s.firstName, last: s.lastName, email: s.email }])))
      } catch (error) {
        console.error('Error fetching student names:', error)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [idsKey, isTeacher, userData.user])

  if (!quizData) {
    return (
      <EmptyState icon={ClipboardList} title="No quiz selected" description="Open a quiz from your dashboard to see its results.">
        <Link to="/" className="btn btn-primary">Back to dashboard</Link>
      </EmptyState>
    )
  }

  const rows = entries.map((e, i) => {
    const person = names[idOf(e.user)]
    return {
      key: `${idOf(e.user)}-${e.completedAt}-${i}`,
      first: person?.first ?? (isTeacher ? 'Student' : userData.firstName),
      last: person?.last ?? (isTeacher ? '' : userData.lastName),
      email: person?.email,
      pct: resultPercent(e),
      correct: e.result?.correct ?? 0,
      wrong: e.result?.inCorrect ?? 0,
      at: e.completedAt,
    }
  })
  const scores = rows.map((r) => r.pct)

  return (
    <>
      <PageHeader
        back
        eyebrow="Results"
        title={quizData.title || 'Quiz results'}
        subtitle={`${getQuestionCount(quizData)} questions · ${isTeacher ? 'all attempts from your students' : 'your attempts'}`}
      />

      <motion.div variants={stagger} initial="hidden" animate="show" className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <StatCard icon={Users} label="Attempts" value={rows.length} tone="sky" />
        <StatCard icon={ChartColumn} label="Average" value={rows.length ? `${averagePercent(entries)}%` : '–'} tone="brand" />
        <StatCard icon={TrendingUp} label="Highest" value={rows.length ? `${Math.max(...scores)}%` : '–'} tone="violet" />
        <StatCard icon={TrendingDown} label="Lowest" value={rows.length ? `${Math.min(...scores)}%` : '–'} tone="amber" />
      </motion.div>

      {rows.length === 0 ? (
        <EmptyState icon={Target} title="No attempts yet" description={isTeacher ? 'Results will appear here as soon as students finish the quiz.' : 'Take the quiz to see your result here.'} />
      ) : (
        <>
          <div className="card hidden overflow-hidden md:block">
            <table className="w-full text-left">
              <thead className="bg-ink-50 text-xs font-bold uppercase tracking-wider text-ink-500">
                <tr>
                  <th scope="col" className="px-5 py-3.5 lg:px-6">{isTeacher ? 'Student' : 'Attempt'}</th>
                  <th scope="col" className="px-5 py-3.5 lg:px-6">Score</th>
                  <th scope="col" className="px-5 py-3.5 text-center lg:px-6">Correct</th>
                  <th scope="col" className="px-5 py-3.5 text-center lg:px-6">Incorrect</th>
                  <th scope="col" className="px-5 py-3.5 text-right lg:px-6">Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {rows.map((r, i) => (
                  <tr key={r.key} className="hover:bg-ink-50/70">
                    <td className="px-5 py-4 lg:px-6">
                      <div className="flex items-center gap-3">
                        <Avatar first={r.first} last={r.last} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{isTeacher ? `${r.first} ${r.last}`.trim() : `Attempt ${rows.length - i}`}</p>
                          {r.email && <p className="truncate text-sm text-ink-500">{r.email}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 lg:px-6"><ScoreBar value={r.pct} /></td>
                    <td className="px-5 py-4 text-center font-semibold tabular-nums text-brand-700 lg:px-6">{r.correct}</td>
                    <td className="px-5 py-4 text-center font-semibold tabular-nums text-rose-600 lg:px-6">{r.wrong}</td>
                    <td className="px-5 py-4 text-right text-sm text-ink-500 lg:px-6">{formatDateTime(r.at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-3 md:hidden">
            {rows.map((r, i) => (
              <li key={r.key} className="card p-4">
                <div className="flex items-center gap-3">
                  <Avatar first={r.first} last={r.last} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{isTeacher ? `${r.first} ${r.last}`.trim() : `Attempt ${rows.length - i}`}</p>
                    <p className="text-xs text-ink-500">{formatDateTime(r.at)}</p>
                  </div>
                  <span className="text-xl font-extrabold tabular-nums">{r.pct}%</span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-ink-100 pt-3 text-sm">
                  <ScoreBar value={r.pct} />
                  <span className="shrink-0 font-semibold"><span className="text-brand-700">{r.correct}</span> / <span className="text-rose-600">{r.wrong}</span></span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

export default AllResult
