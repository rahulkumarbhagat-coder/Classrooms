import { REQUESTED_TYPE_GROUP, canonicalType, groupOf } from './questionTypes.js'
import { normaliseText, normaliseTrueFalse, resolveMcqAnswer, stripMarks } from './grading.js'

/* AI output is untrusted input. These functions turn whatever the model returned into
   questions the rest of the app can rely on, and drop anything it can't vouch for. */

export const MAX_QUESTIONS = 30

const text = (value, max) => String(value ?? '').trim().slice(0, max)

/** One raw AI question -> a clean one, or null if it can't be used. */
export const normaliseQuestion = (raw) => {
  if (!raw || typeof raw !== 'object') return null

  const options = Array.isArray(raw.options) ? raw.options.map((o) => text(o, 500)).filter(Boolean) : []
  const type = canonicalType(raw.question_type, options.length > 0)
  const question_text = text(raw.question_text, 2000)
  if (!type || !question_text) return null

  const base = { question_type: type, question_text }

  if (type === 'MCQ') {
    if (options.length < 2) return null
    const answer = resolveMcqAnswer({ options, answer: raw.answer })
    // The answer must be one of the options, otherwise nobody could ever get it right.
    const match = options.find((o) => normaliseText(o) === normaliseText(answer))
    if (!match) return null
    return { ...base, options: options.slice(0, 6), answer: match }
  }

  if (type === 'True/False') {
    const answer = normaliseTrueFalse(raw.answer)
    return answer ? { ...base, answer } : null
  }

  return { ...base, sample_answer: text(stripMarks(raw.sample_answer ?? raw.answer), 3000) }
}

/**
 * Raw AI JSON -> the quiz document we store.
 * params: { count, types (labels like 'Multiple Choice'), difficulty, topic }
 * Drops unusable and duplicate questions, drops types the teacher didn't ask for,
 * trims extras, and renumbers 1..n.
 */
export const normaliseGeneratedQuiz = (raw, { count, types = [], difficulty, topic }) => {
  const list = Array.isArray(raw) ? raw : Array.isArray(raw?.quiz_questions) ? raw.quiz_questions : []
  const allowed = new Set(types.map((t) => REQUESTED_TYPE_GROUP[t]).filter(Boolean))

  const seen = new Set()
  const questions = []
  for (const item of list) {
    const q = normaliseQuestion(item)
    if (!q) continue
    if (allowed.size && !allowed.has(groupOf(q))) continue
    const key = normaliseText(q.question_text)
    if (seen.has(key)) continue
    seen.add(key)
    questions.push(q)
  }

  const quiz_questions = questions.slice(0, count).map((q, i) => ({ question_number: i + 1, ...q }))
  return {
    quiz_details: {
      difficulty,
      type: types.length === 1 ? types[0] : 'Mixture',
      number_of_questions: quiz_questions.length,
      topic,
    },
    quiz_questions,
  }
}

/**
 * Validates a teacher's edited question list. Unlike generation, nothing is silently dropped:
 * if any question is unusable the whole edit is rejected.
 * Returns { ok: true, questions } or { ok: false, message }.
 */
export const validateEditedQuestions = (list) => {
  if (!Array.isArray(list) || list.length === 0) return { ok: false, message: 'A quiz needs at least one question.' }
  if (list.length > 50) return { ok: false, message: 'A quiz can have at most 50 questions.' }

  const questions = []
  for (const [i, item] of list.entries()) {
    const q = normaliseQuestion(item)
    if (!q) return { ok: false, message: `Question ${i + 1} is incomplete or its correct answer isn’t one of its options.` }
    questions.push({ question_number: i + 1, ...q })
  }
  return { ok: true, questions }
}
