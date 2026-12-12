/* Rules about when and how a quiz can be taken. Pure functions: no database, no clock of their own. */

/** Extra time allowed on top of a deadline to cover network latency and clock rounding. */
export const GRACE_MS = 30_000

export const questionsOf = (quiz) => quiz?.generatedQuiz?.quiz_questions ?? []

const time = (value) => (value ? new Date(value).getTime() : null)

/**
 * Minutes allowed for one attempt. `timeLimit` when the teacher set one,
 * otherwise one minute per question (minimum two). Mirrors the client.
 */
export const quizMinutes = (quiz) => {
  const explicit = Number(quiz?.timeLimit)
  if (Number.isFinite(explicit) && explicit > 0) return explicit
  return Math.max(2, questionsOf(quiz).length)
}

/** A published quiz whose closing time has passed is 'closed', whatever is stored. */
export const effectiveStatus = (quiz, now = Date.now()) => {
  const end = time(quiz?.endingAt)
  return quiz?.status === 'active' && end !== null && end < now ? 'closed' : quiz?.status
}

/** Can a student start a (new) attempt right now? */
export const checkAvailability = (quiz, attemptsUsed, now = Date.now()) => {
  const allowed = Math.max(1, Number(quiz?.attempts) || 1)
  const start = time(quiz?.startingAt)
  const end = time(quiz?.endingAt)

  if (quiz?.status !== 'active') return { ok: false, code: 'not_published', message: 'This quiz isn’t published yet.' }
  if (start !== null && start > now) return { ok: false, code: 'not_open', message: 'This quiz isn’t open yet.' }
  if (end !== null && end < now) return { ok: false, code: 'closed', message: 'This quiz has closed.' }
  if (attemptsUsed >= allowed) {
    return { ok: false, code: 'no_attempts', message: `You’ve used all ${allowed} ${allowed === 1 ? 'attempt' : 'attempts'} for this quiz.` }
  }
  return { ok: true }
}

/** When an attempt started at `startedAt` must be handed in: the time limit, but never past the closing time. */
export const attemptDeadline = (quiz, startedAt) => {
  const byLimit = startedAt + quizMinutes(quiz) * 60_000
  const end = time(quiz?.endingAt)
  return end !== null ? Math.min(byLimit, end) : byLimit
}
