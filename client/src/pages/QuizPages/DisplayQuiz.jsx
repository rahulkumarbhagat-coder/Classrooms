import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Clock, Eye, FileText, LoaderCircle, Send, X } from 'lucide-react'
import quizStore from '../../store/quizStore'
import { useAuth } from '../../utils/authUtils'
import { useClassroom } from '../../utils/classroomUtils'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { formatClock } from '../../utils/format'
import { SERVER_UNREACHABLE, isNetworkError } from '../../utils/authErrors'
import {
  cleanAnswer,
  getQuestions,
  getQuizMinutes,
  isMcq,
  isTrueFalse,
  isWritten,
  normaliseTrueFalse,
} from '../../utils/quiz'
import EmptyState from '../../components/ui/EmptyState'
import { useToast } from '../../components/ui/toastContext'
import { useConfirm } from '../../components/ui/confirmContext'
import { EASE } from '../../components/ui/motion'

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
const WRITTEN_GRADING_TIMEOUT_MS = 40000

/** The AI prefixes options with "a) ". We show our own letter badge, so drop the prefix for display. */
const displayOption = (option) => String(option).replace(/^\s*[A-Za-z][).]\s+/, '')

const optionCard =
  'group flex cursor-pointer items-start gap-3.5 rounded-2xl border-2 border-white/10 bg-white/[0.04] px-4 py-3.5 transition-colors hover:border-white/25 has-[:checked]:border-brand-400 has-[:checked]:bg-brand-500/15 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-300'
const optionBadge =
  'grid size-7 shrink-0 place-items-center rounded-full border-2 border-white/25 text-xs font-bold text-white/70 transition-colors group-has-[:checked]:border-brand-400 group-has-[:checked]:bg-brand-400 group-has-[:checked]:text-ink-950'

