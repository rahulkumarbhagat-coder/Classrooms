import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  ImagePlus,
  ListChecks,
  Minus,
  PenLine,
  Plus,
  MessageSquare,
  Sparkles,
  ToggleLeft,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import quizStore from '../../store/quizStore'
import { useClassroom } from '../../utils/classroomUtils'
import { useAuth } from '../../utils/authUtils'
import { SERVER_UNREACHABLE, isNetworkError } from '../../utils/authErrors'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import PageHeader from '../../components/ui/PageHeader'
import Stepper from '../../components/ui/Stepper'
import Field from '../../components/ui/Field'
import QuizLoader from '../../components/QuizLoader'
import { useToast } from '../../components/ui/toastContext'

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
const MAX_IMAGE_MB = 8
const MAX_QUESTIONS = 30

const DIFFICULTIES = [
  { value: 'Easy', bars: 1, text: 'Basic recall and simple concepts' },
  { value: 'Medium', bars: 2, text: 'Applying concepts to problems' },
  { value: 'Hard', bars: 3, text: 'Analysis and evaluation' },
]

const TYPES = [
  { value: 'Multiple Choice', icon: ListChecks, text: 'Four options, one answer' },
  { value: 'True/False', icon: ToggleLeft, text: 'Quick binary statements' },
  { value: 'Short Answer', icon: MessageSquare, text: '2–4 line responses' },
  { value: 'Essay', icon: PenLine, text: 'Long-form written answers' },
]

const DEFAULTS = {
  title: '',
  class: '',
  description: '',
  topic: '',
  detailedTopic: '',
  difficulty: 'Medium',
  questionTypes: ['Multiple Choice'],
  numQuestions: 5,
}

const clampCount = (n) => Math.min(MAX_QUESTIONS, Math.max(1, Number(n) || 1))

function Section({ step, title, description, children }) {
  return (
    <section className="card card-pad">
      <div className="mb-5 flex items-start gap-3.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-brand-50 text-sm font-extrabold text-brand-700">{step}</span>
        <div>
          <h2 className="text-lg font-bold md:text-xl">{title}</h2>
          <p className="mt-0.5 text-sm text-ink-500">{description}</p>
        </div>
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  )
}

