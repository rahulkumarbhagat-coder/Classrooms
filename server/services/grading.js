import { isMcq, isTrueFalse, isWritten } from './questionTypes.js'

/* Server-side grading. The student's browser never sees the answers and never reports a score:
   it sends what the student chose, and everything below decides whether it was right. */

export const MAX_ANSWER_LENGTH = 5000

/** Strips the check/cross emoji the AI sometimes appends ("True ✅") and tidies whitespace. */
export const stripMarks = (value) =>
  String(value ?? '')
    .replace(/(?:✅|❌|✔|✖)️?/g, '')
    .replace(/\s+/g, ' ')
    .trim()

export const normaliseText = (value) => stripMarks(value).toLowerCase()

/** 'True' | 'False' | '' */
export const normaliseTrueFalse = (value) => {
  const v = normaliseText(value)
  if (v.startsWith('true')) return 'True'
  if (v.startsWith('false')) return 'False'
  return ''
}

/**
 * The correct option of an MCQ, as the exact option text. The AI may give the answer as
 * the option text, as "c) text", or as just the letter, so resolve all of those.
 */
export const resolveMcqAnswer = (question) => {
  const options = question?.options ?? []
  const raw = stripMarks(question?.answer)

  const exact = options.find((o) => normaliseText(o) === normaliseText(raw))
  if (exact !== undefined) return exact

  // A bare letter, or a letter followed by punctuation ("c", "C)", "c) text"): never a word that merely starts with one.
  const letter = raw.match(/^([a-f])(?:\s*[).:-].*)?$/i)
  if (letter) {
    const byIndex = options[letter[1].toLowerCase().charCodeAt(0) - 97]
    if (byIndex !== undefined) return byIndex
  }
  return raw
}

export const isMcqCorrect = (question, given) => {
  const g = normaliseText(given)
  return g !== '' && g === normaliseText(resolveMcqAnswer(question))
}

export const isTrueFalseCorrect = (question, given) => {
  const g = normaliseTrueFalse(given)
  return g !== '' && g === normaliseTrueFalse(question?.answer)
}

/** What to show a student as "the correct answer" after they have submitted. */
export const correctAnswerFor = (question, aiAnswer) => {
  if (isMcq(question)) return resolveMcqAnswer(question)
  if (isTrueFalse(question)) return normaliseTrueFalse(question.answer)
  return stripMarks(aiAnswer) || stripMarks(question?.sample_answer) || stripMarks(question?.answer)
}

const clean = (value) => String(value ?? '').slice(0, MAX_ANSWER_LENGTH)

/**
 * Grades one submission.
 *   questions: the quiz's questions (with answers)
 *   answers:   { [question_number]: string } sent by the student
 *   gradeWritten(question, answer) -> Promise<{ isCorrect, correctAnswer? }>, rejects if the AI is unavailable
 *
 * A written answer the AI couldn't mark is flagged `pendingReview` instead of being silently scored as wrong.
 */
export async function gradeSubmission(questions, answers, gradeWritten) {
  const given = answers && typeof answers === 'object' ? answers : {}

  const quizResults = await Promise.all(
    questions.map(async (question) => {
      const userAnswer = clean(given[question.question_number])
      const entry = {
        questionNumber: question.question_number,
        question: question.question_text,
        type: question.question_type,
        userAnswer,
        isCorrect: false,
        correctAnswer: correctAnswerFor(question),
      }

      if (isMcq(question)) {
        entry.isCorrect = isMcqCorrect(question, userAnswer)
      } else if (isTrueFalse(question)) {
        entry.isCorrect = isTrueFalseCorrect(question, userAnswer)
      } else if (isWritten(question) && userAnswer.trim() !== '') {
        try {
          const verdict = await gradeWritten(question, userAnswer)
          entry.isCorrect = verdict.isCorrect === true
          if (verdict.correctAnswer) entry.correctAnswer = correctAnswerFor(question, verdict.correctAnswer)
        } catch {
          entry.pendingReview = true
        }
      }
      return entry
    }),
  )

  const correct = quizResults.filter((r) => r.isCorrect).length
  const pendingReview = quizResults.filter((r) => r.pendingReview).length
  return {
    quizResults,
    score: `${correct}/${questions.length}`,
    correct,
    inCorrect: questions.length - correct,
    ...(pendingReview ? { pendingReview } : {}),
  }
}
