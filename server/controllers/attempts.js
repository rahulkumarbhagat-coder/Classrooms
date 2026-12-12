import { Quiz } from '../models/Quiz.js'
import { Classroom } from '../models/Classroom.js'
import { Attempt } from '../models/Attempt.js'
import { User } from '../models/User.js'
import { gradeWrittenWithRetry } from '../config/aiConfig.js'
import { gradeSubmission } from '../services/grading.js'
import { GRACE_MS, attemptDeadline, checkAvailability, questionsOf } from '../services/quizRules.js'
import { hasStudent, isObjectId } from '../services/access.js'
import { quizForStudent } from '../services/serialize.js'

/* Taking a quiz is two calls: /start opens an attempt (the server decides if the student may, and
   how long they get); /submit hands in answers (the server marks them). Neither trusts the browser. */

const forStudent = (quiz, userId, attemptsUsed) => quizForStudent(quiz, { userId, attemptsUsed })

const describe = (attempt, now = Date.now()) => ({
  _id: attempt._id,
  startedAt: attempt.startedAt,
  expiresAt: attempt.expiresAt,
  remainingMs: Math.max(0, new Date(attempt.expiresAt).getTime() - now),
})

export const startAttempt = async (req, res) => {
  const { quizId } = req.body ?? {}
  if (!isObjectId(String(quizId ?? ''))) return res.status(400).json({ error: 'A valid quiz id is required' })

  const quiz = await Quiz.findById(quizId)
  const classroom = quiz?.classroom ? await Classroom.findById(quiz.classroom).select('students') : null
  // Students can only take quizzes from classes they're enrolled in.
  if (!quiz || !hasStudent(classroom, req.dbUser._id)) return res.status(404).json({ error: 'Quiz not found' })

  const userId = req.dbUser._id
  const now = Date.now()

  // Refreshing the page mid-quiz resumes the same attempt instead of burning another one.
  const open = await Attempt.findOne({ quiz: quiz._id, user: userId, submittedAt: null, expiresAt: { $gt: new Date(now - GRACE_MS) } })
  const used = await Attempt.countDocuments({ quiz: quiz._id, user: userId })
  if (open) return res.json({ attempt: describe(open, now), quiz: forStudent(quiz, userId, used) })

  const availability = checkAvailability(quiz, used, now)
  if (!availability.ok) return res.status(403).json({ error: availability.message, code: availability.code })

  const attempt = await Attempt.create({ quiz: quiz._id, user: userId, startedAt: new Date(now), expiresAt: new Date(attemptDeadline(quiz, now)) })
  return res.status(201).json({ attempt: describe(attempt, now), quiz: forStudent(quiz, userId, used + 1) })
}

export const submitAttempt = async (req, res) => {
  const { attemptId, answers } = req.body ?? {}
  if (!isObjectId(String(attemptId ?? ''))) return res.status(400).json({ error: 'A valid attempt id is required' })

  const attempt = await Attempt.findOne({ _id: attemptId, user: req.dbUser._id })
  if (!attempt) return res.status(404).json({ error: 'Attempt not found' })
  if (attempt.submittedAt) return res.status(409).json({ error: 'This attempt has already been submitted.', code: 'already_submitted' })
  if (Date.now() > new Date(attempt.expiresAt).getTime() + GRACE_MS) {
    return res.status(403).json({ error: 'Time is up for this attempt, so it can’t be submitted.', code: 'time_up' })
  }

  const quiz = await Quiz.findById(attempt.quiz)
  if (!quiz) return res.status(404).json({ error: 'Quiz not found' })

  // Claim the attempt first so two submissions at once can't both be recorded.
  const claimed = await Attempt.findOneAndUpdate({ _id: attempt._id, submittedAt: null }, { submittedAt: new Date() }, { new: true })
  if (!claimed) return res.status(409).json({ error: 'This attempt has already been submitted.', code: 'already_submitted' })

  try {
    const result = await gradeSubmission(questionsOf(quiz), answers, gradeWrittenWithRetry)
    const attemptNumber = await Attempt.countDocuments({ quiz: quiz._id, user: req.dbUser._id, startedAt: { $lte: attempt.startedAt } })

    const updatedQuiz = await Quiz.findByIdAndUpdate(
      quiz._id,
      { $push: { results: { user: req.dbUser._id, result, completedAt: new Date(), attemptsUsed: attemptNumber } } },
      { new: true },
    )
    await User.updateOne({ _id: req.dbUser._id }, { $addToSet: { quizzes: quiz._id } })

    const used = await Attempt.countDocuments({ quiz: quiz._id, user: req.dbUser._id })
    return res.json({ success: true, result, updatedQuiz: forStudent(updatedQuiz, req.dbUser._id, used) })
  } catch (error) {
    // Nothing was saved, so give the attempt back and let the student try submitting again.
    await Attempt.updateOne({ _id: attempt._id }, { submittedAt: null })
    throw error
  }
}