const QuizForm = () => {
  useDocumentTitle('Create quiz')
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const { classroomData, upsertQuiz } = useClassroom()
  const { userData } = useAuth()
  const newQuiz = quizStore((s) => s.newQuiz)

  // Arriving from a class page preselects the class; "Regenerate" prefills everything.
  const [quizData, setQuizData] = useState(() => ({
    ...DEFAULTS,
    class: location.state?.classroomId ?? '',
    ...(location.state?.prefill ?? {}),
  }))
  const [image, setImage] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const abortRef = useRef(null)
  const timerRef = useRef(null)

  const previewUrl = useMemo(() => (image ? URL.createObjectURL(image) : null), [image])
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl])
  useEffect(() => () => clearInterval(timerRef.current), [])

  const update = (e) => {
    const { name, value } = e.target
    setQuizData((q) => ({ ...q, [name]: value }))
    setErrors((er) => ({ ...er, [name]: undefined }))
  }

  const toggleType = (type) => {
    setErrors((er) => ({ ...er, questionTypes: undefined }))
    setQuizData((q) => ({
      ...q,
      questionTypes: q.questionTypes.includes(type) ? q.questionTypes.filter((t) => t !== type) : [...q.questionTypes, type],
    }))
  }

  const pickImage = (file) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('Please choose an image file (PNG, JPG or WebP).')
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) return toast.error(`That image is larger than ${MAX_IMAGE_MB} MB.`)
    setImage(file)
    setErrors((er) => ({ ...er, topic: undefined }))
  }

  const validate = () => {
    const next = {}
    if (!quizData.title.trim()) next.title = 'Give your quiz a title.'
    if (!quizData.topic.trim() && !image) next.topic = 'Enter a topic or upload an image for the AI to use.'
    if (quizData.questionTypes.length === 0) next.questionTypes = 'Pick at least one question type.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const stopProgress = () => clearInterval(timerRef.current)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) {
      toast.error('Please fix the highlighted fields.')
      return
    }

    const controller = new AbortController()
    abortRef.current = controller
    setProgress(6)
    setLoading(true)
    // The server doesn't stream progress, so ease towards 92% and jump to 100% when it answers.
    timerRef.current = setInterval(() => setProgress((p) => (p >= 92 ? p : p + Math.max(0.4, (92 - p) / 28))), 350)

    try {
      const body = new FormData()
      if (image) body.append('image', image)
      body.append('topic', [quizData.topic.trim(), quizData.detailedTopic.trim()].filter(Boolean).join(', '))
      body.append('title', quizData.title.trim())
      body.append('description', quizData.description.trim())
      body.append('difficulty', quizData.difficulty)
      body.append('type', quizData.questionTypes)
      body.append('noOfQuestions', clampCount(quizData.numQuestions))
      body.append('classroom', quizData.class)

      const token = await userData.user.getIdToken()
      const response = await fetch(`${BASE_URL}/quiz/create`, { method: 'POST', body, headers: { Authorization: `Bearer ${token}` }, signal: controller.signal })
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.error || 'Failed to create the quiz')
      const quiz = data

      stopProgress()
      setProgress(100)
      newQuiz(quiz)
      upsertQuiz(quiz)
      setTimeout(() => navigate('/review-quiz'), 450)
    } catch (error) {
      stopProgress()
      setLoading(false)
      if (error.name !== 'AbortError') {
        console.error('Error creating the quiz:', error)
        toast.error(isNetworkError(error) ? SERVER_UNREACHABLE : error.message || 'The AI couldn’t generate this quiz. Try rewording the topic, or try again in a moment.')
      }
    }
  }

  const cancel = () => {
    abortRef.current?.abort()
    stopProgress()
    setLoading(false)
    setProgress(0)
  }

  const selectedClass = classroomData.classrooms.find((c) => c._id === quizData.class)

  if (loading) {
    return (
      <>
        <PageHeader title="Creating your quiz" subtitle="Sit tight while the AI does the heavy lifting." />
        <QuizLoader progress={progress} onCancel={cancel} />
      </>
    )
  }

  return (
    <>
      <PageHeader back eyebrow="New quiz" title="Create an AI quiz" subtitle="Tell the AI what to test. You’ll review and edit every question before publishing." />
      <Stepper current={0} className="mb-6 max-w-md md:mb-8" />

      <form onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-6 lg:col-span-8">
          <Section step="1" title="Basic information" description="What is this quiz called, and who is it for?">
            <Field label="Quiz title" htmlFor="title" error={errors.title}>
              <input id="title" name="title" value={quizData.title} onChange={update} maxLength={100} placeholder="e.g. Photosynthesis checkpoint" aria-invalid={Boolean(errors.title)} className="input" />
            </Field>
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Class" htmlFor="class" optional hint="Leave empty to keep it as a standalone quiz.">
                <select id="class" name="class" value={quizData.class} onChange={update} className="input">
                  <option value="">No class (standalone)</option>
                  {classroomData.classrooms.map((c) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Description" htmlFor="description" optional hint="Students see this before they start.">
              <textarea id="description" name="description" value={quizData.description} onChange={update} rows={3} maxLength={400} placeholder="What does this quiz cover?" className="input" />
            </Field>
          </Section>

          <Section step="2" title="Topic & content" description="Give the AI something to work from: a topic, a photo of your notes, or both.">
            <Field label="Topic" htmlFor="topic" error={errors.topic}>
              <input id="topic" name="topic" value={quizData.topic} onChange={update} placeholder="e.g. Algebra, World War II, the water cycle" aria-invalid={Boolean(errors.topic)} className="input" />
            </Field>
            <Field label="More detail" htmlFor="detailedTopic" optional hint="The more specific you are, the better the questions.">
              <textarea id="detailedTopic" name="detailedTopic" value={quizData.detailedTopic} onChange={update} rows={4} placeholder="Chapters, key terms, or anything the quiz should focus on…" className="input" />
            </Field>

            <div>
              <span className="label">Image <span className="ml-1.5 text-xs font-medium text-ink-400">(optional)</span></span>
              {previewUrl ? (
                <div className="flex items-center gap-4 rounded-2xl border border-ink-200 bg-ink-50 p-3">
                  <img src={previewUrl} alt="Selected upload preview" className="size-20 rounded-xl object-cover md:size-24" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{image.name}</p>
                    <p className="text-xs text-ink-500">{(image.size / 1024).toFixed(0)} KB</p>
                  </div>
                  <button type="button" onClick={() => setImage(null)} className="btn btn-danger-soft btn-sm">
                    <Trash2 size={15} /> Remove
                  </button>
                </div>
              ) : (
                <label
                  htmlFor="image"
                  onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => { e.preventDefault(); setDragging(false); pickImage(e.dataTransfer.files?.[0]) }}
                  className={`flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
                    dragging ? 'border-brand-500 bg-brand-50' : 'border-ink-200 bg-ink-50/60 hover:border-brand-400 hover:bg-brand-50/50'
                  } focus-within:border-brand-500`}
                >
                  <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-white text-brand-600 shadow-card">
                    {dragging ? <UploadCloud size={24} /> : <ImagePlus size={24} />}
                  </span>
                  <span className="text-sm font-semibold"><span className="text-brand-700">Click to upload</span> or drag a photo here</span>
                  <span className="mt-1 text-xs text-ink-500">PNG, JPG or WebP up to {MAX_IMAGE_MB} MB</span>
                  <input id="image" type="file" accept="image/*" className="sr-only" onChange={(e) => { pickImage(e.target.files?.[0]); e.target.value = '' }} />
                </label>
              )}
            </div>
          </Section>

          <Section step="3" title="Quiz parameters" description="Choose how hard it should be and what kind of questions to ask.">
            <fieldset>
              <legend className="label">Difficulty</legend>
              <div className="grid gap-3 md:grid-cols-3" role="radiogroup">
                {DIFFICULTIES.map(({ value, bars, text }) => {
                  const selected = quizData.difficulty === value
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setQuizData((q) => ({ ...q, difficulty: value }))}
                      className={`flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition-all md:flex-col md:items-start md:gap-3 ${
                        selected ? 'border-brand-500 bg-brand-50 shadow-glow' : 'border-ink-100 bg-white hover:border-ink-300'
                      }`}
                    >
                      <span className="flex items-end gap-1" aria-hidden="true">
                        {[1, 2, 3].map((n) => (
                          <span key={n} className={`w-2 rounded-full ${n <= bars ? (selected ? 'bg-brand-600' : 'bg-ink-700') : 'bg-ink-200'}`} style={{ height: 8 + n * 6 }} />
                        ))}
                      </span>
                      <span>
                        <span className="block font-bold">{value}</span>
                        <span className="block text-[13px] leading-snug text-ink-500">{text}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <fieldset>
              <legend className="label">Question types</legend>
              <div className="grid gap-3 xs:grid-cols-2 xl:grid-cols-4">
                {TYPES.map(({ value, icon: Icon, text }) => {
                  const selected = quizData.questionTypes.includes(value)
                  return (
                    <button
                      key={value}
                      type="button"
                      role="checkbox"
                      aria-checked={selected}
                      onClick={() => toggleType(value)}
                      className={`flex flex-col items-start gap-2 rounded-2xl border-2 p-4 text-left transition-all ${
                        selected ? 'border-brand-500 bg-brand-50' : 'border-ink-100 bg-white hover:border-ink-300'
                      }`}
                    >
                      <span className={`grid size-9 place-items-center rounded-xl ${selected ? 'bg-brand-600 text-white' : 'bg-ink-100 text-ink-600'}`}>
                        <Icon size={18} />
                      </span>
                      <span className="text-sm font-bold">{value}</span>
                      <span className="text-xs leading-snug text-ink-500">{text}</span>
                    </button>
                  )
                })}
              </div>
              {errors.questionTypes && <p className="field-error" role="alert">{errors.questionTypes}</p>}
            </fieldset>

            <Field label="Number of questions" htmlFor="numQuestions" hint={`Between 1 and ${MAX_QUESTIONS}.`}>
              <div className="flex w-full max-w-xs items-center gap-2">
                <button type="button" aria-label="Fewer questions" onClick={() => setQuizData((q) => ({ ...q, numQuestions: clampCount(q.numQuestions - 1) }))} className="btn btn-outline btn-icon shrink-0">
                  <Minus size={18} />
                </button>
                <input
                  id="numQuestions"
                  name="numQuestions"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_QUESTIONS}
                  value={quizData.numQuestions}
                  onChange={update}
                  onBlur={() => setQuizData((q) => ({ ...q, numQuestions: clampCount(q.numQuestions) }))}
                  className="input text-center font-bold"
                />
                <button type="button" aria-label="More questions" onClick={() => setQuizData((q) => ({ ...q, numQuestions: clampCount(Number(q.numQuestions) + 1) }))} className="btn btn-outline btn-icon shrink-0">
                  <Plus size={18} />
                </button>
              </div>
            </Field>
          </Section>
        </div>

        {/* Summary: sits under the form on phones, sticks beside it on desktop */}
        <aside className="lg:col-span-4">
          <div className="card card-pad lg:sticky lg:top-8">
            <h2 className="text-lg font-bold">Quiz summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              {[
                ['Title', quizData.title.trim() || '–'],
                ['Class', selectedClass?.name ?? 'Standalone'],
                ['Difficulty', quizData.difficulty],
                ['Questions', clampCount(quizData.numQuestions)],
                ['Types', quizData.questionTypes.join(', ') || '–'],
                ['Source', image ? 'Topic + image' : 'Topic'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-4">
                  <dt className="shrink-0 font-medium text-ink-500">{k}</dt>
                  <dd className="min-w-0 break-words text-right font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            <button type="submit" className="btn btn-primary btn-lg mt-6 w-full">
              <Sparkles size={18} /> Generate quiz
            </button>
            <p className="mt-3 text-center text-xs text-ink-500">You can edit every question afterwards.</p>
          </div>
        </aside>
      </form>
    </>
  )
}

export default QuizForm
