import { Quiz } from '../models/Quiz.js'
import { Classroom } from '../models/Classroom.js'
import { Attempt } from '../models/Attempt.js'
import { isObjectId, hasStudent, teachesClass } from '../services/access.js'
import { classroomForUser, quizForStudent, quizForTeacher } from '../services/serialize.js'

/** How many attempts a student has started on each of the given quizzes: { [quizId]: n }. */
export const attemptCounts = async (userId, quizIds) => {
  if (!quizIds.length) return {}
  const rows = await Attempt.aggregate([
    { $match: { user: userId, quiz: { $in: quizIds } } },
    { $group: { _id: '$quiz', count: { $sum: 1 } } },
  ])
  return Object.fromEntries(rows.map((r) => [String(r._id), r.count]))
}

/** The classrooms the signed-in person belongs to, with their quizzes, each shaped for their role. */
export const getUserClassrooms = async (req, res) => {
  const user = req.dbUser
  const filter = user.isTeacher ? { teachers: req.user.uid } : { _id: { $in: user.classrooms ?? [] } }
  const classrooms = await Classroom.find(filter).populate('quizzes')

  let attemptsByQuiz = {}
  if (!user.isTeacher) {
    attemptsByQuiz = await attemptCounts(user._id, classrooms.flatMap((c) => c.quizzes.map((q) => q._id)))
  }
  const shaped = classrooms.map((c) => classroomForUser(c, { isTeacher: user.isTeacher, userId: user._id, attemptsByQuiz }))
  return res.json(shaped)
}

/** Every quiz a teacher owns, or that lives in one of their classes. */
export const getMyQuizzes = async (req, res) => {
  const taught = await Classroom.find({ teachers: req.user.uid }).select('_id')
  const quizzes = await Quiz.find({ $or: [{ createdBy: req.dbUser._id }, { classroom: { $in: taught.map((c) => c._id) } }] }).sort({ createdOn: -1 })
  return res.json(quizzes.map((q) => quizForTeacher(q)))
}

/** The quizzes of one class, for someone who teaches it or is enrolled in it. */
export const getClassroomQuiz = async (req, res) => {
  if (!isObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid classroom ID' })
  const classroom = await Classroom.findById(req.params.id)
  if (!classroom) return res.status(404).json({ error: 'Classroom not found' })

  const user = req.dbUser
  const isTeacher = teachesClass(classroom, req.user.uid)
  if (!isTeacher && !hasStudent(classroom, user._id)) return res.status(403).json({ error: 'You are not in this class' })

  const quizzes = await Quiz.find({ classroom: classroom._id }).sort({ createdOn: -1 })
  if (isTeacher) return res.json(quizzes.map((q) => quizForTeacher(q)))

  const attemptsByQuiz = await attemptCounts(user._id, quizzes.map((q) => q._id))
  return res.json(
    quizzes.filter((q) => q.status !== 'draft').map((q) => quizForStudent(q, { userId: user._id, attemptsUsed: attemptsByQuiz[String(q._id)] ?? 0 })),
  )
}
