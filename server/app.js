import express from 'express'
import { adminPage } from './admin.js'
import { gradeQuiz, knownAnswers, publicQuestions } from './quiz.js'

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const NAME_MAX = 24
const ADMIN = `xmas:${process.env.ADMIN_PASSWORD || 'mullersjosephs'}`
const ADMIN_HEADER = `Basic ${Buffer.from(ADMIN).toString('base64')}`

export function createApp(store) {
  store.regrade(gradeQuiz)
  const app = express()
  app.disable('x-powered-by')

  // The site is on another address, so browsers need permission to call this one. The API is open to
  // anyone and uses no cookies, so every site can be allowed.
  app.use('/api', (req, res, next) => {
    res.set({ 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' })
    if (req.method !== 'OPTIONS') return next()
    res.set({ 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400' }).sendStatus(204)
  })

  app.get('/', (req, res) => res.redirect('/admin'))
  app.get('/api/health', (req, res) => res.json({ ok: true }))
  app.get('/api/quiz', (req, res) => res.json({ questions: publicQuestions, closed: store.isClosed() }))
  // Until the quiz closes, players see the order but not the scores.
  app.get('/api/leaderboard', (req, res) => {
    const closed = store.isClosed()
    const { players, rows } = store.leaderboard()
    res.json({ closed, players, rows: closed ? rows : rows.map(({ id, name, rank }) => ({ id, name, rank })) })
  })

  // Everything under /admin needs the password. The browser asks for it and remembers it.
  app.use('/admin', (req, res, next) => {
    if (req.get('authorization') === ADMIN_HEADER) return next()
    res.set({ 'WWW-Authenticate': 'Basic realm="Quiz admin"', 'Cache-Control': 'no-store' })
    res.status(401).send('Wrong username or password.')
  })
  app.get('/admin', (req, res) => {
    res.set('Cache-Control', 'no-store').send(adminPage(store.all(), store.isClosed(), Number(req.query.player)))
  })
  for (const [path, closed] of [['/admin/close', true], ['/admin/reopen', false]]) {
    app.post(path, (req, res) => {
      store.setClosed(closed)
      res.redirect(303, '/admin')
    })
  }

  // Points set by hand, as one field per question. Any that match the automatic mark are not kept.
  app.post('/admin/scores/:id', express.urlencoded({ extended: false }), (req, res) => {
    if (!store.isClosed()) return res.status(409).send('Close the quiz before changing scores.')
    const row = store.all().find((r) => r.id === Number(req.params.id))
    if (!row) return res.status(404).send('That player was not found.')
    const overrides = {}
    for (const { id, autoPoints, maxPoints } of gradeQuiz(row.answers).review) {
      const text = req.body?.[`points-${id}`]
      if (text === undefined) {
        if (Object.hasOwn(row.overrides, id)) overrides[id] = row.overrides[id]
        continue
      }
      const points = Number(text)
      if (!/^\d+$/.test(text) || points > maxPoints) {
        return res.status(400).send(`Points for "${id}" should be a whole number from 0 to ${maxPoints}.`)
      }
      if (points !== autoPoints) overrides[id] = points
    }
    const { score, maxScore } = gradeQuiz(row.answers, overrides)
    store.override({ id: row.id, overrides, score, maxScore })
    res.redirect(303, `/admin?player=${row.id}#player-${row.id}`)
  })

  app.post('/api/results', express.json({ limit: '50kb' }), (req, res) => {
    const { attemptId, name, answers } = req.body ?? {}
    const cleanName = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : ''

    if (typeof attemptId !== 'string' || !UUID.test(attemptId)) {
      return res.status(400).json({ error: 'That attempt id is not valid.' })
    }
    if (!cleanName || cleanName.length > NAME_MAX) {
      return res.status(400).json({ error: `Names need 1 to ${NAME_MAX} characters.` })
    }
    if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
      return res.status(400).json({ error: 'The answers are missing.' })
    }

    if (store.isClosed()) return res.status(409).json({ error: 'The quiz has closed.' })

    const known = knownAnswers(answers)
    // If the quiz was closed and reopened, points set by hand stay on answers that haven't changed.
    const before = store.find(attemptId)
    const same = ([id]) => JSON.stringify(before.answers[id]) === JSON.stringify(known[id])
    const overrides = before ? Object.fromEntries(Object.entries(before.overrides).filter(same)) : {}
    const { score, maxScore } = gradeQuiz(known, overrides)
    store.save({ attemptId, name: cleanName, score, maxScore, answers: known, overrides })
    res.json({ id: store.find(attemptId).id })
  })

  // A player's score and the right answers. Only the player's own browser knows the attempt id.
  app.get('/api/results/:attemptId', (req, res) => {
    if (!store.isClosed()) return res.status(409).json({ error: 'The quiz is still open.' })
    const saved = store.find(req.params.attemptId)
    if (!saved) return res.json({ submitted: false })
    const { answers, overrides, ...result } = saved
    res.json({ submitted: true, ...result, review: gradeQuiz(answers, overrides).review })
  })

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }))

  app.use('/api', (err, req, res, next) => {
    const status = err.status ?? 500
    if (status >= 500) console.error(err)
    res.status(status).json({ error: status >= 500 ? 'Something broke on our side.' : 'Bad request.' })
  })
  return app
}
