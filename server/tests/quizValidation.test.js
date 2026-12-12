import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normaliseGeneratedQuiz, validateEditedQuestions } from '../services/quizValidation.js'
import { generateValidQuiz } from '../services/quizGenerator.js'

const params = { count: 3, types: ['Multiple Choice', 'True/False'], difficulty: 'Easy', topic: 'Anime' }

const good = [
  { question_type: 'MCQ', question_text: 'Q1?', options: ['a) one', 'b) two', 'c) three', 'd) four'], answer: 'c) three' },
  { question_type: 'True/False', question_text: 'Q2?', answer: 'True ✅' },
  { question_type: 'Multiple Choice', question_text: 'Q3?', options: ['a) x', 'b) y'], answer: 'b' },
]

test('keeps valid questions, cleans answers and renumbers', () => {
  const quiz = normaliseGeneratedQuiz({ quiz_questions: good }, params)
  assert.equal(quiz.quiz_questions.length, 3)
  assert.deepEqual(quiz.quiz_questions.map((q) => q.question_number), [1, 2, 3])
  assert.equal(quiz.quiz_questions[1].answer, 'True')
  assert.equal(quiz.quiz_questions[2].answer, 'b) y') // letter resolved to the real option
  assert.equal(quiz.quiz_details.number_of_questions, 3)
  assert.equal(quiz.quiz_details.type, 'Mixture')
})

test('drops questions that cannot be answered or understood', () => {
  const quiz = normaliseGeneratedQuiz(
    {
      quiz_questions: [
        { question_type: 'MCQ', question_text: 'Answer not among options', options: ['a) x', 'b) y'], answer: 'z) nope' },
        { question_type: 'MCQ', question_text: 'One option only', options: ['a) x'], answer: 'a) x' },
        { question_type: 'True/False', question_text: 'No answer' },
        { question_type: 'Dance', question_text: 'Unknown type' },
        { question_type: 'MCQ', question_text: '   ', options: ['a', 'b'], answer: 'a' },
        null,
        good[0],
      ],
    },
    params,
  )
  assert.equal(quiz.quiz_questions.length, 1)
  assert.equal(quiz.quiz_questions[0].question_text, 'Q1?')
})

test('drops duplicates and types the teacher did not ask for, and trims extras', () => {
  const extra = [...good, good[0], { question_type: 'Essay', question_text: 'Essay?', sample_answer: 'x' }, { question_type: 'True/False', question_text: 'Q9?', answer: 'False' }]
  const quiz = normaliseGeneratedQuiz(extra, { ...params, count: 3 })
  assert.equal(quiz.quiz_questions.length, 3)
  assert.ok(quiz.quiz_questions.every((q) => q.question_type !== 'Essay'))
  const only = normaliseGeneratedQuiz(extra, { ...params, count: 10, types: ['True/False'] })
  assert.ok(only.quiz_questions.every((q) => q.question_type === 'True/False'))
})

test('written questions keep their sample answer', () => {
  const quiz = normaliseGeneratedQuiz([{ question_type: 'Short Answer', question_text: 'Why?', sample_answer: 'Because.' }], { ...params, types: ['Short Answer'] })
  assert.equal(quiz.quiz_questions[0].sample_answer, 'Because.')
  assert.equal(quiz.quiz_details.type, 'Short Answer')
})

test('garbage input produces an empty quiz instead of throwing', () => {
  for (const raw of [null, undefined, 'text', 42, {}, { quiz_questions: 'nope' }]) {
    assert.equal(normaliseGeneratedQuiz(raw, params).quiz_questions.length, 0)
  }
})

test('edited questions: accepted when all valid, rejected as a whole when one is not', () => {
  const ok = validateEditedQuestions(good)
  assert.equal(ok.ok, true)
  assert.equal(ok.questions.length, 3)

  const bad = validateEditedQuestions([good[0], { question_type: 'MCQ', question_text: 'Q', options: ['a', 'b'], answer: 'zzz' }])
  assert.equal(bad.ok, false)
  assert.match(bad.message, /Question 2/)

  assert.equal(validateEditedQuestions([]).ok, false)
  assert.equal(validateEditedQuestions('x').ok, false)
  assert.equal(validateEditedQuestions(Array.from({ length: 51 }, () => good[1])).ok, false)
})

test('generator: returns the first complete result without retrying', async () => {
  let calls = 0
  const quiz = await generateValidQuiz(params, async () => {
    calls += 1
    return good
  })
  assert.equal(calls, 1)
  assert.equal(quiz.quiz_questions.length, 3)
})

test('generator: retries once when the first answer is unusable', async () => {
  let calls = 0
  const quiz = await generateValidQuiz(params, async () => {
    calls += 1
    return calls === 1 ? { nope: true } : good
  })
  assert.equal(calls, 2)
  assert.equal(quiz.quiz_questions.length, 3)
})

test('generator: settles for the best partial quiz rather than failing', async () => {
  let calls = 0
  const quiz = await generateValidQuiz(params, async () => {
    calls += 1
    return good.slice(0, calls) // 1 question, then 2
  })
  assert.equal(quiz.quiz_questions.length, 2)
})

test('generator: never retries a permanent error such as a retired model or bad key', async () => {
  let calls = 0
  await assert.rejects(
    generateValidQuiz(params, async () => {
      calls += 1
      throw Object.assign(new Error('model not found'), { status: 404 })
    }),
    /model not found/,
  )
  assert.equal(calls, 1)
})

test('generator: retries a transient error, then reports the last one', async () => {
  let calls = 0
  await assert.rejects(
    generateValidQuiz(params, async () => {
      calls += 1
      throw Object.assign(new Error('overloaded'), { status: 503 })
    }),
    /overloaded/,
  )
  assert.equal(calls, 2)
})