function QuizRunner({ quiz, attempt }) {
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const { userData } = useAuth()
  const { upsertQuiz } = useClassroom()
  const newQuiz = quizStore((s) => s.newQuiz)
  const newResults = quizStore((s) => s.newResults)

  const questions = getQuestions(quiz)
  const details = quiz.generatedQuiz?.quiz_details ?? {}
  // Students get an attempt from the server, which decides how long they have. Teachers preview with the quiz's own time.
  const preview = !attempt
  const [totalSeconds] = useState(() => (attempt ? Math.max(1, Math.ceil(attempt.remainingMs / 1000)) : getQuizMinutes(quiz) * 60))

  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds)
  const [submitting, setSubmitting] = useState(false)
  const [endAt] = useState(() => Date.now() + totalSeconds * 1000)
  const submittedRef = useRef(false)
  const autoSubmitTriedRef = useRef(false)
  const submitRef = useRef(null)

  const question = questions[index]
  const answered = questions.filter((q) => (answers[q.question_number] ?? '').toString().trim() !== '').length
  const isLast = index === questions.length - 1
  const setAnswer = (number, value) => setAnswers((a) => ({ ...a, [number]: value }))

  // ---- Teacher preview: marked here, never saved ----------------------------------------------------
  const gradePreview = async () => {
    const token = await userData.user.getIdToken()
    const graded = await Promise.all(
      questions.map(async (q) => {
        const userAnswer = answers[q.question_number] ?? ''
        let isCorrect = false

        if (isMcq(q)) {
          isCorrect = cleanAnswer(userAnswer) !== '' && cleanAnswer(userAnswer) === cleanAnswer(q.answer)
        } else if (isTrueFalse(q)) {
          const given = normaliseTrueFalse(userAnswer)
          isCorrect = given !== '' && given === normaliseTrueFalse(q.answer)
        } else if (isWritten(q) && userAnswer.trim()) {
          // A hung AI request must never block the whole preview.
          const controller = new AbortController()
          const timeout = setTimeout(() => controller.abort(), WRITTEN_GRADING_TIMEOUT_MS)
          try {
            const response = await fetch(`${BASE_URL}/quiz/check`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ userAnswer: { question: q.question_text, answer: userAnswer } }),
              signal: controller.signal,
            })
            const result = await response.json()
            isCorrect = response.ok && (result.isCorrect === true || result.isCorrect === 'true')
          } catch {
            isCorrect = false
          } finally {
            clearTimeout(timeout)
          }
        }
        return { question: q.question_text, userAnswer, isCorrect }
      }),
    )
    const correct = graded.filter((g) => g.isCorrect).length
    return { quizResults: graded, score: `${correct}/${questions.length}`, correct, inCorrect: questions.length - correct }
  }

  // ---- Student: the server marks it -------------------------------------------------------------------
  const submitToServer = async () => {
    const token = await userData.user.getIdToken()
    const response = await fetch(`${BASE_URL}/quiz/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ attemptId: attempt._id, answers }),
    })
    const data = await response.json().catch(() => null)
    if (!response.ok) throw Object.assign(new Error(data?.error || 'We couldn’t submit your quiz.'), { code: data?.code })
    return data
  }

  const submit = async () => {
    if (submittedRef.current) return
    submittedRef.current = true
    setSubmitting(true)

    try {
      if (preview) {
        newResults(await gradePreview())
      } else {
        const { result, updatedQuiz } = await submitToServer()
        newQuiz(updatedQuiz)
        upsertQuiz(updatedQuiz)
        newResults(result)
      }
      navigate('/display-result', { replace: true })
    } catch (error) {
      if (error.code === 'time_up' || error.code === 'already_submitted') {
        // The server won't take this attempt any more, so there's nothing left to retry.
        toast.error(error.message)
        navigate('/', { replace: true })
        return
      }
      // Nothing was recorded, so let the student try again while their time lasts.
      console.error('Error submitting quiz:', error)
      toast.error(isNetworkError(error) ? SERVER_UNREACHABLE : `${error.message} Your answers are still here, so try submitting again.`)
      submittedRef.current = false
      setSubmitting(false)
    }
  }

  // ---- Clock: derived from a fixed end time so background tabs can't drift --------
  useEffect(() => {
    submitRef.current = submit
  })
  useEffect(() => {
    const tick = () => {
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000))
      setSecondsLeft(left)
      if (left <= 0 && !autoSubmitTriedRef.current) {
        autoSubmitTriedRef.current = true // one automatic try; after that the student can press Submit themselves
        submitRef.current?.()
      }
    }
    const id = setInterval(tick, 500)
    return () => clearInterval(id)
  }, [endAt])

  // Warn before the tab is closed mid-quiz.
  useEffect(() => {
    if (submitting) return undefined
    const warn = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [submitting])

  const handleSubmitClick = async () => {
    const missing = questions.length - answered
    const ok = await confirm({
      title: 'Submit your quiz?',
      message: missing > 0 ? `You haven’t answered ${missing} ${missing === 1 ? 'question' : 'questions'}. Unanswered questions score zero.` : 'You can’t change your answers after submitting.',
      confirmLabel: 'Submit quiz',
    })
    if (ok) submit()
  }

  const handleExit = async () => {
    const ok = await confirm({
      title: 'Leave this quiz?',
      message: preview ? 'Nothing is saved in preview mode.' : 'This attempt has already started and counts towards your attempts. If you leave now, your answers so far are lost.',
      confirmLabel: 'Leave quiz',
      cancelLabel: 'Keep going',
      tone: 'danger',
    })
    if (ok) navigate(-1)
  }

  const warn = secondsLeft <= Math.max(60, totalSeconds * 0.2)
  const danger = secondsLeft <= 15
  const timerTone = danger ? 'bg-rose-500/20 text-rose-200 ring-rose-400/40 animate-pulse' : warn ? 'bg-amber-500/20 text-amber-200 ring-amber-400/40' : 'bg-white/10 text-white ring-white/15'
  const number = question.question_number

  return (
    <div className="relative flex min-h-svh flex-col overflow-hidden bg-ink-950 text-white">
      <div className="pointer-events-none absolute -left-32 -top-32 size-[28rem] rounded-full bg-brand-500/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-40 -right-32 size-[30rem] rounded-full bg-sky-500/10 blur-3xl" aria-hidden="true" />

      {/* Top bar */}
      <header className="pt-safe sticky top-0 z-20 border-b border-white/10 bg-ink-950/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-4xl items-center gap-3 px-4 md:px-6">
          <button type="button" onClick={handleExit} aria-label="Exit quiz" className="btn btn-icon btn-sm shrink-0 border-white/15 bg-white/10 text-white hover:!bg-white/20">
            <X size={18} />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold md:text-base">{quiz.title || details.topic || 'Quiz'}</p>
            <p className="truncate text-xs text-white/60">
              {details.difficulty && `${details.difficulty} · `}Question {index + 1} of {questions.length}
            </p>
          </div>
          {preview && (
            <span className="chip hidden !bg-amber-400/15 !text-amber-200 sm:inline-flex"><Eye size={13} /> Preview</span>
          )}
          <div role="timer" aria-label="Time left" className={`flex items-center gap-2 rounded-full px-3.5 py-2 font-mono text-sm font-bold tabular-nums ring-1 transition-colors ${timerTone}`}>
            <Clock size={15} /> {formatClock(secondsLeft)}
          </div>
        </div>
        <div className="h-1 bg-white/10" role="progressbar" aria-label="Questions answered" aria-valuenow={answered} aria-valuemin={0} aria-valuemax={questions.length}>
          <div className="h-full bg-linear-to-r from-brand-400 to-teal-300 transition-[width] duration-500" style={{ width: `${(answered / questions.length) * 100}%` }} />
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-3xl flex-1 px-4 py-6 md:px-6 md:py-10">
        {/* Question navigator */}
        <nav aria-label="Questions" className="no-scrollbar -mx-4 mb-6 overflow-x-auto px-4 md:mx-0 md:px-0">
          <ol className="flex w-max gap-2 md:w-auto md:flex-wrap">
            {questions.map((q, i) => {
              const done = (answers[q.question_number] ?? '').toString().trim() !== ''
              const current = i === index
              return (
                <li key={q.question_number}>
                  <button
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Question ${i + 1}${done ? ', answered' : ''}`}
                    aria-current={current ? 'step' : undefined}
                    className={`grid size-10 place-items-center rounded-xl text-sm font-bold transition-all ${
                      current ? 'bg-white text-ink-950 shadow-glow' : done ? 'bg-brand-500/25 text-brand-200 ring-1 ring-brand-400/40' : 'bg-white/10 text-white/60 hover:bg-white/15'
                    }`}
                  >
                    {i + 1}
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>

        <AnimatePresence mode="wait">
          <motion.section
            key={number}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="rounded-3xl border border-white/10 bg-white/[0.05] p-5 shadow-2xl backdrop-blur md:p-8"
          >
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="chip !bg-brand-400/15 !text-brand-200">Question {index + 1}</span>
              <span className="chip !bg-white/10 !text-white/70">{isMcq(question) ? 'Multiple choice' : isTrueFalse(question) ? 'True / False' : 'Written answer'}</span>
            </div>
            <h2 className="break-words text-xl font-bold leading-snug !text-white md:text-2xl">{question.question_text}</h2>

            <div className="mt-6">
              {isMcq(question) && question.options && (
                <div role="radiogroup" aria-label="Answer options" className="grid gap-3">
                  {question.options.map((option, i) => (
                    <label key={i} className={optionCard}>
                      <input type="radio" name={`q-${number}`} className="sr-only" checked={answers[number] === option} onChange={() => setAnswer(number, option)} />
                      <span className={optionBadge}>{String.fromCharCode(65 + i)}</span>
                      <span className="min-w-0 break-words pt-0.5 text-[15px] md:text-base">{displayOption(option)}</span>
                    </label>
                  ))}
                </div>
              )}

              {isTrueFalse(question) && (
                <div role="radiogroup" aria-label="True or false" className="grid gap-3 xs:grid-cols-2">
                  {['True', 'False'].map((value) => (
                    <label key={value} className={`${optionCard} items-center justify-center py-5 text-lg font-bold`}>
                      <input type="radio" name={`q-${number}`} className="sr-only" checked={answers[number] === value} onChange={() => setAnswer(number, value)} />
                      {value}
                    </label>
                  ))}
                </div>
              )}

              {isWritten(question) && (
                <div>
                  <textarea
                    aria-label="Your answer"
                    value={answers[number] ?? ''}
                    onChange={(e) => setAnswer(number, e.target.value)}
                    rows={7}
                    placeholder="Write your answer here…"
                    className="w-full resize-y rounded-2xl border-2 border-white/10 bg-white/[0.04] p-4 text-base text-white placeholder:text-white/35 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-400/15"
                  />
                  <p className="mt-2 text-xs text-white/50">{(answers[number] ?? '').length} characters · marked by AI after you submit</p>
                </div>
              )}
            </div>
          </motion.section>
        </AnimatePresence>
      </main>

      {/* Previous / Next: sticks to the bottom so thumbs can reach it */}
      <footer className="pb-safe sticky bottom-0 z-20 border-t border-white/10 bg-ink-950/85 px-4 pt-3 backdrop-blur-xl md:px-6">
        <div className="mx-auto flex max-w-3xl gap-3">
          <button type="button" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0} className="btn btn-lg flex-1 border-white/15 bg-white/10 text-white hover:!bg-white/20 sm:flex-none sm:px-8">
            <ArrowLeft size={18} /> Previous
          </button>
          {isLast ? (
            <button type="button" onClick={handleSubmitClick} className="btn btn-primary btn-lg flex-1">
              <Send size={18} /> Submit quiz
            </button>
          ) : (
            <button type="button" onClick={() => setIndex((i) => Math.min(questions.length - 1, i + 1))} className="btn btn-primary btn-lg flex-1">
              Next <ArrowRight size={18} />
            </button>
          )}
        </div>
      </footer>

      {/* Grading overlay */}
      <AnimatePresence>
        {submitting && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status" aria-live="assertive" className="fixed inset-0 z-50 grid place-items-center bg-ink-950/90 px-6 text-center backdrop-blur-md">
            <div className="max-w-xs">
              <span className="mx-auto mb-5 grid size-16 place-items-center rounded-3xl bg-brand-500/20 text-brand-300">
                <LoaderCircle size={32} className="animate-spin" />
              </span>
              <h2 className="text-xl font-bold !text-white">Grading your answers…</h2>
              <p className="mt-2 text-sm text-white/60">Written answers are checked by AI, so this can take a few seconds.</p>
              <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-300"><Check size={14} /> {answered} of {questions.length} answered</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Opens (or resumes) the student's attempt. Shared by identical in-flight calls, so React's double effect can't start two. */
const inFlight = new Map()
const requestAttempt = (quizId, getToken) => {
  if (!inFlight.has(quizId)) {
    const request = (async () => {
      const token = await getToken()
      const response = await fetch(`${BASE_URL}/quiz/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ quizId }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) throw Object.assign(new Error(data?.error || 'We couldn’t start this quiz.'), { code: data?.code })
      return data
    })().finally(() => setTimeout(() => inFlight.delete(quizId), 1500))
    inFlight.set(quizId, request)
  }
  return inFlight.get(quizId)
}

function NoQuiz({ title, description }) {
  return (
    <div className="grid min-h-svh place-items-center px-4">
      <div className="w-full max-w-md">
        <EmptyState icon={FileText} title={title} description={description}>
          <Link to="/" className="btn btn-primary">Back to dashboard</Link>
        </EmptyState>
      </div>
    </div>
  )
}

export default function DisplayQuiz() {
  useDocumentTitle('Quiz')
  const { userData } = useAuth()
  const quizData = quizStore((s) => s.quizData)
  const isTeacher = Boolean(userData.isTeacher)
  const quizId = quizData?._id

  const [session, setSession] = useState(null) // { quiz, attempt } once the server has opened an attempt
  const [error, setError] = useState('')

  useEffect(() => {
    if (isTeacher || !quizId || !userData.user) return undefined
    let cancelled = false
    setSession(null)
    setError('')
    requestAttempt(quizId, () => userData.user.getIdToken())
      .then((data) => !cancelled && setSession(data))
      .catch((err) => !cancelled && setError(isNetworkError(err) ? SERVER_UNREACHABLE : err.message))
    return () => {
      cancelled = true
    }
  }, [isTeacher, quizId, userData.user])

  if (!quizId) return <NoQuiz title="No quiz loaded" description="Open a quiz from your dashboard to start it." />

  // Teachers preview straight from their own copy of the quiz.
  if (isTeacher) {
    return getQuestions(quizData).length ? <QuizRunner key={quizId} quiz={quizData} /> : <NoQuiz title="No quiz loaded" description="This quiz has no questions yet." />
  }

  if (error) return <NoQuiz title="You can’t start this quiz" description={error} />
  if (!session) {
    return (
      <div className="grid min-h-svh place-items-center bg-ink-950 px-4 text-white" role="status">
        <div className="text-center">
          <LoaderCircle size={32} className="mx-auto animate-spin text-brand-300" />
          <p className="mt-4 font-semibold">Getting your quiz ready…</p>
        </div>
      </div>
    )
  }
  if (!getQuestions(session.quiz).length) return <NoQuiz title="No questions" description="This quiz doesn’t have any questions yet." />
  return <QuizRunner key={session.attempt._id} quiz={session.quiz} attempt={session.attempt} />
}
