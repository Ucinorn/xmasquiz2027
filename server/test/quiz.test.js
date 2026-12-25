import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createApp } from '../app.js'
import { openStore } from '../store.js'
import { questionTypes } from '../question-types.js'
import { parseQuestions, questions } from '../questions.js'

// What a perfect player would send: labelling answers list several accepted spellings.
function perfect(q) {
  if (q.type === 'labelling') return q.answer.map((accepted) => accepted[0])
  if (q.type === 'runner') {
    const left = [...q.letters]
    return { tiles: [...q.answer.join('')].map((l) => { const i = left.indexOf(l); left[i] = null; return i }) }
  }
  if (q.type === 'wordle') return { guesses: [{ word: q.answer }], count: 1 }
  if (q.type !== 'crossword') return q.answer
  // Put the answer's letters straight into the circled squares.
  const letters = q.open.map(() => '')
  q.circled.forEach((square, i) => (letters[square] = q.answer.join('')[i]))
  return { letters, order: q.circled }
}
const right = Object.fromEntries(questions.map((q) => [q.id, perfect(q)]))
const total = questions.reduce((sum, q) => sum + q.maxPoints, 0)
let server, base

before(async () => {
  server = createApp(openStore(':memory:')).listen(0)
  await new Promise((r) => server.once('listening', r))
  base = `http://localhost:${server.address().port}/api`
})
after(() => server.close())

