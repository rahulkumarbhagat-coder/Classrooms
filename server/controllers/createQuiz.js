import { generateQuizJson } from '../config/aiConfig.js'
import { Quiz } from '../models/Quiz.js'
import { Classroom } from '../models/Classroom.js'
import { MAX_QUESTIONS } from '../services/quizValidation.js'
import { REQUESTED_TYPES } from '../services/questionTypes.js'
import { generateValidQuiz } from '../services/quizGenerator.js'
import { isObjectId, teachesClass } from '../services/access.js'
import { quizForTeacher } from '../services/serialize.js'

const DIFFICULTIES = ['Easy', 'Medium', 'Hard']
const text = (value, max) => String(value ?? '').trim().slice(0, max)

/** Reads and validates the form fields. Returns { params } or { error }. */
const parseRequest = (body, hasImage) => {
  const topic = text(body.topic, 400)
  if (!topic && !hasImage) return { error: 'Tell the AI what the quiz is about: add a topic, a photo, or both.' }

  const requested = (Array.isArray(body.type) ? body.type : String(body.type ?? '').split(',')).map((t) => t.trim())
  const types = [...new Set(requested.filter((t) => REQUESTED_TYPES.includes(t)))]
  if (types.length === 0) return { error: 'Choose at least one question type.' }

  const count = Number.parseInt(body.noOfQuestions, 10)
  if (!Number.isInteger(count) || count < 1 || count > MAX_QUESTIONS) return { error: `Choose between 1 and ${MAX_QUESTIONS} questions.` }

  const difficulty = DIFFICULTIES.includes(body.difficulty) ? body.difficulty : 'Medium'
  return {
    params: { topic: topic || 'The attached image', difficulty, types, count, description: text(body.description, 500) },
    title: text(body.title, 120),
  }
}

export const createQuiz = async (req, res) => {
  const parsed = parseRequest(req.body, Boolean(req.file))
  if (parsed.error) return res.status(400).json({ error: parsed.error })

  // A quiz can only be put in a class the teacher actually teaches.
  let classroom = null
  if (req.body.classroom) {
    if (!isObjectId(String(req.body.classroom))) return res.status(400).json({ error: 'Invalid classroom ID' })
    classroom = await Classroom.findById(req.body.classroom)
    if (!classroom) return res.status(404).json({ error: 'Classroom not found' })
    if (!teachesClass(classroom, req.user.uid)) return res.status(403).json({ error: 'You can only add quizzes to your own classes' })
  }

  const image = req.file ? { buffer: req.file.buffer, mimeType: req.file.mimetype } : null

  let generatedQuiz
  try {
    generatedQuiz = await generateValidQuiz(parsed.params, (params) => generateQuizJson(params, image))
  } catch (error) {
    console.error('Quiz generation failed:', error?.message ?? error)
    return res.status(502).json({ error: 'The AI could not generate a valid quiz. Please try again, or reword the topic.' })
  }

  const quiz = await Quiz.create({
    title: parsed.title,
    description: parsed.params.description,
    topic: parsed.params.topic,
    difficulty: parsed.params.difficulty,
    type: parsed.params.types,
    number: generatedQuiz.quiz_questions.length,
    createdBy: req.dbUser._id,
    classroom: classroom?._id ?? null,
    isInClassroom: Boolean(classroom),
    generatedQuiz,
  })
  if (classroom) await Classroom.updateOne({ _id: classroom._id }, { $addToSet: { quizzes: quiz._id } })

  return res.status(201).json(quizForTeacher(quiz))
}
