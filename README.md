# The Christmas Quiz

A Vue quiz about Christmas and 2026. Anyone can play; progress is kept in localStorage, and
finished quizzes are marked by a small Express server and ranked on a leaderboard.

It is designed for phones only. Wider windows show the same screen in a phone-sized frame.

```sh
npm install
npm run dev     # site and API together, with results in ./data/quiz.db
npm test
npm run build && npm start
```

Needs Node 24 or later.

## Viewing results

Open `/admin` on the server for every submission and its answers. It has no login yet, so anyone
with the address can read it. Add one before keeping the site up long term.

## Editing the questions

Everything is in [`questions.md`](questions.md), which explains its own format. Run `npm test` to check
it before deploying.

## Adding a question type

1. Marking: add `fields`, `read`, `grade` and `describe` to `server/question-types.js`.
2. Input: write a component in `src/questions/` that takes a `question` prop and a `v-model`,
   and register it in `src/questions/index.js`.
3. Describe its fields in the introduction of `questions.md`.

Navigation, saving, submitting and the results page work without changes.

## Deploying to Railway

1. Create a service from this repo. `railway.json` sets the build, start and health check.
2. **Attach a volume to the service**, for example at `/data`. The SQLite file goes there
   automatically. Without a volume, every deploy wipes the leaderboard.
3. Generate a public domain.

Keep the service at one replica, because Railway volumes do not support more.
