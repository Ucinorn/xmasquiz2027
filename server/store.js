import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

function defaultPath() {
  // Railway sets this when a volume is attached to the service.
  const dir = process.env.RAILWAY_VOLUME_MOUNT_PATH || fileURLToPath(new URL('../data', import.meta.url))
  mkdirSync(dir, { recursive: true })
  return join(dir, 'quiz.db')
}

export function openStore(path = defaultPath()) {
  const db = new DatabaseSync(path)
  db.exec(`
    CREATE TABLE IF NOT EXISTS results (
      id INTEGER PRIMARY KEY,
      attempt_id TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      score REAL NOT NULL,
      max_score REAL NOT NULL,
      answers TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
    )
  `)

  const insert = db.prepare(`
    INSERT INTO results (attempt_id, name, score, max_score, answers)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT (attempt_id) DO NOTHING
  `)
  const find = db.prepare('SELECT * FROM results WHERE attempt_id = ?')
  const top = db.prepare(`
    SELECT id, name, score, max_score AS maxScore,
           RANK() OVER (ORDER BY score DESC) AS rank
    FROM results ORDER BY score DESC, id LIMIT ?
  `)
  const all = db.prepare(`
    SELECT name, score, max_score AS maxScore, answers, created_at AS createdAt
    FROM results ORDER BY id DESC
  `)
  const count = db.prepare('SELECT COUNT(*) AS n FROM results')
  const rank = db.prepare('SELECT COUNT(*) + 1 AS n FROM results WHERE score > ?')

  return {
    /** Saves an attempt once. Repeats return the row stored the first time. */
    save({ attemptId, name, score, maxScore, answers }) {
      insert.run(attemptId, name, score, maxScore, JSON.stringify(answers))
      const row = find.get(attemptId)
      return {
        id: row.id,
        name: row.name,
        score: row.score,
        maxScore: row.max_score,
        answers: JSON.parse(row.answers),
        rank: rank.get(row.score).n,
      }
    },
    /** Every result, newest first, for the admin page. */
    all: () => all.all().map((row) => ({ ...row, answers: JSON.parse(row.answers) })),
    leaderboard: (limit = 100) => ({ players: count.get().n, rows: top.all(limit) }),
  }
}
