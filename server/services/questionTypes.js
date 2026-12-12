/* Question types. The AI and older quizzes use a few different labels for the same thing,
   so everything goes through these helpers instead of comparing strings in place. */

export const TYPE_GROUPS = {
  mcq: ['MCQ', 'Multiple Choice'],
  tf: ['True/False'],
  written: ['Written', 'Essay', 'Short Answer'],
}

export const isMcq = (q) => TYPE_GROUPS.mcq.includes(q?.question_type)
export const isTrueFalse = (q) => TYPE_GROUPS.tf.includes(q?.question_type)
export const isWritten = (q) => TYPE_GROUPS.written.includes(q?.question_type)

/** The three groups a question can belong to: 'mcq' | 'tf' | 'written' | null. */
export const groupOf = (q) => (isMcq(q) ? 'mcq' : isTrueFalse(q) ? 'tf' : isWritten(q) ? 'written' : null)

/** Maps whatever label the AI used to one of our canonical question_type values (or null). */
export const canonicalType = (raw, hasOptions = false) => {
  const t = String(raw ?? '').toLowerCase()
  if (/true|false|t\/f/.test(t)) return 'True/False'
  if (/mcq|multiple|choice/.test(t)) return 'MCQ'
  if (/essay|long/.test(t)) return 'Essay'
  if (/short|written|open|descriptive/.test(t)) return 'Short Answer'
  return hasOptions ? 'MCQ' : null
}

/** The quiz-type labels teachers pick in the UI, mapped to the group each one allows. */
export const REQUESTED_TYPE_GROUP = {
  'Multiple Choice': 'mcq',
  'True/False': 'tf',
  'Short Answer': 'written',
  Essay: 'written',
}
export const REQUESTED_TYPES = Object.keys(REQUESTED_TYPE_GROUP)
