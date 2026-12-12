import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Check, CircleCheck, Clock, FileText, ListChecks, Pencil, RefreshCw, Save, Sparkles } from 'lucide-react'
import quizStore from '../../store/quizStore'
import { useAuth } from '../../utils/authUtils'
import { useClassroom } from '../../utils/classroomUtils'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { cleanAnswer, getQuestions, getQuizMinutes, isMcq, isTrueFalse, isWritten } from '../../utils/quiz'
import PageHeader from '../../components/ui/PageHeader'
import Stepper from '../../components/ui/Stepper'
import EmptyState from '../../components/ui/EmptyState'
import EditQuestionModal from '../../components/EditQuestionModal'
import { useToast } from '../../components/ui/toastContext'
import { useConfirm } from '../../components/ui/confirmContext'

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'

const SECTIONS = [
  { key: 'mcq', title: 'Multiple choice', test: isMcq, chip: 'chip-brand' },
  { key: 'tf', title: 'True / False', test: isTrueFalse, chip: 'chip-sky' },
  { key: 'written', title: 'Written answers', test: isWritten, chip: 'chip-violet' },
]

const ReviewQuiz = () => {
  useDocumentTitle('Review quiz')
  const { userData } = useAuth()
  const { upsertQuiz } = useClassroom()
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const quizData = quizStore((s) => s.quizData)
  const newQuiz = quizStore((s) => s.newQuiz)
  const [selected, setSelected] = useState(null)

  const questions = getQuestions(quizData)
  const grouped = useMemo(
    () => SECTIONS.map((s) => ({ ...s, items: questions.filter(s.test) })).filter((s) => s.items.length),
    [questions],
  )

  if (!quizData?.generatedQuiz) {
    return (
      <EmptyState icon={FileText} title="No quiz to review" description="Generate a quiz first, then come back here to review and edit its questions.">
        <Link to="/generate-quiz" className="btn btn-primary"><Sparkles size={18} /> Create a quiz</Link>
      </EmptyState>
    )
  }

  const details = quizData.generatedQuiz.quiz_details ?? {}

  const handleSave = async (updatedQuestion) => {
    const updatedQuestions = questions.map((q) => (q.question_number === updatedQuestion.question_number ? updatedQuestion : q))
    try {
      const token = await userData.user.getIdToken()
      const response = await fetch(`${BASE_URL}/quiz/update-quiz`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ quizId: quizData._id, updatedQuizData: { 'generatedQuiz.quiz_questions': updatedQuestions } }),
      })
      const result = await response.json()
      if (!response.ok || !result.updatedQuiz) throw new Error('save failed')
      newQuiz(result.updatedQuiz)
      upsertQuiz(result.updatedQuiz)
      setSelected(null)
      toast.success('Question updated')
    } catch {
      toast.error('Could not save your changes. Please try again.')
    }
  }

  const regenerate = async () => {
    const ok = await confirm({
      title: 'Regenerate this quiz?',
      message: 'We’ll take you back to the form with these settings filled in so you can tweak them and generate a fresh quiz. This draft stays in your dashboard.',
      confirmLabel: 'Back to the form',
    })
    if (!ok) return
    navigate('/generate-quiz', {
      state: {
        prefill: {
          title: quizData.title ?? '',
          description: quizData.description ?? '',
          topic: quizData.topic ?? '',
          difficulty: quizData.difficulty ?? 'Medium',
          questionTypes: quizData.type?.length ? quizData.type : ['Multiple Choice'],
          numQuestions: quizData.number ?? questions.length,
          class: quizData.classroom ?? '',
        },
      },
    })
  }

  const saveDraft = () => {
    toast.success('Saved as a draft. You can publish it from your dashboard.')
    navigate('/')
  }

  return (
    <>
      <PageHeader back eyebrow="Step 2 of 3" title={quizData.title || 'Untitled quiz'} subtitle="Read through the questions and edit anything you’d like to change." />
      <Stepper current={1} className="mb-6 max-w-md md:mb-8" />

      <div className="mb-6 flex flex-wrap gap-2">
        <span className="chip chip-brand"><ListChecks size={13} /> {questions.length} questions</span>
        {details.difficulty && <span className="chip chip-amber">{details.difficulty}</span>}
        <span className="chip"><Clock size={13} /> ~{getQuizMinutes(quizData)} min</span>
        {quizData.description && <span className="chip max-w-full truncate">{quizData.description}</span>}
      </div>

      <div className="space-y-8 pb-28 md:pb-4">
        {grouped.map((section) => (
          <section key={section.key} aria-label={section.title}>
            <h2 className="mb-3 flex items-center gap-2.5 text-lg font-bold">
              {section.title} <span className={`chip ${section.chip}`}>{section.items.length}</span>
            </h2>
            <ol className="space-y-3">
              {section.items.map((q) => (
                <li key={q.question_number} className="card p-4 md:p-5">
                  <div className="flex items-start gap-3.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-ink-100 text-sm font-extrabold text-ink-600">{q.question_number}</span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-semibold leading-snug md:text-[17px]">{q.question_text}</p>

                      {isMcq(q) && q.options?.length > 0 && (
                        <ul className="mt-3 grid gap-2 md:grid-cols-2">
                          {q.options.map((option, i) => {
                            const correct = cleanAnswer(option) === cleanAnswer(q.answer)
                            return (
                              <li key={i} className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${correct ? 'border-brand-300 bg-brand-50 font-semibold text-brand-900' : 'border-ink-100 text-ink-700'}`}>
                                {correct ? <CircleCheck size={17} className="mt-0.5 shrink-0 text-brand-600" /> : <span className="mt-0.5 size-[17px] shrink-0 rounded-full border-2 border-ink-200" />}
                                <span className="break-words">{option}</span>
                              </li>
                            )
                          })}
                        </ul>
                      )}

                      {isTrueFalse(q) && (
                        <p className="mt-3 inline-flex items-center gap-2 rounded-xl bg-brand-50 px-3.5 py-2 text-sm font-semibold text-brand-900">
                          <Check size={16} /> Answer: {cleanAnswer(q.answer) || '–'}
                        </p>
                      )}

                      {isWritten(q) && (q.sample_answer || q.answer) && (
                        <div className="mt-3 rounded-xl bg-ink-50 px-3.5 py-3 text-sm text-ink-700">
                          <p className="mb-1 text-xs font-bold uppercase tracking-wider text-ink-400">Sample answer</p>
                          <p className="break-words">{q.sample_answer || q.answer}</p>
                        </div>
                      )}
                    </div>
                    <button type="button" onClick={() => setSelected(q)} aria-label={`Edit question ${q.question_number}`} className="btn btn-ghost btn-icon btn-sm shrink-0">
                      <Pencil size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      {/* Actions: pinned to the bottom of the screen on phones */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-ink-100 bg-white/90 px-4 pt-3 backdrop-blur-xl md:static md:z-auto md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
        <div className="mx-auto flex max-w-3xl items-center gap-2.5 sm:justify-center md:mt-2">
          <button type="button" onClick={regenerate} aria-label="Regenerate questions" title="Regenerate" className="btn btn-outline max-sm:px-3.5"><RefreshCw size={17} /> <span className="hidden sm:inline">Regenerate</span></button>
          <button type="button" onClick={saveDraft} aria-label="Save as draft" title="Save as draft" className="btn btn-outline max-sm:px-3.5"><Save size={17} /> <span className="hidden sm:inline">Save as draft</span></button>
          <button type="button" onClick={() => navigate('/quiz-setting')} className="btn btn-primary max-sm:flex-1 sm:order-last">Continue <ArrowRight size={17} /></button>
        </div>
      </div>

      <EditQuestionModal isOpen={Boolean(selected)} question={selected} onClose={() => setSelected(null)} onSave={handleSave} />
    </>
  )
}

export default ReviewQuiz
