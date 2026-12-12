import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChartColumn, ChevronDown, ClipboardList, Plus, School, Sparkles, Users } from 'lucide-react'
import { useAuth } from '../utils/authUtils'
import { useClassroom } from '../utils/classroomUtils'
import quizStore from '../store/quizStore'
import useQuizActions from '../hooks/useQuizActions'
import { useToast } from './ui/toastContext'
import { greeting } from '../utils/format'
import { averagePercent } from '../utils/quiz'
import { computeStudentStats } from '../utils/stats'
import DashboardHero from './dashboard/DashboardHero'
import SectionHeader from './dashboard/SectionHeader'
import ClassCard from './cards/ClassCard'
import QuizCard from './cards/QuizCard'
import StatCard from './ui/StatCard'
import EmptyState from './ui/EmptyState'
import StudentList from './StudentList'
import { Skeleton } from './ui/Skeletons'
import { stagger } from './ui/motion'

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
const QUIZ_PREVIEW_COUNT = 6

const Dashboard = () => {
  const { userData } = useAuth()
  const { classroomData } = useClassroom()
  const toast = useToast()
  const quizActions = useQuizActions()
  const allQuizzes = quizStore((s) => s.allQuizzes)
  const setAllQuiz = quizStore((s) => s.setAllQuiz)

  const { classrooms, loaded: classesLoaded } = classroomData
  const [quizzesLoaded, setQuizzesLoaded] = useState(false)
  const [showAllQuizzes, setShowAllQuizzes] = useState(false)
  const [students, setStudents] = useState([])
  const [studentsLoading, setStudentsLoading] = useState(false)
  const [activeFilter, setActiveFilter] = useState('all')

  // ---- Quizzes --------------------------------------------------------------
  const loadQuizzes = useCallback(async () => {
    try {
      const token = await userData.user.getIdToken()
      const response = await fetch(`${BASE_URL}/quiz/mine`, { headers: { Authorization: `Bearer ${token}` } })
      if (!response.ok) throw new Error('Failed to fetch quizzes')
      setAllQuiz(await response.json())
    } catch (error) {
      console.error('Error fetching quizzes:', error)
      toast.error('We couldn’t load your quizzes. Please refresh and try again.')
    } finally {
      setQuizzesLoaded(true)
    }
  }, [setAllQuiz, toast, userData.user])

  useEffect(() => {
    loadQuizzes()
  }, [loadQuizzes])

  const classNameById = useMemo(() => Object.fromEntries(classrooms.map((c) => [c._id, c.name])), [classrooms])

  // The server only returns this teacher's quizzes. Newest first.
  const myQuizzes = useMemo(() => [...allQuizzes].sort((a, b) => new Date(b.createdOn) - new Date(a.createdOn)), [allQuizzes])
  const visibleQuizzes = showAllQuizzes ? myQuizzes : myQuizzes.slice(0, QUIZ_PREVIEW_COUNT)

  // ---- Students -------------------------------------------------------------
  const studentKey = useMemo(
    () => [...new Set(classrooms.flatMap((c) => c.students ?? []))].sort().join(','),
    [classrooms],
  )

  useEffect(() => {
    if (!userData.user) return undefined
    if (!studentKey) {
      setStudents([])
      return undefined
    }
    let cancelled = false
    setStudentsLoading(true)
    ;(async () => {
      try {
        const token = await userData.user.getIdToken()
        const response = await fetch(`${BASE_URL}/class/students-in-class`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ studentIds: studentKey.split(',') }),
        })
        if (!response.ok) throw new Error('Failed to fetch student details')
        if (!cancelled) setStudents(await response.json())
      } catch (error) {
        console.error('Error fetching student details:', error)
        if (!cancelled) setStudents([])
      } finally {
        if (!cancelled) setStudentsLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [studentKey, userData.user])

  const studentRows = useMemo(
    () =>
      computeStudentStats(students, myQuizzes).map((s) => ({
        ...s,
        classes: classrooms.filter((c) => (c.students ?? []).includes(s._id)),
      })),
    [students, myQuizzes, classrooms],
  )
  const filteredStudents =
    activeFilter === 'all' ? studentRows : studentRows.filter((s) => s.classes.some((c) => c._id === activeFilter))

  // ---- Stats ----------------------------------------------------------------
  const published = myQuizzes.filter((q) => q.status === 'active').length
  const classAverage = averagePercent(myQuizzes.flatMap((q) => q.results ?? []))
  const hasResults = myQuizzes.some((q) => q.results?.length)

  return (
    <div className="space-y-8 md:space-y-10">
      <DashboardHero
        eyebrow={new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
        title={`${greeting()}, ${userData.firstName || 'there'}`}
        subtitle="Here’s what’s happening across your classes. Create a quiz in seconds and watch the results roll in."
      >
        <Link to="/generate-quiz" className="btn btn-lg bg-white !text-brand-800 shadow-lift hover:!bg-brand-50">
          <Sparkles size={18} /> Create AI quiz
        </Link>
        <Link to="/create-classroom" className="btn btn-lg border-white/25 bg-white/10 text-white backdrop-blur hover:!bg-white/20">
          <Plus size={18} /> New class
        </Link>
      </DashboardHero>

      {/* Stats */}
      <motion.section variants={stagger} initial="hidden" animate="show" aria-label="Overview" className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <StatCard icon={School} label="Classes" value={classesLoaded ? classrooms.length : '–'} tone="brand" />
        <StatCard icon={Users} label="Students" value={classesLoaded ? (studentKey ? studentKey.split(',').length : 0) : '–'} tone="sky" />
        <StatCard icon={ClipboardList} label="Quizzes" value={quizzesLoaded ? myQuizzes.length : '–'} hint={quizzesLoaded ? `${published} published` : undefined} tone="violet" />
        <StatCard icon={ChartColumn} label="Class average" value={hasResults ? `${classAverage}%` : '–'} hint={hasResults ? undefined : 'No attempts yet'} tone="amber" />
      </motion.section>

      {/* Quizzes */}
      <section aria-labelledby="quizzes-heading">
        <SectionHeader
          title={<span id="quizzes-heading">Recent quizzes</span>}
          count={quizzesLoaded ? myQuizzes.length : undefined}
          action={
            myQuizzes.length > 0 && (
              <Link to="/generate-quiz" className="btn btn-soft btn-sm">
                <Plus size={16} /> New quiz
              </Link>
            )
          }
        />
        {!quizzesLoaded ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-48" />
            ))}
          </div>
        ) : myQuizzes.length === 0 ? (
          <EmptyState icon={Sparkles} title="Create your first quiz" description="Describe a topic or upload a photo of your notes. Your AI-generated quizzes will show up here.">
            <Link to="/generate-quiz" className="btn btn-primary">
              <Sparkles size={18} /> Generate a quiz
            </Link>
          </EmptyState>
        ) : (
          <>
            <motion.div variants={stagger} initial="hidden" animate="show" key={showAllQuizzes ? 'all' : 'preview'} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {visibleQuizzes.map((quiz) => (
                <QuizCard key={quiz._id} quiz={quiz} classLabel={classNameById[quiz.classroom]} actions={quizActions} />
              ))}
            </motion.div>
            {myQuizzes.length > QUIZ_PREVIEW_COUNT && (
              <div className="mt-5 text-center">
                <button type="button" onClick={() => setShowAllQuizzes((v) => !v)} className="btn btn-outline">
                  {showAllQuizzes ? 'Show fewer' : `Show all ${myQuizzes.length} quizzes`}
                  <ChevronDown size={16} className={`transition-transform ${showAllQuizzes ? 'rotate-180' : ''}`} />
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Classes */}
      <section aria-labelledby="classes-heading">
        <SectionHeader
          title={<span id="classes-heading">Your classes</span>}
          count={classesLoaded ? classrooms.length : undefined}
          action={
            classrooms.length > 0 && (
              <Link to="/create-classroom" className="btn btn-soft btn-sm">
                <Plus size={16} /> Add class
              </Link>
            )
          }
        />
        {!classesLoaded ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-44" />
            ))}
          </div>
        ) : classrooms.length === 0 ? (
          <EmptyState icon={School} title="No classes yet" description="Create a class, share its invite code and your students can join in one tap.">
            <Link to="/create-classroom" className="btn btn-primary">
              <Plus size={18} /> Create your first class
            </Link>
          </EmptyState>
        ) : (
          <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {classrooms.map((classroom) => (
              <ClassCard key={classroom._id} classroom={classroom} />
            ))}
          </motion.div>
        )}
      </section>

      {/* Students */}
      <section aria-labelledby="students-heading">
        <SectionHeader title={<span id="students-heading">Students</span>} count={classesLoaded ? filteredStudents.length : undefined} />

        {classrooms.length > 0 && (
          <div className="no-scrollbar -mx-4 mb-4 overflow-x-auto px-4 md:mx-0 md:px-0">
            <div className="flex w-max gap-2 md:w-auto md:flex-wrap" role="group" aria-label="Filter students by class">
              {[{ _id: 'all', name: 'All students', students: studentKey ? studentKey.split(',') : [] }, ...classrooms].map((c) => {
                const active = activeFilter === c._id
                return (
                  <button
                    key={c._id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveFilter(c._id)}
                    className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${
                      active ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300 hover:bg-ink-50'
                    }`}
                  >
                    {c.name}
                    <span className={`rounded-full px-1.5 text-xs ${active ? 'bg-white/20' : 'bg-ink-100'}`}>{c.students?.length ?? 0}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {studentsLoading && students.length === 0 ? (
          <Skeleton className="h-40" />
        ) : filteredStudents.length === 0 ? (
          <EmptyState icon={Users} title="No students here yet" description={classrooms.length ? 'Share a class invite code and your students will appear here once they join.' : 'Create a class first, then invite students with its code.'} />
        ) : (
          <>
            <StudentList students={filteredStudents} showClasses />
          </>
        )}
      </section>
    </div>
  )
}

export default Dashboard
