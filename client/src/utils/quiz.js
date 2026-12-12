/* Quiz helpers shared by the dashboards, review, play and result screens.
   The server stores the AI output as `quiz.generatedQuiz`:
     { quiz_details: {...}, quiz_questions: [{ question_number, question_type, question_text, options?, answer?, sample_answer? }] } */

export const isMcq = (q) => q?.question_type === 'MCQ' || q?.question_type === 'Multiple Choice'
export const isTrueFalse = (q) => q?.question_type === 'True/False'
export const isWritten = (q) =>
  q?.question_type === 'Written' || q?.question_type === 'Essay' || q?.question_type === 'Short Answer'

export const getQuestions = (quiz) => quiz?.generatedQuiz?.quiz_questions ?? []
export const getQuestionCount = (quiz) =>
  getQuestions(quiz).length || quiz?.generatedQuiz?.quiz_details?.number_of_questions || quiz?.number || 0

/**
 * Time allowed. The server does not persist a time limit yet, so we use
 * `quiz.timeLimit` when it ever does, and otherwise allow one minute per
 * question (minimum two) instead of the old hard-coded 2 minutes.
 */
export const getQuizMinutes = (quiz) => {
  const explicit = Number(quiz?.timeLimit)
  if (Number.isFinite(explicit) && explicit > 0) return explicit
  return Math.max(2, getQuestionCount(quiz))
}

/** Strips the trailing emoji / spacing the AI sometimes adds to answers ("True ✅"). */
export const cleanAnswer = (value) =>
  String(value ?? '')
    .replace(/(?:\u2705|\u274C|\u2714|\u2716)\uFE0F?/g, '')
    .trim()

/** Normalises a True/False answer to the literal 'True' | 'False' (or '' if unknown). */
export const normaliseTrueFalse = (value) => {
  const v = cleanAnswer(value).toLowerCase()
  if (v.startsWith('true')) return 'True'
  if (v.startsWith('false')) return 'False'
  return ''
}

const idOf = (ref) => String(ref?._id ?? ref ?? '')

/** All of one student's attempts at a quiz, newest first. */
export const getMyResults = (quiz, userId) => {
  if (!userId) return []
  return (quiz?.results ?? [])
    .filter((entry) => idOf(entry.user) === String(userId))
    .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0))
}

/** 0-100 score for one result entry. */
export const resultPercent = (entry) => {
  const r = entry?.result ?? entry
  const correct = Number(r?.correct ?? 0)
  const wrong = Number(r?.inCorrect ?? 0)
  const total = correct + wrong
  return total > 0 ? Math.round((correct / total) * 100) : 0
}

export const averagePercent = (entries) =>
  entries.length ? Math.round(entries.reduce((sum, e) => sum + resultPercent(e), 0) / entries.length) : 0

/**
 * Can this student start the quiz right now?
 * Uses the settings a teacher picks in "Quiz settings": status, start/end window, attempts.
 */
export const getAvailability = (quiz, userId, now = Date.now()) => {
  const attemptsAllowed = Number(quiz?.attempts) || 1
  // The server counts every attempt a student has started (even one they never handed in), so prefer that.
  const attemptsUsed = Math.max(getMyResults(quiz, userId).length, Number(quiz?.attemptsUsed) || 0)
  const base = { attemptsAllowed, attemptsUsed }

  if (quiz?.status !== 'active') {
    return { ...base, state: 'closed', label: 'Not published', canStart: false, tone: 'neutral' }
  }
  if (quiz.startingAt && new Date(quiz.startingAt).getTime() > now) {
    return { ...base, state: 'upcoming', label: 'Not open yet', canStart: false, tone: 'sky' }
  }
  if (quiz.endingAt && new Date(quiz.endingAt).getTime() < now) {
    return { ...base, state: 'closed', label: 'Closed', canStart: false, tone: 'rose' }
  }
  if (attemptsUsed >= attemptsAllowed) {
    return { ...base, state: 'completed', label: 'Completed', canStart: false, tone: 'brand' }
  }
  return { ...base, state: 'open', label: 'Open', canStart: true, tone: 'amber' }
}

export const STATUS_META = {
  active: { label: 'Published', chip: 'chip-brand' },
  draft: { label: 'Draft', chip: 'chip-amber' },
  closed: { label: 'Closed', chip: '' },
}
