import { gradeQuiz } from './quiz.js'

// Names come from the public, so everything goes through this before reaching the page.
const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

const when = (iso) => `${iso.slice(0, 16).replace('T', ' ')} UTC`

const answerRow = (r) => `
  <li class="${r.points === r.maxPoints ? 'right' : r.points ? 'partly' : 'wrong'}">
    ${esc(r.prompt)}<br>
    <b>${r.points}/${r.maxPoints}:</b> ${esc(r.yours ?? 'no answer')}
  </li>`

const resultRow = (row) => `
  <li>
    <details>
      <summary>
        <b>${esc(row.name)}</b>
        <span>${row.score}/${row.maxScore}</span>
        <time datetime="${esc(row.createdAt)}">${when(row.createdAt)}</time>
      </summary>
      <ol>${gradeQuiz(row.answers).review.map(answerRow).join('')}</ol>
    </details>
  </li>`

export function adminPage(rows) {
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
<p>${rows.length} submitted, newest first. Select a player to see their answers. Refresh for new results.</p>
<ul>${rows.map(resultRow).join('')}</ul>
</body>
</html>`
}
