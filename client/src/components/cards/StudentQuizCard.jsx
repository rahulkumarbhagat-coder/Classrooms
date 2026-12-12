import { motion } from 'framer-motion'
import { CalendarClock, Clock, ListChecks, Play, RotateCcw, Trophy } from 'lucide-react'
import { formatDateTime } from '../../utils/format'
import { getQuestionCount, getQuizMinutes, resultPercent } from '../../utils/quiz'
import { getClassTheme } from '../../utils/classTheme'
import { fadeUp } from '../ui/motion'

const TONE_CHIP = { brand: 'chip-brand', amber: 'chip-amber', sky: 'chip-sky', rose: 'chip-rose', neutral: '' }

/**
 * Student's view of a quiz: status, due date, attempts used, and a Start button
 * that is only enabled while the quiz is actually open.
 */
export default function StudentQuizCard({ quiz, classroom, availability, bestResult, onStart, onReview }) {
  const theme = getClassTheme(classroom?._id)
  const { canStart, attemptsUsed, attemptsAllowed, label, tone, state } = availability

  return (
    <motion.article variants={fadeUp} className="card card-interactive flex h-full flex-col p-4 md:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className={`chip ${TONE_CHIP[tone]}`}>
          <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
          {label}
        </span>
        {classroom && (
          <span className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-ink-500">
            <span className={`size-2 shrink-0 rounded-full ${theme.dot}`} aria-hidden="true" />
            <span className="truncate">{classroom.name}</span>
          </span>
        )}
      </div>

      <h3 className="line-clamp-2 text-base font-bold leading-snug md:text-[17px]">{quiz.title || 'Untitled quiz'}</h3>
      {quiz.description && <p className="mt-1 line-clamp-2 text-sm text-ink-500">{quiz.description}</p>}

      <div className="mt-3.5 flex flex-wrap gap-1.5">
        <span className="chip">
          <ListChecks size={13} /> {getQuestionCount(quiz)} questions
        </span>
        <span className="chip">
          <Clock size={13} /> ~{getQuizMinutes(quiz)} min
        </span>
        <span className="chip">
          <RotateCcw size={13} /> {attemptsUsed}/{attemptsAllowed} attempts
        </span>
      </div>

      {(quiz.startingAt || quiz.endingAt) && (
        <p className="mt-3 flex items-start gap-1.5 text-xs font-medium text-ink-500">
          <CalendarClock size={14} className="mt-px shrink-0" />
          <span>
            {state === 'upcoming' ? `Opens ${formatDateTime(quiz.startingAt)}` : quiz.endingAt ? `Due ${formatDateTime(quiz.endingAt)}` : `Opened ${formatDateTime(quiz.startingAt)}`}
          </span>
        </p>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        {bestResult ? (
          <p className="flex items-center gap-1.5 text-sm font-bold text-brand-700">
            <Trophy size={16} /> Best {resultPercent(bestResult)}%
          </p>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          {bestResult && (
            <button type="button" onClick={onReview} className="btn btn-outline btn-sm">
              Review
            </button>
          )}
          <button type="button" onClick={onStart} disabled={!canStart} className="btn btn-primary btn-sm">
            <Play size={15} /> {attemptsUsed > 0 ? 'Retake' : 'Start'}
          </button>
        </div>
      </div>
    </motion.article>
  )
}
