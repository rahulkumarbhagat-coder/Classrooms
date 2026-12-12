import { normaliseGeneratedQuiz } from './quizValidation.js'

/** Errors where asking the AI again can't help (bad key, retired model, bad request). */
const isPermanent = (error) => {
  const status = Number(error?.status)
  return Number.isFinite(status) && status >= 400 && status < 500 && status !== 429
}

/**
 * Asks the AI for a quiz and returns only what passes validation.
 * Tries up to `attempts` times; if it never gets the full number of questions it
 * returns the best partial quiz rather than failing, as long as there's at least one question.
 *
 * `generate(params)` must resolve to the AI's parsed JSON. It is injectable so tests don't need an API key.
 */
export async function generateValidQuiz(params, generate, { attempts = 2 } = {}) {
  let best = null
  let lastError = null

  for (let i = 0; i < attempts; i += 1) {
    try {
      const quiz = normaliseGeneratedQuiz(await generate(params), params)
      const n = quiz.quiz_questions.length
      if (n >= params.count) return quiz
      if (n > 0 && (!best || n > best.quiz_questions.length)) best = quiz
    } catch (error) {
      lastError = error
      if (isPermanent(error)) throw error
    }
  }

  if (best) return best
  throw lastError ?? new Error('The AI did not return any usable questions.')
}
