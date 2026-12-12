import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gradeSubmission, isMcqCorrect, normaliseTrueFalse, resolveMcqAnswer } from '../services/grading.js'

const mcq = { question_number: 1, question_type: 'MCQ', question_text: 'Studio?', options: ['a) Toei', 'b) Sunrise', 'c) Studio Ghibli ', 'd) Madhouse'], answer: 'c) Studio Ghibli' }
const tf = { question_number: 2, question_type: 'True/False', question_text: 'Anime is Japanese.', answer: 'True ✅' }
const written = { question_number: 3, question_type: 'Short Answer', question_text: 'Explain.', sample_answer: 'Because.' }

test('MCQ matches the option text regardless of trailing spaces, case and emoji', () => {
  assert.equal(isMcqCorrect(mcq, 'c) Studio Ghibli '), true)
  assert.equal(isMcqCorrect(mcq, 'C) STUDIO GHIBLI'), true)
  assert.equal(isMcqCorrect(mcq, 'a) Toei'), false)
  assert.equal(isMcqCorrect(mcq, ''), false)
})

test('MCQ answer given only as a letter resolves to the option', () => {
  const q = { ...mcq, answer: 'c' }
  assert.equal(resolveMcqAnswer(q), 'c) Studio Ghibli ')
  assert.equal(resolveMcqAnswer({ ...mcq, answer: 'C)' }), 'c) Studio Ghibli ')
  assert.equal(isMcqCorrect(q, 'c) Studio Ghibli '), true)
})

test('a plain-text answer that merely starts with a letter is not mistaken for an option letter', () => {
  const q = { question_type: 'MCQ', question_text: 'Pet?', options: ['a) dog', 'b) cat'], answer: 'a cat' }
  assert.equal(resolveMcqAnswer(q), 'a cat') // not option A
  assert.equal(isMcqCorrect(q, 'a) dog'), false)
  assert.equal(resolveMcqAnswer({ ...q, answer: 'b) something else' }), 'b) cat') // explicit "b)" still resolves
})

test('True/False accepts the emoji-decorated answer key and any casing from the student', () => {
  assert.equal(normaliseTrueFalse('True ✅'), 'True')
  assert.equal(normaliseTrueFalse('false'), 'False')
  assert.equal(normaliseTrueFalse('maybe'), '')
})

test('gradeSubmission scores objective questions and uses the AI only for written answers', async () => {
  const calls = []
  const result = await gradeSubmission([mcq, tf, written], { 1: 'c) Studio Ghibli ', 2: 'False', 3: 'Because it works' }, async (q, a) => {
    calls.push([q.question_number, a])
    return { isCorrect: true, correctAnswer: 'A model answer' }
  })
  assert.deepEqual(calls, [[3, 'Because it works']])
  assert.equal(result.correct, 2)
  assert.equal(result.inCorrect, 1)
  assert.equal(result.score, '2/3')
  assert.equal(result.quizResults[1].isCorrect, false)
  assert.equal(result.quizResults[1].correctAnswer, 'True')
  assert.equal(result.quizResults[2].correctAnswer, 'A model answer')
  assert.equal(result.pendingReview, undefined)
})

test('unanswered questions score zero and never call the AI', async () => {
  let called = false
  const result = await gradeSubmission([mcq, tf, written], {}, async () => {
    called = true
    return { isCorrect: true }
  })
  assert.equal(called, false)
  assert.equal(result.correct, 0)
  assert.equal(result.score, '0/3')
})

test('a written answer the AI could not mark is flagged for review, not silently wrong', async () => {
  const result = await gradeSubmission([written], { 3: 'My answer' }, async () => {
    throw new Error('AI down')
  })
  assert.equal(result.quizResults[0].pendingReview, true)
  assert.equal(result.quizResults[0].isCorrect, false)
  assert.equal(result.pendingReview, 1)
})

test('answers that are not an object, or are absurdly long, are handled', async () => {
  const result = await gradeSubmission([mcq], 'nonsense', async () => ({}))
  assert.equal(result.correct, 0)
  const long = await gradeSubmission([written], { 3: 'x'.repeat(100000) }, async (q, a) => ({ isCorrect: a.length === 5000 }))
  assert.equal(long.correct, 1)
})
