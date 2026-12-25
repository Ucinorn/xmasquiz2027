# Josebsters Christmas Quiz

A Vue quiz about Christmas and 2026. Anyone can play; progress is kept in localStorage, and
finished quizzes are marked by a small Express server and ranked on a leaderboard.

It is designed for phones only. Wider windows show the same screen in a phone-sized frame.

```sh
npm install
npm run dev     # site and API together, with results in ./data/quiz.db
npm test
```

Needs Node 24 or later.

## Layout

| Folder | What it is |
| --- | --- |
| [`frontend/`](frontend) | The Vue site. Builds to static files. |
| [`server/`](server) | The Express API, the results page and the SQLite database. |
| [`questions.md`](questions.md) | The questions, read by the server. |

Each folder is an npm workspace with its own `package.json` and `railway.json`.

## Running the quiz

Players can submit as often as they like while the quiz is open, and each time replaces their last answers.
The leaderboard lists names in order, with no scores.

Open the server's address, or `/admin` in dev, for every submission and its answers. **Close the quiz and
reveal scores** there stops new answers and shows everyone the scores and right answers; open pages notice
within about 10 seconds. **Reopen the quiz** undoes it, but players may have seen the answers by then.

Once the quiz is closed, open a player there to change their points on any question, for a dispute or a marking
mistake. Their total, place and results page follow. To undo a change, put the automatic mark back.

The page asks for a username (`xmas`) and password. The password is set in `server/app.js`; to use a different one,
set the `ADMIN_PASSWORD` variable on the server.

Sent answers are marked again each time the server starts, so a corrected question corrects the scores.

## Editing the questions

Everything is in [`questions.md`](questions.md), which explains its own format. Run `npm test` to check
it before deploying.

## Adding a question type

1. Marking: add `fields`, `read`, `grade` and `describe` to `server/question-types.js`.
2. Input: write a component in `frontend/src/questions/` that takes a `question` prop and a `v-model`,
   and register it in `frontend/src/questions/index.js`.
3. Describe its fields in the introduction of `questions.md`.

Navigation, saving, submitting and the results page work without changes.

## Deploying to Railway

The site and the server are two services in one project.

1. On [railway.com/new](https://railway.com/new), import this repo. Railway finds both packages and sets up
   a `frontend` and a `server` service. If it only makes one, add the other by hand: use the same repo,
   leave **Root Directory** empty, and set the config file path to `/frontend/railway.json` or
   `/server/railway.json`.
2. On `server`, **attach a volume**, for example at `/data`. The SQLite file goes there automatically.
   Without a volume, every deploy wipes the leaderboard. Keep it at one replica, because Railway
   volumes do not support more.
3. Generate a public domain for each service.
4. On `frontend`, add this variable, then deploy it again:

   ```
   VITE_API_URL=https://${{server.RAILWAY_PUBLIC_DOMAIN}}
   ```

   The address is built into the site, so redeploy `frontend` if the server's domain ever changes. The
   build stops with a message if the variable is missing.

Players use the frontend's address. The server's address opens the results page.
