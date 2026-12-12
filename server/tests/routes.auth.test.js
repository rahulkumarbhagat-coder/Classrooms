import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../src/app.js'
import { setTokenVerifier } from '../middleware/auth.js'

/* Regression guard: every endpoint except the welcome page must refuse a request that has no valid
   login. The routes are discovered from the app itself, so a new endpoint added without auth fails this test. */

const PUBLIC = new Set(['GET /'])

/** Walks Express 4's router stack and returns [{ method, path }]. */
function listRoutes(app) {
  const routes = []
  const walk = (stack, prefix) => {
    for (const layer of stack) {
      if (layer.route) {
        for (const method of Object.keys(layer.route.methods)) routes.push({ method: method.toUpperCase(), path: prefix + layer.route.path })
      } else if (layer.name === 'router' && layer.handle?.stack) {
        const mount = layer.regexp.source.replace('^\\/', '/').replace('\\/?(?=\\/|$)', '').replace(/\\\//g, '/')
        walk(layer.handle.stack, prefix + mount)
      }
    }
  }
  walk(app._router.stack, '')
  return routes
}

let server
let base
const app = createApp()

before(async () => {
  // A verifier that rejects everything: nobody is "logged in" in this test.
  setTokenVerifier(async () => {
    throw new Error('invalid')
  })
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve)
  })
  base = `http://127.0.0.1:${server.address().port}`
})

after(() => new Promise((resolve) => server.close(resolve)))

const call = (method, path, headers = {}) =>
  fetch(base + path.replace(/:[A-Za-z]+/g, 'x'), {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    ...(method === 'GET' || method === 'DELETE' ? {} : { body: '{}' }),
  })

test('the route discovery actually finds the API (so this test can’t pass by checking nothing)', () => {
  const routes = listRoutes(app)
  assert.ok(routes.length >= 15, `only found ${routes.length} routes`)
  for (const expected of ['POST /quiz/start', 'POST /quiz/submit', 'POST /quiz/create', 'GET /class/user-classrooms', 'GET /auth/user']) {
    assert.ok(routes.some((r) => `${r.method} ${r.path}` === expected), `missing ${expected}`)
  }
})

test('every endpoint rejects a request with no token (401)', async () => {
  const unprotected = []
  for (const { method, path } of listRoutes(app)) {
    if (PUBLIC.has(`${method} ${path}`)) continue
    const res = await call(method, path)
    if (res.status !== 401) unprotected.push(`${method} ${path} -> ${res.status}`)
  }
  assert.deepEqual(unprotected, [], `endpoints reachable without logging in:\n${unprotected.join('\n')}`)
})

test('every endpoint rejects an invalid token (401)', async () => {
  const unprotected = []
  for (const { method, path } of listRoutes(app)) {
    if (PUBLIC.has(`${method} ${path}`)) continue
    const res = await call(method, path, { Authorization: 'Bearer not-a-real-token' })
    if (res.status !== 401) unprotected.push(`${method} ${path} -> ${res.status}`)
  }
  assert.deepEqual(unprotected, [])
})

test('endpoints that were open before are gone', async () => {
  const routes = listRoutes(app).map((r) => `${r.method} ${r.path}`)
  assert.ok(!routes.includes('GET /quiz/get-all-quiz'), 'get-all-quiz leaked every teacher’s quizzes')
  assert.ok(!routes.includes('GET /quiz/get-user-quiz'))
})

test('unknown paths and bad JSON answer with JSON errors, not a stack trace', async () => {
  const missing = await fetch(`${base}/nope`)
  assert.equal(missing.status, 404)
  assert.deepEqual(await missing.json(), { error: 'Not found' })

  // Malformed JSON is caught before auth in express.json(); the error handler must still answer cleanly.
  const bad = await fetch(`${base}/quiz/start`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' })
  assert.equal(bad.status, 400)
  assert.match((await bad.json()).error, /JSON/)
})
