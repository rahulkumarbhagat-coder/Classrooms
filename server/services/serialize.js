import { effectiveStatus } from './quizRules.js'

/* What each kind of user is allowed to see of a quiz. Every quiz leaves the server through
   one of these two functions, so a student can never be sent an answer key or someone else's score. */

const plain = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject() : doc)
const idOf = (ref) => String(ref?._id ?? ref ?? '')
// A populated quiz always has generatedQuiz (it's required); an un-populated reference is just an id.
const isQuizDoc = (q) => Boolean(q) && typeof q === 'object' && q.generatedQuiz !== undefined

/** Teachers get the whole quiz. */
export const quizForTeacher = (quiz, now = Date.now()) => {
  const q = plain(quiz)
  return { ...q, status: effectiveStatus(q, now) }
}

/** Students get the questions without answers, and only their own results. */
export const quizForStudent = (quiz, { userId, attemptsUsed = 0 }, now = Date.now()) => {
  const q = plain(quiz)
  const generated = q.generatedQuiz ?? {}
  return {
    ...q,
    status: effectiveStatus(q, now),
    attemptsUsed,
    generatedQuiz: {
      ...generated,
      quiz_questions: (generated.quiz_questions ?? []).map(({ answer, sample_answer, ...rest }) => rest), // eslint-disable-line no-unused-vars
    },
    results: (q.results ?? []).filter((entry) => idOf(entry.user) === String(userId)),
  }
}

/** A classroom with its populated quizzes serialised for the person asking. */
export const classroomForUser = (classroom, { isTeacher, userId, attemptsByQuiz = {} }, now = Date.now()) => {
  const c = plain(classroom)
  const quizzes = c.quizzes ?? []
  if (isTeacher) return { ...c, quizzes: quizzes.map((q) => (isQuizDoc(q) ? quizForTeacher(q, now) : q)) }

  return {
    ...c,
    quizzes: quizzes
      .filter((q) => isQuizDoc(q) && q.status !== 'draft')
      .map((q) => quizForStudent(q, { userId, attemptsUsed: attemptsByQuiz[idOf(q._id)] ?? 0 }, now)),
  }
}
