import express from 'express'
import { adminPage } from './admin.js'
import { gradeQuiz, knownAnswers, publicQuestions } from './quiz.js'

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const NAME_MAX = 24

export function createApp(store) {
  const app = express()
  app.disable('x-powered-by')

  // The site is on another address, so browsers need permission to call this one. The API is open to
  // anyone and uses no cookies, so every site can be allowed.
  app.use('/api', (req, res, next) => {
    res.set('Access-Control-Allow-Origin', '*')
    if (req.method !== 'OPTIONS') return next()
    res.set({ 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400' }).sendStatus(204)
  })

  app.get('/', (req, res) => res.redirect('/admin'))
  app.get('/api/health', (req, res) => res.json({ ok: true }))
  app.get('/api/quiz', (req, res) => res.json({ questions: publicQuestions }))
  app.get('/api/leaderboard', (req, res) => res.json(store.leaderboard()))

  // Temporary: no login, so anyone who finds this URL can read every result.
  app.get('/admin', (req, res) => {
    res.set('Cache-Control', 'no-store').send(adminPage(store.all()))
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

    const known = knownAnswers(answers)
    const { score, maxScore } = gradeQuiz(known)
    const saved = store.save({ attemptId, name: cleanName, score, maxScore, answers: known })
    // Review what was stored, so a repeat submit cannot be used to test new answers.
    res.json({
      id: saved.id,
      name: saved.name,
      score: saved.score,
      maxScore: saved.maxScore,
      rank: saved.rank,
      review: gradeQuiz(saved.answers).review,
    })
  })

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }))

  app.use('/api', (err, req, res, next) => {
    const status = err.status ?? 500
    if (status >= 500) console.error(err)
    res.status(status).json({ error: status >= 500 ? 'Something broke on our side.' : 'Bad request.' })
  })
  return app
}