const get = async (path) => (await fetch(base + path)).json()
const submit = (body) =>
  fetch(`${base}/results`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

const auth = { authorization: `Basic ${btoa('xmas:mullersjosephs')}` }
const setClosed = async (closed) => {
  const res = await fetch(base.replace('/api', closed ? '/admin/close' : '/admin/reopen'), { method: 'POST', headers: auth })
  assert.match(await res.text(), closed ? /The quiz is closed/ : /The quiz is open/)
}

test('the public quiz leaks no answers', async () => {
  const { questions: sent } = await get('/quiz')
  assert.equal(sent.length, questions.length)
  for (const q of sent) assert.ok(!('answer' in q) && !('fact' in q) && !('maxPoints' in q) && !('places' in q), q.id)
})

test('marks answers, ranks ties together, and hides attempt ids', async () => {
  const one = { [questions[0].id]: perfect(questions[0]) }
  const ids = { all: randomUUID(), low: randomUUID() }
  await submit({ attemptId: ids.all, name: '  Ivy  Green ', answers: right })
  await submit({ attemptId: randomUUID(), name: 'Noel', answers: right })
  await submit({ attemptId: ids.low, name: 'Holly', answers: one })

  await setClosed(true)
  const all = await get(`/results/${ids.all}`)
  assert.deepEqual([all.name, all.score, all.maxScore, all.rank], ['Ivy Green', total, total, 1])
  const low = await get(`/results/${ids.low}`)
  assert.deepEqual([low.score, low.rank], [questions[0].maxPoints, 3])

  const board = await get('/leaderboard')
  assert.equal(board.players, 3)
  assert.deepEqual(board.rows.map((r) => r.rank), [1, 1, 3])
  assert.equal(board.rows[0].score, total)
  assert.ok(!('attemptId' in board.rows[0]) && !('attempt_id' in board.rows[0]))
  await setClosed(false)
})

test('answers can change until the quiz closes, and scores stay hidden until then', async () => {
  const attemptId = randomUUID()
  const first = await (await submit({ attemptId, name: 'Rudolph', answers: {} })).json()
  const again = await (await submit({ attemptId, name: 'Rudolf', answers: right })).json()
  assert.deepEqual(Object.keys(first), ['id'], 'submitting gives no score away')
  assert.equal(again.id, first.id)

  const open = await get('/leaderboard')
  assert.equal(open.closed, false)
  assert.equal((await get('/quiz')).closed, false)
  for (const row of open.rows) assert.deepEqual(Object.keys(row), ['id', 'name', 'rank'])
  assert.deepEqual(open.rows.filter((r) => r.id === first.id), [{ id: first.id, name: 'Rudolf', rank: 1 }])
  assert.equal((await fetch(`${base}/results/${attemptId}`)).status, 409)

  await setClosed(true)
  assert.equal((await get('/quiz')).closed, true)
  assert.equal((await submit({ attemptId, name: 'Rudolf', answers: {} })).status, 409)
  const result = await get(`/results/${attemptId}`)
  assert.deepEqual([result.submitted, result.score, result.review.length], [true, total, questions.length])
  assert.deepEqual(await get(`/results/${randomUUID()}`), { submitted: false })
  await setClosed(false)
  assert.equal((await submit({ attemptId, name: 'Rudolf', answers: {} })).status, 200)
})

test('points can be changed by hand once the quiz is closed', async () => {
  const attemptId = randomUUID()
  const [q, other] = questions
  const answers = { [q.id]: perfect(q) }
  const { id } = await (await submit({ attemptId, name: 'Blitzen', answers })).json()
  const change = (points) =>
    fetch(base.replace('/api', `/admin/scores/${id}`), {
      method: 'POST',
      headers: { ...auth, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(points),
    })
  const score = async () => (await get(`/results/${attemptId}`)).score
  assert.equal((await change({ [`points-${q.id}`]: 0 })).status, 409, 'not while it is open')

  await setClosed(true)
  assert.match(await (await change({ [`points-${q.id}`]: 0, [`points-${other.id}`]: 1 })).text(), /Changed by hand/)
  assert.equal(await score(), 1)
  assert.equal((await get('/leaderboard')).rows.find((r) => r.id === id).score, 1)
  const { review } = await get(`/results/${attemptId}`)
  assert.deepEqual([review[0].points, review[0].autoPoints], [0, q.maxPoints])
  for (const bad of ['-1', '', 'x', q.maxPoints + 1]) assert.equal((await change({ [`points-${q.id}`]: bad })).status, 400)
  assert.equal(await score(), 1)

  // Reopened: the changed answer is marked afresh, and the untouched one keeps its points.
  await setClosed(false)
  await submit({ attemptId, name: 'Blitzen', answers: { ...answers, [other.id]: perfect(other) } })
  await setClosed(true)
  assert.equal(await score(), other.maxPoints)
  await change({ [`points-${q.id}`]: q.maxPoints })
  assert.equal(await score(), q.maxPoints + other.maxPoints)
  await setClosed(false)
})

test('sent answers are marked again when the server starts', () => {
  const store = openStore(':memory:')
  store.save({ attemptId: 'a', name: 'A', score: 0, maxScore: 1, answers: right })
  createApp(store)
  assert.deepEqual([store.find('a').score, store.find('a').maxScore], [total, total])
})

test('rejects bad input', async () => {
  const ok = { attemptId: randomUUID(), name: 'A', answers: {} }
  for (const bad of [{ ...ok, attemptId: 'x' }, { ...ok, name: ' ' }, { ...ok, name: 'a'.repeat(25) }, { ...ok, answers: [] }, '{nope']) {
    assert.equal((await submit(bad)).status, 400)
  }
})

test('the admin page lists results and escapes names', async () => {
  await submit({ attemptId: randomUUID(), name: '<img src=x>', answers: right })
  const res = await fetch(base.replace('/api', '/admin'), { headers: auth })
  const html = await res.text()
  assert.match(res.headers.get('content-type'), /html/)
  assert.ok(html.includes('&#60;img src=x&#62;') && !html.includes('<img'))
  assert.ok(html.includes('Ivy Green'))
})

test('the admin pages need the password', async () => {
  const admin = base.replace('/api', '/admin')
  const wrong = { authorization: `Basic ${btoa('xmas:wrong')}` }
  for (const [path, method] of [['', 'GET'], ['/', 'GET'], ['/close', 'POST'], ['/reopen', 'POST'], ['/scores/1', 'POST']]) {
    for (const headers of [{}, wrong]) {
      const res = await fetch(admin + path, { method, headers })
      assert.equal(res.status, 401, path)
      assert.match(res.headers.get('www-authenticate'), /^Basic/)
      assert.ok(!(await res.text()).includes('Ivy'))
    }
  }
  assert.equal((await get('/quiz')).closed, false)
})

test('mistakes in questions.md are reported by question', () => {
  const good = '# Intro\n\n## q1\r\n- Type: multiple-choice\n- Category: C\n- Question: Is it 3:2?\n- Points: 3\n- Options:\n  - Yes\n  - No\n- Answer: Yes\n'
  assert.deepEqual(parseQuestions(good), [
    { id: 'q1', prompt: 'Is it 3:2?', type: 'multiple-choice', category: 'C', options: ['Yes', 'No'], answer: 'Yes', points: 3, maxPoints: 3 },
  ])
  const bad = [
    [good.replace('Answer: Yes', 'Answer: Maybe'), /"q1".*"Maybe" is not one/],
    [good.replace('- Answer: Yes', ''), /"answer" is missing/],
    [good.replace('- Points: 3\n', ''), /"points" is missing/],
    [good.replace('Points: 3', 'Points: 0'), /"points" should look like "1"/],
    [good.replace('Points: 3', 'Points: 3 each'), /"points" should look like "1"/],
    [good.replace('multiple-choice', 'magic'), /unknown type "magic"/],
    [good.replace('Category', 'Categry'), /"category" is missing/],
    [good + '- Fcat: x', /unknown field "fcat"/],
    [good + 'stray text', /can't read the line "stray text"/],
    [good + good.replace('# Intro', ''), /same id/],
    ['# Intro', /no questions/],
  ]
  for (const [text, error] of bad) assert.throws(() => parseQuestions(text), error)
})

test('range questions are read and marked within their tolerance', () => {
  const md = '## r\n- Type: range\n- Category: C\n- Question: Q\n- Points: 1\n- Range: 12 to 500\n- Tolerance: 10\n- Answer: 364\n'
  const [q] = parseQuestions(md)
  assert.deepEqual([q.range, q.answer, q.tolerance], [{ min: 12, max: 500 }, 364, 10])
  const { grade } = questionTypes.range
  for (const n of [354, 364, 374]) assert.equal(grade(q, n), 1)
  for (const n of [353, 375, '364', null, [364], 364.5]) assert.equal(grade(q, n), 0)

  const [exact] = parseQuestions(md.replace('- Tolerance: 10\n', ''))
  assert.equal(grade(exact, 364), 1)
  assert.equal(grade(exact, 365), 0)

  for (const range of ['500 to 12', '12-500', '0 to 9999', '12 to 300']) {
    assert.throws(() => parseQuestions(md.replace('12 to 500', range)), /"r"/)
  }
})

test('labelling needs every label right, and forgives small slips', () => {
  const md = '## l\n- Type: labelling\n- Category: C\n- Question: Q\n- Points: 1 for all\n- Image: famous-faces.jpg\n- Description: D\n- Answer:\n  - 1 at 25% 45.5%: Sussan Ley | Ley\n  - 2 at 75% 95%: Peru\n'
  const [q] = parseQuestions(md)
  assert.deepEqual(q.labels, [{ x: 25, y: 45.5 }, { x: 75, y: 95 }])
  const { grade, describe } = questionTypes.labelling
  for (const r of [['Sussan Ley', 'Peru'], [' susan  LEY', 'perú'], ['ley', 'peru'], ['Sussan Leyy', 'peru']]) assert.equal(grade(q, r), 1, r)
  for (const r of [['Sussan Ley', ''], ['Sussan Ley'], ['Peru', 'Sussan Ley'], ['Susn Ley', 'Peru'], ['Sussan Ley', 'Pera'], 'x', {}, [1, 2], [['Ley'], ['Peru']]]) {
    assert.equal(grade(q, r), 0, JSON.stringify(r))
  }
  assert.equal(describe(q, ['Sussan Ley', '']), '1.\u00a0Sussan Ley, 2.\u00a0(blank)')
  assert.equal(describe(q, ['', '']), null)
  for (const [from, to] of [['famous-faces', 'nope'], ['famous-faces.jpg', '../quiz.db'], ['2 at', '3 at'], ['75%', '175%'], ['Ley | Ley', 'Ley |']]) {
    assert.throws(() => parseQuestions(md.replace(from, to)), /"l"/, to)
  }
})

test('ordering is all or nothing and never starts solved', () => {
  const md = (items) => `## o\n- Type: ordering\n- Category: C\n- Question: Q\n- Points: 1 for all\n- Answer:\n${items.map((i) => `  - ${i}\n`).join('')}`
  const [q] = parseQuestions(md(['C', 'A', 'B']))
  assert.deepEqual(q.options, ['A', 'B', 'C'])
  assert.deepEqual(parseQuestions(md(['A', 'B', 'C']))[0].options, ['C', 'B', 'A'])
  const { grade, describe } = questionTypes.ordering
  assert.equal(grade(q, ['C', 'A', 'B']), 1)
  for (const r of [['A', 'C', 'B'], ['C', 'A'], ['C', 'A', 'B', 'B'], 'CAB', null]) assert.equal(grade(q, r), 0)
  assert.equal(describe(q, ['C', 'A', 'B']), '1.\u00a0C, 2.\u00a0A, 3.\u00a0B')
  assert.equal(describe(q, ['C', 'C', 'B']), null)
})

test('crosswords are numbered, checked, marked, and sent without their letters', async () => {
  const md = '## x\n- Type: crossword\n- Category: C\n- Question: Q\n- Points: 1\n- Final clue: F\n- Grid:\n  - `CaT`\n  - `o.E`\n  - `W.n`\n- Clues:\n  - CAT: Pet\n  - COW: Moo\n  - TEN: 9 + 1\n- Answer: NO A\n'
  const [q] = parseQuestions(md)
  assert.deepEqual(q.circled, [1, 3, 8])
  assert.deepEqual(q.wordLengths, [2, 1])
  assert.deepEqual(q.entries, [
    { number: 1, direction: 'across', cells: [0, 1, 2], clue: 'Pet' },
    { number: 1, direction: 'down', cells: [0, 3, 6], clue: 'Moo' },
    { number: 2, direction: 'down', cells: [2, 5, 8], clue: '9 + 1' },
  ])
  const { grade, describe } = questionTypes.crossword
  const letters = [...'CATO.EW.N']
  assert.equal(grade(q, { letters, order: [8, 3, 1] }), 1)
  assert.equal(describe(q, { letters, order: [8, 3, 1] }), 'NO A')
  assert.equal(describe(q, q.answer), 'NO A')
  assert.equal(describe(q, { letters: ['', 'A'], order: null }), 'A_ _')
  assert.equal(describe(q, { letters: [], order: null }), null)
  for (const r of [{ letters, order: null }, { letters, order: [8, 8, 1] }, { letters, order: [8, 3] }, { letters: 'x', order: [8, 3, 1] }, 'NOA', null, []]) {
    assert.equal(grade(q, r), 0, JSON.stringify(r))
  }
  for (const [from, to, error] of [
    ['NO A', 'NO B', /do not rearrange/],
    ['NO A', 'A ON', /already spell/],
    ['  - TEN: 9 + 1\n', '', /"TEN".*no clue/],
    ['Pet\n', 'Pet\n  - DOG: Woof\n', /"DOG".*not in the grid/],
    ['`W.n`', '`W.nx`', /not as long/],
  ]) {
    assert.throws(() => parseQuestions(md.replace(from, to)), error)
  }

  const sent = (await get('/quiz')).questions.find((x) => x.type === 'crossword')
  assert.ok(sent && !('grid' in sent) && !('answer' in sent))
  assert.doesNotMatch(JSON.stringify(sent), /SNOWMAN|TURKEY|GRAVY|CoMEt/)
})

test('runner answers are marked and sent scrambled', () => {
  const [q] = parseQuestions('## k\n- Type: runner\n- Category: C\n- Question: Q\n- Points: 1\n- Final clue: F\n- Answer: Moo to\n')
  assert.deepEqual([q.letters.join(''), q.wordLengths], ['MOOOT', [3, 2]])
  const { grade, describe } = questionTypes.runner
  assert.equal(grade(q, { tiles: [0, 1, 2, 4, 3] }), 1)
  assert.equal(grade(q, { tiles: [0, 3, 1, 4, 2] }), 1, 'matching letters are interchangeable')
  assert.equal(describe(q, { tiles: [0, null, 2, null, null] }), 'M_O __')
  assert.equal(describe(q, { tiles: [null, null, null, null, null] }), null)
  for (const r of [{ tiles: [0, 1, 1, 4, 3] }, { tiles: [0, 1, 2, 4] }, { tiles: [0, 1, 2, 4, 9] }, { tiles: 'MOOTO' }, null]) {
    assert.equal(grade(q, r), 0, JSON.stringify(r))
  }
})

test('matching needs every pair, and refuses ambiguous ones', () => {
  const md = '## m\n- Type: matching\n- Category: C\n- Question: Q\n- Points: 1 for all\n- Answer:\n  - Stollen = Germany\n  - Turkey = Mexico\n  - Pudding = England\n'
  const [q] = parseQuestions(md)
  assert.deepEqual([q.left, q.right], [['Stollen', 'Turkey', 'Pudding'], ['England', 'Germany', 'Mexico']])
  const { grade, describe } = questionTypes.matching
  assert.equal(grade(q, ['Germany', 'Mexico', 'England']), 1)
  for (const r of [['Mexico', 'Germany', 'England'], ['Germany', 'Mexico', null], ['Germany', 'Mexico'], 'x', null]) assert.equal(grade(q, r), 0)
  assert.equal(describe(q, ['Germany', null, 'Narnia']), 'Stollen: Germany, Turkey: (not connected), Pudding: (not connected)')
  assert.equal(describe(q, [null, null, null]), null)
  assert.throws(() => parseQuestions(md.replace('Mexico', 'England')), /"m".*"England" is in two pairs/)
  assert.throws(() => parseQuestions(md.replace(' = Mexico', '')), /should look like/)
  const sorted = md.replace('Germany', 'A').replace('Mexico', 'B').replace('England', 'C')
  assert.deepEqual(parseQuestions(sorted)[0].right, ['C', 'B', 'A'])
})

test('an exact range answer can earn more than a near one', () => {
  const md = '## r\n- Type: range\n- Category: C\n- Question: Q\n- Points: 1\n- Exact points: 2\n- Range: 12 to 500\n- Tolerance: 10\n- Answer: 364\n'
  const [q] = parseQuestions(md)
  assert.equal(q.maxPoints, 2)
  const { grade } = questionTypes.range
  assert.deepEqual([364, 363, 374, 375, '364', null].map((n) => grade(q, n)), [2, 1, 1, 0, 0, 0])
  assert.throws(() => parseQuestions(md.replace('- Tolerance: 10\n', '')), /only makes sense with a "tolerance"/)
  assert.throws(() => parseQuestions(md.replace('Points: 1', 'Points: 3')), /no less than "points"/)
})

test('questions with several answers can give points for each or for all', () => {
  const read = (type, points, lines) =>
    parseQuestions(`## s\n- Type: ${type}\n- Category: C\n- Question: Q\n- Image: famous-faces.jpg\n- Description: D\n- Points: ${points}\n- Answer:\n${lines.map((l) => `  - ${l}\n`).join('')}`
      .replace(type === 'labelling' ? '' : /- Image.*\n- Description.*\n/, ''))[0]
  const cases = [
    ['labelling', ['1 at 1% 1%: Ann', '2 at 2% 2%: Bob', '3 at 3% 3%: Cat'], ['Ann', 'Bob', 'Cat'], ['Ann', '', 'Cat'], 2],
    ['ordering', ['A', 'C', 'B'], ['A', 'C', 'B'], ['A', 'B', 'C'], 1],
    ['matching', ['A = 1', 'B = 3', 'C = 2'], ['1', '3', '2'], ['1', '3', null], 2],
  ]
  for (const [type, lines, all, some, count] of cases) {
    const { grade } = questionTypes[type]
    const each = read(type, '2 each', lines)
    assert.deepEqual([each.maxPoints, grade(each, all), grade(each, some), grade(each, null)], [6, 6, count * 2, 0], type)
    const forAll = read(type, '2 for all', lines)
    assert.deepEqual([forAll.maxPoints, grade(forAll, all), grade(forAll, some)], [2, 2, 0], type)
    assert.throws(() => read(type, '2', lines), /"1 each" or "1 for all"/)
  }
  assert.equal(questionTypes.ordering.grade(read('ordering', '1 each', ['A', 'C', 'B']), ['A', 'A', 'A']), 0)
})

test('multiple answers: wrong picks cancel right ones, or spoil the lot', () => {
  const md = '## a\n- Type: multiple-answers\n- Category: C\n- Question: Q\n- Points: 1 each\n- Options:\n  - A\n  - B\n  - C\n  - D\n- Answer:\n  - C\n  - A\n'
  const { grade, describe } = questionTypes['multiple-answers']
  const picks = [['A', 'C'], ['A'], ['A', 'B'], ['A', 'B', 'C'], ['A', 'B', 'C', 'D'], ['B', 'D'], ['A', 'A'], ['A', 'Z'], [], 'AC', null]
  const [each] = parseQuestions(md)
  assert.equal(each.maxPoints, 2)
  assert.deepEqual(picks.map((p) => grade(each, p)), [2, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0])
  const [forAll] = parseQuestions(md.replace('1 each', '3 for all'))
  assert.deepEqual(picks.map((p) => grade(forAll, p)), [3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])
  const [byDefault] = parseQuestions(md.replace('- Points: 1 each\n', ''))
  assert.deepEqual([byDefault.points, byDefault.each, byDefault.maxPoints], [1, false, 1])
  assert.throws(() => parseQuestions(md.replace('- Points: 1 each', '- Points:')), /"points" is missing/)
  assert.equal(describe(each, ['C', 'A', 'Z']), 'A, C')
  assert.equal(describe(each, []), 'None of these')
  assert.equal(describe(each, ['Z']), null)
  assert.throws(() => parseQuestions(md.replace('  - C\n  - A\n', '  - E\n')), /"E" is not one/)

  const [all] = parseQuestions(md.replace('- C\n  - A', '- A\n  - B\n  - C\n  - D'))
  assert.deepEqual([grade(all, ['A', 'B', 'C', 'D']), grade(all, ['A']), grade(all, [])], [4, 1, 0])
  const none = md.replace('- Answer:\n  - C\n  - A', '- Answer: None')
  const [noneRight] = parseQuestions(none.replace('1 each', '2 for all'))
  assert.deepEqual([[], null, ['A']].map((p) => grade(noneRight, p)), [2, 0, 0])
  assert.equal(noneRight.maxPoints, 2)
  assert.throws(() => parseQuestions(none), /needs points "for all"/)
})

test('any question can have a picture, if it exists and is described', () => {
  const md = '## p\n- Type: multiple-choice\n- Category: C\n- Question: Q\n- Points: 1\n- Image: famous-faces.jpg\n- Description: D\n- Options:\n  - A\n  - B\n- Answer: A\n'
  const [q] = parseQuestions(md)
  assert.deepEqual([q.image, q.description], ['famous-faces.jpg', 'D'])
  assert.throws(() => parseQuestions(md.replace('- Description: D\n', '')), /"description" is missing/)
  assert.throws(() => parseQuestions(md.replace('famous-faces', 'nope')), /there is no frontend/)
  assert.throws(() => parseQuestions(md.replace('- Image: famous-faces.jpg\n', '')), /"image" should be/)
})

test('browsers on another address may use the API, and / leads to the results', async () => {
  const res = await fetch(`${base}/results`, { method: 'OPTIONS' })
  assert.deepEqual([res.status, res.headers.get('access-control-allow-origin'), res.headers.get('access-control-allow-headers')], [204, '*', 'content-type'])
  assert.equal((await fetch(`${base}/quiz`)).headers.get('access-control-allow-origin'), '*')
  assert.match((await fetch(base.replace('/api', '/'))).url, /\/admin$/)
})

test('wordle is won by the last guess, and sends its word to the browser', () => {
  const md = '## w\n- Type: wordle\n- Category: C\n- Question: Q\n- Points: 1\n- Hint: H\n- Answer: Nvidia\n'
  const [q] = parseQuestions(md)
  assert.deepEqual([q.answer, q.word, q.hint], ['NVIDIA', 'NVIDIA', 'H'])
  const { grade, describe } = questionTypes.wordle
  assert.equal(grade(q, { guesses: [{ word: 'DIVINA' }, { word: 'NVIDIA' }] }), 1)
  for (const r of [{ guesses: [{ word: 'DIVINA', marks: Array(6).fill('hit') }] }, { guesses: [] }, { guesses: 'x' }, { guesses: [null] }, 'NVIDIA', null]) {
    assert.equal(grade(q, r), 0, JSON.stringify(r))
  }
  assert.equal(describe(q, { guesses: [{ word: 'DIVINA' }] }), 'DIVINA')
  assert.equal(describe(q, { guesses: [{ word: '<b>' }] }), null)
  assert.throws(() => parseQuestions(md.replace('Nvidia', 'Two words')), /one word/)
})

test('tied items in an ordering question can go either way round', () => {
  const md = '## o\n- Type: ordering\n- Category: C\n- Question: Q\n- Points: 1 each\n- Answer:\n  - A\n  - C\n  - B | D\n  - E\n'
  const [q] = parseQuestions(md)
  assert.deepEqual([q.answer, q.maxPoints], [['A', 'C', 'B', 'D', 'E'], 5])
  assert.deepEqual(q.options, ['E', 'D', 'C', 'B', 'A'], 'starts from the order that gives less away')
  const { grade } = questionTypes.ordering
  assert.deepEqual([[...'ACBDE'], [...'ACDBE'], [...'ABCDE'], [...'BCADE'], [...'ACBBE']].map((r) => grade(q, r)), [5, 5, 3, 3, 0])
  assert.throws(() => parseQuestions(md.replace('B | D', 'B |')), /tied items is empty/)
  assert.throws(() => parseQuestions(md.replace('B | D', 'B | A')), /two items are the same/)
})
