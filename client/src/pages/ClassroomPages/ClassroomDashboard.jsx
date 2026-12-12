import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Calendar,
  Check,
  ChevronLeft,
  ClipboardList,
  Copy,
  LayoutDashboard,
  LoaderCircle,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  Trash2,
  Users,
  ChartColumn,
} from 'lucide-react'
import { useClassroom } from '../../utils/classroomUtils'
import { useAuth } from '../../utils/authUtils'
import quizStore from '../../store/quizStore'
import useQuizActions from '../../hooks/useQuizActions'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { getClassTheme } from '../../utils/classTheme'
import { formatDate } from '../../utils/format'
import { averagePercent, getAvailability, getMyResults, resultPercent } from '../../utils/quiz'
import { computeStudentStats } from '../../utils/stats'
import StudentList from '../../components/StudentList'
import QuizCard from '../../components/cards/QuizCard'
import StudentQuizCard from '../../components/cards/StudentQuizCard'
import EmptyState from '../../components/ui/EmptyState'
import Field from '../../components/ui/Field'
import StatCard from '../../components/ui/StatCard'
import { PageSkeleton, Skeleton } from '../../components/ui/Skeletons'
import { useToast } from '../../components/ui/toastContext'
import { useConfirm } from '../../components/ui/confirmContext'
import { stagger } from '../../components/ui/motion'

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
const GRADES = ['Elementary', 'Middle School', 'High School', 'College']

function InviteCode({ code, onRegenerate, regenerating, large = false }) {
  const toast = useToast()
  const [copied, setCopied] = useState(false)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Couldn’t copy automatically. Select the code and copy it manually.')
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <span
        className={`rounded-xl bg-ink-900 px-4 font-mono font-bold tracking-[0.3em] text-white ${large ? 'py-3 text-2xl' : 'py-2 text-lg'}`}
        aria-label={`Invite code ${code.split('').join(' ')}`}
      >
        {code}
      </span>
      <button type="button" onClick={copy} className="btn btn-outline btn-sm" aria-live="polite">
        {copied ? <Check size={16} className="text-brand-600" /> : <Copy size={16} />}
        {copied ? 'Copied' : 'Copy'}
      </button>
      {onRegenerate && (
        <button type="button" onClick={onRegenerate} disabled={regenerating} className="btn btn-ghost btn-sm">
          <RefreshCw size={16} className={regenerating ? 'animate-spin' : ''} /> New code
        </button>
      )}
    </div>
  )
}

