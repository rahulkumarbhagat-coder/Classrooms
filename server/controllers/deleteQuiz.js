import { Quiz } from '../models/Quiz.js'
import { Classroom } from '../models/Classroom.js'
import { Attempt } from '../models/Attempt.js'
import { User } from '../models/User.js'
import { loadManagedQuiz } from '../services/access.js'

/** Deletes one of the teacher's own quizzes, along with everything that pointed at it. */
const deleteQuiz = async (req, res) => {
  const quiz = await loadManagedQuiz(req.body?.id, req, res)
  if (!quiz) return undefined

  await Quiz.deleteOne({ _id: quiz._id })
  await Promise.all([
    Classroom.updateMany({ quizzes: quiz._id }, { $pull: { quizzes: quiz._id } }),
    User.updateMany({ quizzes: quiz._id }, { $pull: { quizzes: quiz._id } }),
    Attempt.deleteMany({ quiz: quiz._id }),
  ])
  return res.json({ success: true, message: 'Quiz Deleted Successfully' })
}

export default deleteQuiz
