import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Award, CircleCheck, CircleX, ClipboardList, Eye, History, Home, ListChecks, Medal, Sprout, Trophy } from 'lucide-react'
import quizStore from '../../store/quizStore'
import { useAuth } from '../../utils/authUtils'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { cleanAnswer, getQuestions, isMcq, isTrueFalse } from '../../utils/quiz'
import PageHeader from '../../components/ui/PageHeader'
import ProgressRing from '../../components/ui/ProgressRing'
import EmptyState from '../../components/ui/EmptyState'
import { fadeUp, stagger } from '../../components/ui/motion'

const TIERS = [
  { min: 80, icon: Trophy, title: 'Outstanding work!', text: 'You really know this material.', tone: 'bg-brand-100 text-brand-700' },
  { min: 50, icon: Medal, title: 'Nice effort!', text: 'You’re on the right track. Review what you missed.', tone: 'bg-amber-100 text-amber-700' },
  { min: 0, icon: Sprout, title: 'Keep practising', text: 'Every attempt helps. Check the answers below and try again.', tone: 'bg-sky-100 text-sky-700' },
]

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'wrong', label: 'Incorrect' },
  { id: 'right', label: 'Correct' },
]

const QuizResults = () => {
  useDocumentTitle('Your results')
  const { userData } = useAuth()
  const quizData = quizStore((s) => s.quizData)
  const result = quizStore((s) => s.quizResults)
  const [filter, setFilter] = useState('all')

  if (!result?.quizResults) {
    return (
      <EmptyState icon={ClipboardList} title="No result to show" description="Finish a quiz to see your score and a review of every answer here.">
        <Link to="/" className="btn btn-primary"><Home size={18} /> Back to dashboard</Link>
      </EmptyState>
    )
  }

  const correct = result.correct ?? result.quizResults.filter((r) => r.isCorrect).length
  const total = result.quizResults.length
  const pct = total ? Math.round((correct / total) * 100) : 0
  const tier = TIERS.find((t) => pct >= t.min)
  const TierIcon = tier.icon
  const questions = getQuestions(quizData)

  const correctAnswerFor = (text) => {
    const q = questions.find((item) => item.question_text === text)
    if (!q) return ''
    if (isMcq(q)) return q.answer
    if (isTrueFalse(q)) return cleanAnswer(q.answer)
    return q.answer || q.sample_answer || ''
  }

  const shown = result.quizResults.filter((r) => (filter === 'all' ? true : filter === 'right' ? r.isCorrect : !r.isCorrect))

  return (
    <>
      <PageHeader back="/" eyebrow={userData.isTeacher ? 'Preview result' : 'Quiz result'} title={quizData?.title || 'Your results'} />

      {result.pendingReview > 0 && (
        <p role="status" className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          {result.pendingReview} written {result.pendingReview === 1 ? 'answer' : 'answers'} couldn’t be marked automatically just now, so {result.pendingReview === 1 ? 'it is' : 'they are'} counted as incorrect for the moment. Your teacher can review {result.pendingReview === 1 ? 'it' : 'them'}.
        </p>
      )}

      <motion.section variants={fadeUp} initial="hidden" animate="show" className="card relative overflow-hidden p-5 md:p-8">
        <span className="absolute -right-20 -top-24 size-72 rounded-full bg-brand-100/70 blur-3xl" aria-hidden="true" />
        <div className="relative grid items-center gap-6 md:grid-cols-[auto_1fr] md:gap-10">
          <ProgressRing value={pct} label={result.score} className="mx-auto" />
          <div className="text-center md:text-left">
            <span className={`mx-auto mb-3 grid size-12 place-items-center rounded-2xl md:mx-0 ${tier.tone}`}><TierIcon size={24} /></span>
            <h2 className="text-h1">{tier.title}</h2>
            <p className="mt-1.5 text-ink-500">{tier.text}</p>

            <div className="mt-5 flex flex-wrap justify-center gap-2.5 md:justify-start">
              <span className="chip chip-amber !px-3.5 !py-1.5 !text-sm"><ListChecks size={15} /> {total} questions</span>
              <span className="chip chip-brand !px-3.5 !py-1.5 !text-sm"><CircleCheck size={15} /> {correct} correct</span>
              <span className="chip chip-rose !px-3.5 !py-1.5 !text-sm"><CircleX size={15} /> {total - correct} incorrect</span>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center md:justify-start">
              <Link to="/" className="btn btn-primary"><Home size={17} /> Back to dashboard</Link>
              {userData.isTeacher ? (
                <span className="chip chip-amber self-center"><Eye size={13} /> Preview: not saved</span>
              ) : (
                <Link to="/display-my-quiz" className="btn btn-outline"><History size={17} /> Quiz history</Link>
              )}
            </div>
          </div>
        </div>
      </motion.section>

      <section className="mt-8" aria-labelledby="review-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="review-heading" className="text-h2 flex items-center gap-2.5"><Award size={22} className="text-brand-600" /> Answer review</h2>
          <div role="group" aria-label="Filter answers" className="inline-flex rounded-xl bg-ink-100 p-1">
            {FILTERS.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={`min-h-9 rounded-lg px-3.5 text-sm font-semibold transition-colors ${filter === id ? 'bg-white text-ink-900 shadow-card' : 'text-ink-500 hover:text-ink-800'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {shown.length === 0 ? (
          <EmptyState icon={filter === 'wrong' ? Trophy : ClipboardList} title={filter === 'wrong' ? 'Nothing incorrect!' : 'Nothing to show'} description={filter === 'wrong' ? 'You got every question right.' : undefined} />
        ) : (
          <motion.ol key={filter} variants={stagger} initial="hidden" animate="show" className="space-y-3">
            {shown.map((res, i) => {
              const answer = res.correctAnswer || correctAnswerFor(res.question)
              return (
                <motion.li key={`${res.question}-${i}`} variants={fadeUp} className={`card border-l-4 p-4 md:p-5 ${res.isCorrect ? 'border-l-brand-500' : 'border-l-rose-500'}`}>
                  <div className="flex items-start gap-3.5">
                    <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full ${res.isCorrect ? 'bg-brand-100 text-brand-700' : 'bg-rose-100 text-rose-600'}`}>
                      {res.isCorrect ? <CircleCheck size={18} /> : <CircleX size={18} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-semibold leading-snug">{res.question}</p>
                      <dl className="mt-3 space-y-2 text-sm">
                        <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
                          <dt className="w-28 shrink-0 font-semibold text-ink-500">Your answer</dt>
                          <dd className="min-w-0 break-words font-medium">{String(res.userAnswer || '').trim() || <span className="text-ink-400">Not answered</span>}</dd>
                        </div>
                        {!res.isCorrect && answer && (
                          <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
                            <dt className="w-28 shrink-0 font-semibold text-ink-500">Correct answer</dt>
                            <dd className="min-w-0 break-words font-semibold text-brand-700">{answer}</dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  </div>
                </motion.li>
              )
            })}
          </motion.ol>
        )}
      </section>
    </>
  )
}

export default QuizResults
