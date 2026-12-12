import { motion } from 'framer-motion'
import { ChartColumn, Clock, Eye, ListChecks, Pencil, Settings2, Trash2, Users } from 'lucide-react'
import { formatDate } from '../../utils/format'
import { STATUS_META, getQuestionCount, getQuizMinutes } from '../../utils/quiz'
import { fadeUp } from '../ui/motion'

const DIFFICULTY = { Easy: 'chip-brand', Medium: 'chip-amber', Hard: 'chip-rose' }

/**
 * Teacher's view of a quiz. Every action is optional, pass only the ones that
 * make sense where the card is shown.
 */
export default function QuizCard({ quiz, classLabel, actions }) {
  const status = STATUS_META[quiz.status] ?? STATUS_META.draft
  const title = quiz.title || quiz.generatedQuiz?.quiz_details?.topic || quiz.topic || 'Untitled quiz'
  const attempts = quiz.results?.length ?? 0
  const published = quiz.status === 'active'

  return (
    <motion.article variants={fadeUp} className="card card-interactive flex h-full flex-col p-4 md:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className={`chip ${status.chip}`}>
          <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
          {status.label}
        </span>
        <span className="text-xs font-medium text-ink-400">{formatDate(quiz.createdOn)}</span>
      </div>

      <h3 className="line-clamp-2 text-base font-bold leading-snug md:text-[17px]">{title}</h3>
      {classLabel && <p className="mt-1 line-clamp-1 text-sm font-medium text-ink-500">{classLabel}</p>}

      <div className="mb-4 mt-3.5 flex flex-wrap gap-1.5">
        <span className="chip">
          <ListChecks size={13} /> {getQuestionCount(quiz)} questions
        </span>
        <span className="chip">
          <Clock size={13} /> ~{getQuizMinutes(quiz)} min
        </span>
        {quiz.difficulty && <span className={`chip ${DIFFICULTY[quiz.difficulty] ?? ''}`}>{quiz.difficulty}</span>}
        <span className="chip">
          <Users size={13} /> {attempts} {attempts === 1 ? 'attempt' : 'attempts'}
        </span>
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-ink-100 pt-4">
        {published && actions?.results ? (
          <button type="button" onClick={() => actions.results(quiz)} className="btn btn-soft btn-sm">
            <ChartColumn size={15} /> Results
          </button>
        ) : !published && actions?.settings ? (
          <button type="button" onClick={() => actions.settings(quiz)} className="btn btn-dark btn-sm">
            <Settings2 size={15} /> Publish
          </button>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-0.5">
          {actions?.review && (
            <button type="button" onClick={() => actions.review(quiz)} aria-label={`Edit questions for ${title}`} title="Edit questions" className="btn btn-ghost btn-icon btn-sm">
              <Pencil size={16} />
            </button>
          )}
          {actions?.preview && (
            <button type="button" onClick={() => actions.preview(quiz)} aria-label={`Preview ${title}`} title="Preview quiz" className="btn btn-ghost btn-icon btn-sm">
              <Eye size={16} />
            </button>
          )}
          {actions?.deleteQuiz && (
            <button type="button" onClick={() => actions.deleteQuiz(quiz)} aria-label={`Delete ${title}`} title="Delete quiz" className="btn btn-ghost btn-icon btn-sm hover:!bg-rose-50 hover:!text-rose-600">
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>
    </motion.article>
  )
}