const ClassroomDashboard = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { classroomData, updateClassroom, deleteClassroom, removeStudentFromClassroom } =
    useClassroom()
  const { userData } = useAuth()
  const toast = useToast()
  const confirm = useConfirm()
  const quizActions = useQuizActions()
  const isTeacher = userData.isTeacher
  const myId = userData.mongoId

  const classroom = classroomData.classrooms.find((c) => c._id === id)
  useDocumentTitle(classroom?.name ?? 'Class')

  // ---- Tabs (kept in the URL so refresh / share links keep the tab) ----------
  const quizzes = useMemo(() => classroom?.quizzes ?? [], [classroom])
  const studentKey = (classroom?.students ?? []).join(',')

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    isTeacher && { id: 'students', label: 'Students', icon: Users, count: classroom?.students?.length ?? 0 },
    { id: 'quizzes', label: 'Quizzes', icon: ClipboardList, count: isTeacher ? quizzes.length : quizzes.filter((q) => q.status === 'active').length },
    isTeacher && { id: 'settings', label: 'Settings', icon: Settings },
  ].filter(Boolean)
  const requested = searchParams.get('tab')
  const activeTab = tabs.some((t) => t.id === requested) ? requested : 'overview'
  const selectTab = (tab) => setSearchParams(tab === 'overview' ? {} : { tab }, { replace: true })

  const onTabKeyDown = (e) => {
    const index = tabs.findIndex((t) => t.id === activeTab)
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    const target = tabs[(next + tabs.length) % tabs.length]
    selectTab(target.id)
    document.getElementById(`tab-${target.id}`)?.focus()
  }

  // ---- Students (teachers only: the endpoint is teacher-only) ----------------
  const [students, setStudents] = useState([])
  const [studentsLoading, setStudentsLoading] = useState(false)
  useEffect(() => {
    if (!isTeacher || !userData.user) return undefined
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
  }, [studentKey, isTeacher, userData.user])

  const studentRows = useMemo(() => computeStudentStats(students, quizzes), [students, quizzes])

  // ---- Actions ----------------------------------------------------------------
  const [saving, setSaving] = useState(false)
  const [regenerating, setRegenerating] = useState(false)

  const handleUpdate = async (e) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    setSaving(true)
    try {
      await updateClassroom(classroom._id, {
        name: data.get('name').trim(),
        subject: data.get('subject').trim(),
        gradeLevel: data.get('gradeLevel'),
        description: data.get('description').trim(),
      })
      toast.success('Class updated')
    } catch (err) {
      toast.error(err.message || 'Could not update the class.')
    } finally {
      setSaving(false)
    }
  }

  const regenerateCode = async () => {
    const ok = await confirm({
      title: 'Generate a new invite code?',
      message: 'The current code will stop working. Students who already joined stay in the class.',
      confirmLabel: 'Generate new code',
    })
    if (!ok) return
    setRegenerating(true)
    try {
      await updateClassroom(classroom._id, {
        name: classroom.name,
        subject: classroom.subject,
        gradeLevel: classroom.gradeLevel,
        description: classroom.description,
        regenerateInviteCode: true,
      })
      toast.success('New invite code generated')
    } catch (err) {
      toast.error(err.message || 'Could not generate a new code.')
    } finally {
      setRegenerating(false)
    }
  }

  const handleDelete = async () => {
    const ok = await confirm({
      title: `Delete “${classroom.name}”?`,
      message: 'This removes the class for everyone. This action can’t be undone.',
      confirmLabel: 'Delete class',
      tone: 'danger',
    })
    if (!ok) return
    try {
      await deleteClassroom(classroom._id)
      toast.success('Class deleted')
      navigate('/', { replace: true })
    } catch (err) {
      toast.error(err.message || 'Could not delete the class.')
    }
  }

  const removeStudent = async (student) => {
    const ok = await confirm({
      title: `Remove ${student.firstName}?`,
      message: `${student.firstName} ${student.lastName} will lose access to this class. They can rejoin with the invite code.`,
      confirmLabel: 'Remove student',
      tone: 'danger',
    })
    if (!ok) return
    try {
      await removeStudentFromClassroom(classroom._id, student._id)
      toast.success(`${student.firstName} was removed from the class`)
    } catch (err) {
      toast.error(err.message || 'Could not remove the student.')
    }
  }

  const startQuiz = (quiz) => {
    quizStore.getState().newQuiz(quiz)
    quizStore.getState().newResults(null)
    navigate('/display-quiz')
  }
  const reviewResult = (quiz, entry) => {
    quizStore.getState().newQuiz(quiz)
    quizStore.getState().newResults(entry.result)
    navigate('/display-result')
  }

  // ---- Render -------------------------------------------------------------------
  if (!classroomData.loaded) return <PageSkeleton />

  if (!classroom) {
    return (
      <EmptyState icon={Users} title="Class not found" description="This class may have been deleted, or you might not be a member of it.">
        <Link to="/" className="btn btn-primary">Back to dashboard</Link>
      </EmptyState>
    )
  }

  const theme = getClassTheme(classroom._id)
  const allResults = quizzes.flatMap((q) => q.results ?? [])
  const average = averagePercent(allResults)
  const studentQuizItems = quizzes
    .filter((q) => q.status === 'active')
    .map((quiz) => {
      const mine = getMyResults(quiz, myId)
      const best = mine.length ? mine.reduce((a, b) => (resultPercent(b) > resultPercent(a) ? b : a)) : null
      return { quiz, mine, best, availability: getAvailability(quiz, myId) }
    })

  return (
    <div>
      {/* Banner */}
      <section className={`relative mb-6 overflow-hidden rounded-3xl bg-linear-to-br ${theme.banner} p-5 text-white shadow-lift md:mb-8 md:p-8`}>
        <span className="absolute -right-12 -top-16 size-64 rounded-full bg-white/15 blur-sm" aria-hidden="true" />
        <span className="absolute -bottom-20 left-1/3 size-56 rounded-full bg-black/10 blur-2xl" aria-hidden="true" />
        <div className="relative">
          <Link to="/" className="mb-4 inline-flex min-h-9 items-center gap-1 rounded-full bg-white/15 py-1.5 pl-2.5 pr-3.5 text-sm font-semibold backdrop-blur transition-colors hover:bg-white/25">
            <ChevronLeft size={16} /> Dashboard
          </Link>
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="min-w-0">
              <h1 className="text-h1 break-words !text-white">{classroom.name}</h1>
              <p className="mt-1.5 text-[15px] font-medium text-white/85">
                {[classroom.subject, classroom.gradeLevel].filter(Boolean).join(' · ')}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="chip !bg-white/20 !text-white"><Users size={13} /> {classroom.students?.length ?? 0} students</span>
                <span className="chip !bg-white/20 !text-white"><ClipboardList size={13} /> {quizzes.length} quizzes</span>
                <span className="chip !bg-white/20 !text-white"><Calendar size={13} /> Since {formatDate(classroom.createdOn)}</span>
              </div>
            </div>
            {isTeacher && (
              <Link to="/generate-quiz" state={{ classroomId: classroom._id }} className="btn btn-lg bg-white !text-ink-900 shadow-lift hover:!bg-ink-50">
                <Sparkles size={18} /> Create quiz
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Tabs: scroll sideways on narrow screens */}
      <div className="no-scrollbar -mx-4 mb-6 overflow-x-auto border-b border-ink-100 px-4 md:mx-0 md:px-0">
        <div role="tablist" aria-label="Class sections" onKeyDown={onTabKeyDown} className="flex w-max gap-1 md:w-auto">
          {tabs.map(({ id: tabId, label, icon: Icon, count }) => {
            const active = tabId === activeTab
            return (
              <button
                key={tabId}
                id={`tab-${tabId}`}
                role="tab"
                type="button"
                aria-selected={active}
                aria-controls={`panel-${tabId}`}
                tabIndex={active ? 0 : -1}
                onClick={() => selectTab(tabId)}
                className={`relative inline-flex min-h-12 items-center gap-2 whitespace-nowrap px-4 text-sm font-semibold transition-colors ${
                  active ? 'text-brand-800' : 'text-ink-500 hover:text-ink-900'
                }`}
              >
                <Icon size={17} />
                {label}
                {count !== undefined && <span className={`rounded-full px-1.5 text-xs ${active ? 'bg-brand-100 text-brand-800' : 'bg-ink-100'}`}>{count}</span>}
                {active && <motion.span layoutId="class-tab" className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-brand-600" />}
              </button>
            )
          })}
        </div>
      </div>

      <div role="tabpanel" id={`panel-${activeTab}`} aria-labelledby={`tab-${activeTab}`} tabIndex={0} className="outline-none">
        {/* ---------------- Overview ---------------- */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <motion.div variants={stagger} initial="hidden" animate="show" className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
              <StatCard icon={Users} label="Students" value={classroom.students?.length ?? 0} tone="sky" />
              <StatCard icon={ClipboardList} label="Quizzes" value={quizzes.length} tone="violet" />
              <StatCard icon={ChartColumn} label="Attempts" value={allResults.length} tone="brand" />
              <StatCard icon={Check} label="Class average" value={allResults.length ? `${average}%` : '–'} tone="amber" />
            </motion.div>

            <div className="grid gap-6 lg:grid-cols-12">
              <section className="card card-pad lg:col-span-7">
                <h2 className="text-h2 mb-4">About this class</h2>
                <p className="whitespace-pre-line text-[15px] text-ink-700">
                  {classroom.description || <span className="text-ink-400">No description provided.</span>}
                </p>
                <dl className="mt-6 grid gap-4 border-t border-ink-100 pt-5 xs:grid-cols-2">
                  <div>
                    <dt className="text-sm font-semibold text-ink-500">Created</dt>
                    <dd className="mt-0.5 font-semibold">{formatDate(classroom.createdOn, { day: 'numeric', month: 'long', year: 'numeric' })}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-semibold text-ink-500">Teachers</dt>
                    <dd className="mt-0.5 font-semibold">{classroom.teachers?.length ?? 0}</dd>
                  </div>
                </dl>
              </section>

              {isTeacher && (
                <section className="card card-pad lg:col-span-5">
                  <h2 className="text-h2">Invite students</h2>
                  <p className="mb-4 mt-1 text-sm text-ink-500">Share this code. Students enter it under “Join a class”.</p>
                  <InviteCode code={classroom.inviteCode} onRegenerate={regenerateCode} regenerating={regenerating} large />
                </section>
              )}
            </div>
          </div>
        )}

        {/* ---------------- Students (teacher) ---------------- */}
        {activeTab === 'students' && isTeacher && (
          <>
            {!classroom.students?.length ? (
              <EmptyState icon={Users} title="No students have joined yet" description="Share the invite code and they’ll appear here as soon as they join.">
                <button type="button" onClick={() => selectTab('overview')} className="btn btn-primary">Get the invite code</button>
              </EmptyState>
            ) : studentsLoading && !students.length ? (
              <Skeleton className="h-48" />
            ) : (
              <StudentList students={studentRows.filter((s) => classroom.students.includes(s._id))} onRemove={removeStudent} />
            )}
          </>
        )}

        {/* ---------------- Quizzes ---------------- */}
        {activeTab === 'quizzes' && (
          <>
            {isTeacher ? (
              quizzes.length === 0 ? (
                <EmptyState icon={ClipboardList} title="No quizzes for this class yet" description="Generate a quiz and assign it to this class.">
                  <Link to="/generate-quiz" state={{ classroomId: classroom._id }} className="btn btn-primary">
                    <Plus size={18} /> Create the first quiz
                  </Link>
                </EmptyState>
              ) : (
                <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {[...quizzes].sort((a, b) => new Date(b.createdOn) - new Date(a.createdOn)).map((quiz) => (
                    <QuizCard key={quiz._id} quiz={quiz} actions={quizActions} />
                  ))}
                </motion.div>
              )
            ) : studentQuizItems.length === 0 ? (
              <EmptyState icon={ClipboardList} title="No quizzes available" description="When your teacher publishes a quiz for this class, it will appear here." />
            ) : (
              <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {studentQuizItems.map(({ quiz, mine, best, availability }) => (
                  <StudentQuizCard
                    key={quiz._id}
                    quiz={quiz}
                    availability={availability}
                    bestResult={best}
                    onStart={() => startQuiz(quiz)}
                    onReview={() => reviewResult(quiz, mine[0])}
                  />
                ))}
              </motion.div>
            )}
          </>
        )}

        {/* ---------------- Settings (teacher) ---------------- */}
        {activeTab === 'settings' && isTeacher && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form key={classroom._id} onSubmit={handleUpdate} className="card card-pad space-y-5 lg:col-span-8">
              <h2 className="text-h2">Class details</h2>
              <Field label="Class name" htmlFor="s-name">
                <input id="s-name" name="name" required maxLength={80} defaultValue={classroom.name} className="input" />
              </Field>
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Subject" htmlFor="s-subject">
                  <input id="s-subject" name="subject" required maxLength={60} defaultValue={classroom.subject} className="input" />
                </Field>
                <Field label="Grade level" htmlFor="s-grade">
                  <select id="s-grade" name="gradeLevel" required defaultValue={classroom.gradeLevel} className="input">
                    {!GRADES.includes(classroom.gradeLevel) && <option value={classroom.gradeLevel}>{classroom.gradeLevel}</option>}
                    {GRADES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label="Description" htmlFor="s-desc" optional>
                <textarea id="s-desc" name="description" rows={4} maxLength={400} defaultValue={classroom.description} className="input" />
              </Field>
              <div className="flex justify-end border-t border-ink-100 pt-5">
                <button type="submit" disabled={saving} className="btn btn-primary w-full sm:w-auto">
                  {saving && <LoaderCircle size={18} className="animate-spin" />}
                  {saving ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>

            <div className="space-y-6 lg:col-span-4">
              <section className="card card-pad">
                <h2 className="text-lg font-bold">Invite code</h2>
                <p className="mb-4 mt-1 text-sm text-ink-500">Generating a new code invalidates the current one.</p>
                <InviteCode code={classroom.inviteCode} onRegenerate={regenerateCode} regenerating={regenerating} />
              </section>

              <section className="card card-pad border-rose-200">
                <h2 className="text-lg font-bold text-rose-700">Danger zone</h2>
                <p className="mb-4 mt-1 text-sm text-ink-500">Deleting a class can’t be undone.</p>
                <button type="button" onClick={handleDelete} className="btn btn-danger w-full">
                  <Trash2 size={17} /> Delete class
                </button>
              </section>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default ClassroomDashboard
