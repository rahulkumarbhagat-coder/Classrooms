import { loadManagedQuiz } from '../services/access.js'
import { validateEditedQuestions } from '../services/quizValidation.js'
import { quizForTeacher } from '../services/serialize.js'
import { Quiz } from '../models/Quiz.js'

const STATUSES = ['draft', 'active', 'closed']
const date = (value) => (value === null || value === '' ? null : Number.isNaN(new Date(value).getTime()) ? undefined : new Date(value))

/**
 * Turns what the client sent into a safe update, or explains what's wrong.
 * Only the fields a teacher is meant to change are read; anything else (results, owner, ...) is ignored.
 * Returns { set, unset } or { error }.
 */
export const parseQuizUpdate = (data, current) => {
  if (!data || typeof data !== 'object') return { error: 'Nothing to update.' }
  const set = {}
  const unset = {}

  if ('title' in data) set.title = String(data.title ?? '').trim().slice(0, 120)
  if ('description' in data) set.description = String(data.description ?? '').trim().slice(0, 500)

  if ('status' in data) {
    if (!STATUSES.includes(data.status)) return { error: 'Status must be draft, active or closed.' }
    set.status = data.status
  }

  if ('attempts' in data) {
    const attempts = Number.parseInt(data.attempts, 10)
    if (!Number.isInteger(attempts) || attempts < 1 || attempts > 20) return { error: 'Attempts must be between 1 and 20.' }
    set.attempts = attempts
  }

  for (const key of ['startingAt', 'endingAt']) {
    if (!(key in data)) continue
    const value = date(data[key])
    if (value === undefined) return { error: `${key === 'startingAt' ? 'Start' : 'End'} time is not a valid date.` }
    if (value === null) unset[key] = ''
    else set[key] = value
  }

  if ('timeLimit' in data) {
    if (data.timeLimit === null || data.timeLimit === '') unset.timeLimit = ''
    else {
      const minutes = Number.parseInt(data.timeLimit, 10)
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 300) return { error: 'Time limit must be between 1 and 300 minutes.' }
      set.timeLimit = minutes
    }
  }

  if ('generatedQuiz.quiz_questions' in data) {
    const checked = validateEditedQuestions(data['generatedQuiz.quiz_questions'])
    if (!checked.ok) return { error: checked.message }
    set['generatedQuiz.quiz_questions'] = checked.questions
    set['generatedQuiz.quiz_details.number_of_questions'] = checked.questions.length
    set.number = checked.questions.length
  }

  if (Object.keys(set).length === 0 && Object.keys(unset).length === 0) return { error: 'There is nothing valid to update.' }

  // The window has to make sense, whichever of the two ends changed.
  const start = 'startingAt' in set ? set.startingAt : 'startingAt' in unset ? null : current?.startingAt
  const end = 'endingAt' in set ? set.endingAt : 'endingAt' in unset ? null : current?.endingAt
  if (start && end && new Date(end) <= new Date(start)) return { error: 'The end time must be after the start time.' }

  const status = set.status ?? current?.status
  const questions = set.number ?? current?.generatedQuiz?.quiz_questions?.length ?? 0
  if (status === 'active' && questions < 1) return { error: 'A quiz needs at least one question before it can be published.' }

  return { set, unset }
}

/** A teacher edits their own quiz: questions, title, and publishing settings. Students submit through /quiz/submit instead. */
const updateQuiz = async (req, res) => {
  const quiz = await loadManagedQuiz(req.body?.quizId, req, res)
  if (!quiz) return undefined

  const update = parseQuizUpdate(req.body.updatedQuizData, quiz)
  if (update.error) return res.status(400).json({ success: false, error: update.error })

  const operations = {}
  if (Object.keys(update.set).length) operations.$set = update.set
  if (Object.keys(update.unset).length) operations.$unset = update.unset

  const updatedQuiz = await Quiz.findByIdAndUpdate(quiz._id, operations, { new: true, runValidators: true })
  return res.json({ success: true, updatedQuiz: quizForTeacher(updatedQuiz) })
}

export default updateQuiz
