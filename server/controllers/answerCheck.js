import { gradeWrittenWithRetry } from '../config/aiConfig.js'

/**
 * Marks one written answer with the AI. Used when a teacher previews a quiz.
 * (Students never call this: their answers are marked on the server when they submit.)
 * Always answers, even when the AI fails, so the caller is never left waiting.
 */
const answerCheck = async (req, res) => {
  const { question, answer } = req.body?.userAnswer ?? {}
  if (typeof question !== 'string' || typeof answer !== 'string' || !question.trim()) {
    return res.status(400).json({ error: 'A question and an answer are required' })
  }

  try {
    const verdict = await gradeWrittenWithRetry({ question_text: question.slice(0, 2000) }, answer.slice(0, 5000))
    return res.json(verdict)
  } catch (error) {
    console.error('Answer check failed:', error?.message ?? error)
    return res.status(502).json({ error: 'The AI could not mark this answer right now.' })
  }
}

export default answerCheck
