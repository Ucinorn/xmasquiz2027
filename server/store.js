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
    );
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  `)

  // Databases made before scores could be changed by hand don't have this column.
  if (!db.prepare('PRAGMA table_info(results)').all().some((c) => c.name === 'overrides')) {
    db.exec("ALTER TABLE results ADD COLUMN overrides TEXT NOT NULL DEFAULT '{}'")
  }

  // created_at is when the answers were last sent.
  const upsert = db.prepare(`
    INSERT INTO results (attempt_id, name, score, max_score, answers, overrides)
    VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (attempt_id) DO UPDATE SET
      name = excluded.name, score = excluded.score, max_score = excluded.max_score,
      answers = excluded.answers, overrides = excluded.overrides, created_at = excluded.created_at
  `)
  const find = db.prepare('SELECT * FROM results WHERE attempt_id = ?')
  const top = db.prepare(`
    SELECT id, name, score, max_score AS maxScore,
           RANK() OVER (ORDER BY score DESC) AS rank
    FROM results ORDER BY score DESC, id LIMIT ?
  `)
  const all = db.prepare(`
    SELECT id, name, score, max_score AS maxScore, answers, overrides, created_at AS createdAt
    FROM results ORDER BY created_at DESC, id DESC
  `)
  const count = db.prepare('SELECT COUNT(*) AS n FROM results')
  const rank = db.prepare('SELECT COUNT(*) + 1 AS n FROM results WHERE score > ?')
  const override = db.prepare('UPDATE results SET overrides = ?, score = ?, max_score = ? WHERE id = ?')
  const rescore = db.prepare('UPDATE results SET score = ?, max_score = ? WHERE id = ?')
  const closed = db.prepare("SELECT 1 FROM settings WHERE key = 'closed'")
  const close = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('closed', 'yes')")
  const reopen = db.prepare("DELETE FROM settings WHERE key = 'closed'")

  return {
    isClosed: () => Boolean(closed.get()),
    setClosed: (yes) => void (yes ? close : reopen).run(),
    /** Saves an attempt, replacing what it sent before. */
    save({ attemptId, name, score, maxScore, answers, overrides = {} }) {
      upsert.run(attemptId, name, score, maxScore, JSON.stringify(answers), JSON.stringify(overrides))
    },
    /** One attempt with its place on the leaderboard, or null. */
    find(attemptId) {
      const row = find.get(attemptId)
      return row && {
        id: row.id,
        name: row.name,
        score: row.score,
        maxScore: row.max_score,
        answers: JSON.parse(row.answers),
        overrides: JSON.parse(row.overrides),
        rank: rank.get(row.score).n,
      }
    },
    override: ({ id, overrides, score, maxScore }) =>
      void override.run(JSON.stringify(overrides), score, maxScore, id),
    /** Marks everything again with `grade`, in case the questions have changed since it was sent. */
    regrade(grade) {
      for (const row of db.prepare('SELECT id, answers, overrides FROM results').all()) {
        const { score, maxScore } = grade(JSON.parse(row.answers), JSON.parse(row.overrides))
        rescore.run(score, maxScore, row.id)
      }
    },
    /** Every result, newest first, for the admin page. */
    all: () => all.all().map((row) => ({
      ...row,
      answers: JSON.parse(row.answers),
      overrides: JSON.parse(row.overrides),
    })),
    leaderboard: (limit = 100) => ({ players: count.get().n, rows: top.all(limit) }),
  }
}
