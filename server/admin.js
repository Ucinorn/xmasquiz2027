import { gradeQuiz } from './quiz.js'

// Names come from the public, so everything goes through this before reaching the page.
const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

const when = (iso) => `${iso.slice(0, 16).replace('T', ' ')} UTC`

const answerRow = (r, closed) => `
  <li class="${r.points === r.maxPoints ? 'right' : r.points ? 'partly' : 'wrong'}">
    ${esc(r.prompt)}<br>
    <b>${r.points}/${r.maxPoints}:</b> ${esc(r.yours ?? 'no answer')}
    ${r.points === r.maxPoints ? '' : `<br>Right answer: ${esc(r.correct)}`}
    ${r.points === r.autoPoints ? '' : `<br><i>Changed by hand. The automatic mark was ${r.autoPoints}.</i>`}
    ${
      closed
        ? `<label>Points <input type="number" name="points-${esc(r.id)}" value="${r.points}" min="0" max="${r.maxPoints}" required> of ${r.maxPoints}</label>`
        : ''
    }
  </li>`

const resultRow = (row, closed, open) => {
  const { review } = gradeQuiz(row.answers, row.overrides)
  const changed = review.some((r) => r.points !== r.autoPoints)
  const answers = `<ol>${review.map((r) => answerRow(r, closed)).join('')}</ol>`
  return `
  <li>
    <details id="player-${row.id}"${open ? ' open' : ''}>
      <summary>
        <b>${esc(row.name)}</b>
        <span>${row.score}/${row.maxScore}${changed ? ' (changed by hand)' : ''}</span>
        <time datetime="${esc(row.createdAt)}">${when(row.createdAt)}</time>
      </summary>
      ${
        closed
          ? `<form method="post" action="/admin/scores/${row.id}">${answers}<p class="save"><button>Save points for ${esc(row.name)}</button></p></form>`
          : answers
      }
    </details>
  </li>`
}

const status = (closed) =>
  closed
    ? `<form class="status" method="post" action="/admin/reopen">
  <p><b>The quiz is closed.</b> Players can see the scores and the right answers.</p>
  <button onclick="return confirm('Reopen the quiz? Players who have already seen the right answers will be able to change theirs.')">Reopen the quiz</button>
</form>`
    : `<form class="status" method="post" action="/admin/close">
  <p><b>The quiz is open.</b> Players can change their answers. The leaderboard shows names in order, without scores.</p>
  <button onclick="return confirm('Close the quiz? Nobody can send answers after this, and everyone sees the scores and the right answers.')">Close the quiz and reveal scores</button>
</form>`

/** `player` is the id of the player to show opened. */
export function adminPage(rows, closed, player) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Quiz results</title>
<style>
  body { max-width: 44rem; margin: 0 auto; padding: 1.5rem 1rem; background: #ece4ff; color: #3d2352; font: 1rem/1.45 system-ui, sans-serif; }
  h1 { margin: 0; }
  .status { margin: 1rem 0; padding: 1rem; border: 3px solid; border-radius: 1rem; background: #fff; }
  .status p { margin: 0 0 .75rem; }
  button { padding: .625rem 1rem; border: 0; border-radius: .75rem; background: #3d2352; color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
  label { display: block; margin-top: .375rem; }
  input { width: 4rem; padding: .25rem .5rem; border: 2px solid; border-radius: .5rem; font: inherit; }
  .save { position: sticky; bottom: 0; margin: 0; padding: .75rem 1rem; border-radius: 1rem; background: #fff; }
  ul, ol { padding: 0; list-style: none; }
  details { margin-bottom: .5rem; border-radius: 1rem; background: #fff; }
  summary { display: flex; flex-wrap: wrap; gap: .25rem 1rem; padding: .875rem 1rem; cursor: pointer; }
  summary b { flex: 1; min-width: 8rem; overflow-wrap: anywhere; }
  ol { margin: 0; padding: 0 1rem 1rem; }
  ol li { margin-top: .5rem; padding: .5rem .75rem; border-radius: .5rem; }
  .right { background: #dcf7e8; }
  .partly { background: #fff4cf; }
  .wrong { background: #ffdfe8; }
</style>
</head>
<body>
<h1>Quiz results</h1>
${status(closed)}
<p>${rows.length} submitted, newest first. Select a player to see their answers${
    closed ? ' and change their points' : '. You can change points once the quiz is closed'
  }. Refresh for new results.</p>
<ul>${rows.map((row) => resultRow(row, closed, row.id === player)).join('')}</ul>
</body>
</html>`
}
