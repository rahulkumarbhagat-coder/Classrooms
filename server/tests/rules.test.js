import { test } from 'node:test'
import assert from 'node:assert/strict'
import { attemptDeadline, checkAvailability, effectiveStatus, quizMinutes } from '../services/quizRules.js'
import { classroomForUser, quizForStudent, quizForTeacher } from '../services/serialize.js'
import { createUniqueInviteCode, generateInviteCode, INVITE_ALPHABET, normaliseInviteCode } from '../services/inviteCode.js'
import { createRateLimiter } from '../middleware/rateLimit.js'

const NOW = Date.parse('2026-06-10T12:00:00Z')
const iso = (hours) => new Date(NOW + hours * 3600_000).toISOString()
const questions = (n) => Array.from({ length: n }, (_, i) => ({ question_number: i + 1, question_type: 'MCQ', question_text: `Q${i + 1}`, options: ['a', 'b'], answer: 'a', sample_answer: 'secret' }))
const quiz = (over = {}) => ({ _id: 'q1', status: 'active', attempts: 2, generatedQuiz: { quiz_questions: questions(5) }, results: [], ...over })

test('availability: draft, not yet open, closed, out of attempts, and open', () => {
  assert.equal(checkAvailability(quiz({ status: 'draft' }), 0, NOW).code, 'not_published')
  assert.equal(checkAvailability(quiz({ startingAt: iso(1) }), 0, NOW).code, 'not_open')
  assert.equal(checkAvailability(quiz({ endingAt: iso(-1) }), 0, NOW).code, 'closed')
  assert.equal(checkAvailability(quiz(), 2, NOW).code, 'no_attempts')
  assert.equal(checkAvailability(quiz(), 1, NOW).ok, true)
  assert.equal(checkAvailability(quiz({ startingAt: iso(-1), endingAt: iso(1) }), 0, NOW).ok, true)
  assert.equal(checkAvailability(quiz({ attempts: undefined }), 1, NOW).code, 'no_attempts') // defaults to one attempt
})

test('a published quiz past its closing time is reported as closed', () => {
  assert.equal(effectiveStatus(quiz({ endingAt: iso(-1) }), NOW), 'closed')
  assert.equal(effectiveStatus(quiz({ endingAt: iso(1) }), NOW), 'active')
  assert.equal(effectiveStatus(quiz({ status: 'draft', endingAt: iso(-1) }), NOW), 'draft')
})

test('time allowed: the teacher’s limit, else one minute per question (min 2); never past the closing time', () => {
  assert.equal(quizMinutes(quiz({ timeLimit: 45 })), 45)
  assert.equal(quizMinutes(quiz()), 5)
  assert.equal(quizMinutes(quiz({ generatedQuiz: { quiz_questions: questions(1) } })), 2)
  assert.equal(attemptDeadline(quiz({ timeLimit: 30 }), NOW), NOW + 30 * 60_000)
  assert.equal(attemptDeadline(quiz({ timeLimit: 30, endingAt: iso(0.25) }), NOW), NOW + 15 * 60_000)
})

test('students never receive answers, sample answers, drafts or other students’ results', () => {
  const full = quiz({
    results: [
      { user: 's1', result: { score: '3/5' } },
      { user: 's2', result: { score: '5/5' } },
    ],
  })
  const view = quizForStudent(full, { userId: 's1', attemptsUsed: 1 }, NOW)
  assert.equal(view.attemptsUsed, 1)
  assert.deepEqual(view.results.map((r) => r.user), ['s1'])
  for (const q of view.generatedQuiz.quiz_questions) {
    assert.equal('answer' in q, false)
    assert.equal('sample_answer' in q, false)
    assert.ok(q.question_text && q.options)
  }
  assert.ok(!JSON.stringify(view).includes('secret'))

  const room = { _id: 'c1', quizzes: [full, quiz({ _id: 'q2', status: 'draft' })] }
  const asStudent = classroomForUser(room, { isTeacher: false, userId: 's2', attemptsByQuiz: { q1: 1 } }, NOW)
  assert.equal(asStudent.quizzes.length, 1) // draft hidden
  assert.equal(asStudent.quizzes[0].attemptsUsed, 1)
  assert.deepEqual(asStudent.quizzes[0].results.map((r) => r.user), ['s2'])
})

test('teachers get the full quiz, answers and all results included', () => {
  const full = quiz({ results: [{ user: 's1' }, { user: 's2' }] })
  const view = quizForTeacher(full, NOW)
  assert.equal(view.results.length, 2)
  assert.equal(view.generatedQuiz.quiz_questions[0].answer, 'a')
  const room = classroomForUser({ _id: 'c1', quizzes: [full, quiz({ status: 'draft' }), 'objectid-only'] }, { isTeacher: true, userId: 't1' }, NOW)
  assert.equal(room.quizzes.length, 3)
})

test('invite codes: unambiguous alphabet, six characters, unique on collision, normalised on input', async () => {
  for (let i = 0; i < 200; i += 1) {
    const code = generateInviteCode()
    assert.equal(code.length, 6)
    assert.ok([...code].every((c) => INVITE_ALPHABET.includes(c)))
  }
  const taken = new Set()
  let attempts = 0
  const code = await createUniqueInviteCode(async (c) => {
    attempts += 1
    if (attempts < 3) {
      taken.add(c)
      return true
    }
    return false
  })
  assert.equal(attempts, 3)
  assert.ok(!taken.has(code))
  await assert.rejects(createUniqueInviteCode(async () => true, 3))
  assert.equal(normaliseInviteCode(' ab12cd '), 'AB12CD')
  assert.equal(normaliseInviteCode('x'), null)
  assert.equal(normaliseInviteCode('bad code!'), null)
  assert.equal(normaliseInviteCode(undefined), null)
})

test('rate limiter: allows up to max per window per user, then blocks, then recovers', () => {
  let t = 0
  const limit = createRateLimiter({ windowMs: 1000, max: 2, now: () => t })
  const run = (uid) => {
    const out = { status: 200, headers: {} }
    const res = {
      set: (k, v) => (out.headers[k] = v),
      status(code) {
        out.status = code
        return this
      },
      json: () => out,
    }
    let passed = false
    limit({ user: { uid } }, res, () => (passed = true))
    return { passed, ...out }
  }
  assert.equal(run('a').passed, true)
  assert.equal(run('a').passed, true)
  const blocked = run('a')
  assert.equal(blocked.passed, false)
  assert.equal(blocked.status, 429)
  assert.ok(Number(blocked.headers['Retry-After']) >= 1)
  assert.equal(run('b').passed, true) // other users are unaffected
  t = 1500
  assert.equal(run('a').passed, true) // window passed
})
