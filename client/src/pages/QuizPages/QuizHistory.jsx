import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Award, ChartColumn, CircleCheck, CircleX, History, KeyRound, Trophy } from 'lucide-react'
import { useAuth } from '../../utils/authUtils'
import { useClassroom } from '../../utils/classroomUtils'
import quizStore from '../../store/quizStore'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { formatDateTime } from '../../utils/format'
import { averagePercent, getMyResults, getQuestionCount, resultPercent } from '../../utils/quiz'
import { getClassTheme } from '../../utils/classTheme'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import EmptyState from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Skeletons'
import { fadeUp, stagger } from '../../components/ui/motion'

const badgeTone = (pct) => (pct >= 75 ? 'bg-brand-100 text-brand-800' : pct >= 50 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700')

/**
 * Every attempt this student has made. Built from the quizzes in their classes
 * (each carries its `results`), so it's always in sync with the dashboard.
 */
const QuizHistory = () => {
  useDocumentTitle('Quiz history')
  const { userData } = useAuth()
  const { classroomData } = useClassroom()
  const navigate = useNavigate()

  const history = useMemo(
    () =>
      classroomData.classrooms
        .flatMap((classroom) =>
          (classroom.quizzes ?? []).flatMap((quiz) => getMyResults(quiz, userData.mongoId).map((entry) => ({ quiz, classroom, entry }))),
        )
        .sort((a, b) => new Date(b.entry.completedAt || 0) - new Date(a.entry.completedAt || 0)),
    [classroomData.classrooms, userData.mongoId],
  )

  const entries = history.map((h) => h.entry)
  const best = entries.length ? Math.max(...entries.map(resultPercent)) : 0

  const review = ({ quiz, entry }) => {
    quizStore.getState().newQuiz(quiz)
    quizStore.getState().newResults(entry.result)
    navigate('/display-result')
  }

  return (
    <>
      <PageHeader back="/" eyebrow="Your progress" title="Quiz history" subtitle="Every quiz you’ve taken, newest first." />

      {!classroomData.loaded ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : history.length === 0 ? (
        <EmptyState icon={History} title="No quizzes taken yet" description="Once you finish a quiz, your score and answers will show up here.">
          <Link to="/" className="btn btn-primary">See available quizzes</Link>
          <Link to="/join-classroom" className="btn btn-outline"><KeyRound size={17} /> Join a class</Link>
        </EmptyState>
      ) : (
        <>
          <motion.div variants={stagger} initial="hidden" animate="show" className="mb-8 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3">
            <StatCard icon={Award} label="Attempts" value={history.length} tone="sky" />
            <StatCard icon={ChartColumn} label="Average score" value={`${averagePercent(entries)}%`} tone="brand" />
            <StatCard icon={Trophy} label="Best score" value={`${best}%`} tone="amber" />
          </motion.div>

          <motion.ul variants={stagger} initial="hidden" animate="show" className="space-y-3">
            {history.map(({ quiz, classroom, entry }, i) => {
              const pct = resultPercent(entry)
              const canReview = Array.isArray(entry.result?.quizResults)
              return (
                <motion.li key={`${quiz._id}-${entry.completedAt}-${i}`} variants={fadeUp} className="card card-interactive flex flex-col gap-4 p-4 sm:flex-row sm:items-center md:p-5">
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <span className={`grid size-14 shrink-0 place-items-center rounded-2xl text-lg font-extrabold tabular-nums ${badgeTone(pct)}`}>{pct}%</span>
                    <div className="min-w-0">
                      <h2 className="line-clamp-1 text-base font-bold">{quiz.title || 'Untitled quiz'}</h2>
                      <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-sm text-ink-500">
                        <span className={`size-2 shrink-0 rounded-full ${getClassTheme(classroom._id).dot}`} aria-hidden="true" />
                        <span className="truncate">{classroom.name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0">{formatDateTime(entry.completedAt)}</span>
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <span className="chip chip-brand"><CircleCheck size={13} /> {entry.result?.correct ?? 0} correct</span>
                        <span className="chip chip-rose"><CircleX size={13} /> {entry.result?.inCorrect ?? 0} incorrect</span>
                        <span className="chip">{getQuestionCount(quiz)} questions</span>
                      </div>
                    </div>
                  </div>
                  <button type="button" onClick={() => review({ quiz, entry })} disabled={!canReview} className="btn btn-outline sm:shrink-0">
                    Review answers
                  </button>
                </motion.li>
              )
            })}
          </motion.ul>
        </>
      )}
    </>
  )
}

export default QuizHistory
