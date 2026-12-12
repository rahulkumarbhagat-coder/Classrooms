import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, CalendarClock, Clock, ListChecks, LoaderCircle, Minus, Plus, Rocket, Save, Sparkles, Zap } from 'lucide-react'
import quizStore from '../../store/quizStore'
import { useAuth } from '../../utils/authUtils'
import { useClassroom } from '../../utils/classroomUtils'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { getQuestionCount, getQuizMinutes } from '../../utils/quiz'
import PageHeader from '../../components/ui/PageHeader'
import Stepper from '../../components/ui/Stepper'
import EmptyState from '../../components/ui/EmptyState'
import Field from '../../components/ui/Field'
import FormAlert from '../../components/ui/FormAlert'
import { useToast } from '../../components/ui/toastContext'

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'

/** "2026-01-31T09:30" (local time from <input type=datetime-local>) -> ISO string, or null. */
const toIso = (value) => {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

const QuizSetting = () => {
  useDocumentTitle('Publish quiz')
  const { userData } = useAuth()
  const { upsertQuiz } = useClassroom()
  const navigate = useNavigate()
  const toast = useToast()
  const quizData = quizStore((s) => s.quizData)
  const newQuiz = quizStore((s) => s.newQuiz)

  const [scheduled, setScheduled] = useState(false)
  const [attempts, setAttempts] = useState(1)
  const [timeLimit, setTimeLimit] = useState(quizData?.timeLimit ?? '')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!quizData?.generatedQuiz) {
    return (
      <EmptyState icon={Sparkles} title="No quiz selected" description="Create or open a draft quiz to choose its publishing settings.">
        <Link to="/generate-quiz" className="btn btn-primary">Create a quiz</Link>
      </EmptyState>
    )
  }

  const details = quizData.generatedQuiz.quiz_details ?? {}

  const publish = async () => {
    setError('')
    const startingAt = scheduled ? toIso(start) : null
    const endingAt = scheduled ? toIso(end) : null
    if (scheduled && !startingAt && !endingAt) return setError('Pick a start time, an end time, or both. Or choose “Available immediately”.')
    if (startingAt && endingAt && new Date(endingAt) <= new Date(startingAt)) return setError('The end time must be after the start time.')
    if (endingAt && new Date(endingAt) <= new Date()) return setError('The end time is in the past.')
    const minutesGiven = timeLimit === '' ? null : Number(timeLimit)
    if (minutesGiven !== null && (!Number.isInteger(minutesGiven) || minutesGiven < 1 || minutesGiven > 300)) return setError('The time limit must be a whole number of minutes between 1 and 300.')

    setBusy(true)
    try {
      const token = await userData.user.getIdToken()
      const response = await fetch(`${BASE_URL}/quiz/update-quiz`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          quizId: quizData._id,
          updatedQuizData: { status: 'active', attempts: Math.max(1, Number(attempts) || 1), startingAt, endingAt, timeLimit: minutesGiven },
        }),
      })
      const result = await response.json()
      if (!response.ok || !result.success) throw new Error('publish failed')
      newQuiz(result.updatedQuiz)
      upsertQuiz(result.updatedQuiz)
      toast.success('Quiz published! Students can see it now.')
      navigate(quizData.classroom ? `/classroom/${quizData.classroom}?tab=quizzes` : '/')
    } catch {
      toast.error('Could not publish the quiz. Please try again.')
      setBusy(false)
    }
  }

  const options = [
    { value: false, icon: Zap, title: 'Available immediately', text: 'Students can start as soon as you publish.' },
    { value: true, icon: CalendarClock, title: 'Schedule availability', text: 'Choose when the quiz opens and closes.' },
  ]

  return (
    <>
      <PageHeader back eyebrow="Step 3 of 3" title="Publish settings" subtitle="Decide when students can take the quiz and how many attempts they get." />
      <Stepper current={2} className="mb-6 max-w-md md:mb-8" />

      <div className="grid gap-6 pb-28 md:pb-4 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-6 lg:col-span-8">
          <section className="card card-pad">
            <h2 className="text-h2">Availability</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2" role="radiogroup" aria-label="Availability">
              {options.map(({ value, icon: Icon, title, text }) => {
                const active = scheduled === value
                return (
                  <button
                    key={title}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setScheduled(value)}
                    className={`flex items-start gap-3.5 rounded-2xl border-2 p-4 text-left transition-all ${active ? 'border-brand-500 bg-brand-50 shadow-glow' : 'border-ink-100 bg-white hover:border-ink-300'}`}
                  >
                    <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${active ? 'bg-brand-600 text-white' : 'bg-ink-100 text-ink-600'}`}><Icon size={19} /></span>
                    <span>
                      <span className="block font-bold">{title}</span>
                      <span className="mt-0.5 block text-[13px] leading-snug text-ink-500">{text}</span>
                    </span>
                  </button>
                )
              })}
            </div>

            {scheduled && (
              <div className="mt-5 grid gap-5 border-t border-ink-100 pt-5 md:grid-cols-2">
                <Field label="Opens" htmlFor="start" optional>
                  <input id="start" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} className="input" />
                </Field>
                <Field label="Closes" htmlFor="end" optional>
                  <input id="end" type="datetime-local" min={start || undefined} value={end} onChange={(e) => setEnd(e.target.value)} className="input" />
                </Field>
              </div>
            )}
          </section>

          <section className="card card-pad">
            <h2 className="text-h2">Student access</h2>
            <Field label="Allowed attempts" htmlFor="attempts" className="mt-4" hint="How many times each student may take this quiz.">
              <div className="flex w-full max-w-xs items-center gap-2">
                <button type="button" aria-label="Fewer attempts" onClick={() => setAttempts((a) => Math.max(1, Number(a) - 1))} className="btn btn-outline btn-icon shrink-0"><Minus size={18} /></button>
                <input id="attempts" type="number" inputMode="numeric" min={1} max={10} value={attempts} onChange={(e) => setAttempts(e.target.value)} onBlur={() => setAttempts((a) => Math.min(10, Math.max(1, Number(a) || 1)))} className="input text-center font-bold" />
                <button type="button" aria-label="More attempts" onClick={() => setAttempts((a) => Math.min(10, Number(a) + 1))} className="btn btn-outline btn-icon shrink-0"><Plus size={18} /></button>
              </div>
            </Field>
            <Field label="Time limit" htmlFor="timeLimit" optional className="mt-5" hint={`Minutes each student gets once they start. Leave empty for about ${getQuizMinutes({ ...quizData, timeLimit: null })} minutes (one per question).`}>
              <input id="timeLimit" type="number" inputMode="numeric" min={1} max={300} value={timeLimit} onChange={(e) => setTimeLimit(e.target.value)} placeholder={String(getQuizMinutes({ ...quizData, timeLimit: null }))} className="input max-w-xs" />
            </Field>
          </section>

          <FormAlert>{error}</FormAlert>
        </div>

        <aside className="lg:col-span-4">
          <div className="card card-pad lg:sticky lg:top-8">
            <h2 className="text-lg font-bold">Quiz details</h2>
            <p className="mt-2 break-words font-semibold">{quizData.title || 'Untitled quiz'}</p>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-600">
              <li className="flex items-center gap-2.5"><ListChecks size={16} className="text-brand-600" /> {getQuestionCount(quizData)} questions</li>
              {details.difficulty && <li className="flex items-center gap-2.5"><Sparkles size={16} className="text-brand-600" /> {details.difficulty} difficulty</li>}
              <li className="flex items-center gap-2.5"><Clock size={16} className="text-brand-600" /> {timeLimit === '' ? 'About ' : ''}{timeLimit === '' ? getQuizMinutes({ ...quizData, timeLimit: null }) : Number(timeLimit) || '?'} minutes</li>
            </ul>
          </div>
        </aside>
      </div>

      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-ink-100 bg-white/90 px-4 pt-3 backdrop-blur-xl md:static md:z-auto md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
        <div className="mx-auto flex max-w-3xl items-center gap-2.5 sm:justify-center md:mt-2">
          <button type="button" onClick={() => navigate('/review-quiz')} aria-label="Back to questions" title="Back to questions" className="btn btn-outline max-sm:px-3.5"><ArrowLeft size={17} /> <span className="hidden sm:inline">Back to questions</span></button>
          <button type="button" onClick={() => { toast.success('Saved as a draft'); navigate('/') }} aria-label="Save as draft" title="Save as draft" className="btn btn-outline max-sm:px-3.5"><Save size={17} /> <span className="hidden sm:inline">Save as draft</span></button>
          <button type="button" onClick={publish} disabled={busy} className="btn btn-primary max-sm:flex-1 sm:order-last">
            {busy ? <LoaderCircle size={17} className="animate-spin" /> : <Rocket size={17} />} {busy ? 'Publishing…' : 'Publish quiz'}
          </button>
        </div>
      </div>
    </>
  )
}

export default QuizSetting
