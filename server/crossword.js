/** Crossword with circled letters that rearrange into a final answer. See question-types.js. */
export const crossword = {
  fields: ['grid', 'clues', 'final clue'],

  read({ grid, clues, 'final clue': finalClue, answer, ...q }) {
    if (!Array.isArray(grid)) throw new Error('"grid" needs an indented list of rows')
    if (!Array.isArray(clues)) throw new Error('"clues" needs an indented list')
    if (!finalClue) throw new Error('"final clue" is missing')
    if (typeof answer !== 'string') throw new Error('"answer" should be on one line')

    const rows = grid.map((row) => row.replaceAll('`', ''))
    const width = rows[0].length
    for (const row of rows) {
      if (!/^[A-Za-z.]+$/.test(row)) throw new Error(`grid row "${row}" can only have letters and dots`)
      if (row.length !== width) throw new Error(`grid row "${row}" is not as long as the first row`)
    }

    // One character per square, row by row. Lower case marks a circled square.
    const squares = [...rows.join('')]
    const solution = squares.map((s) => s.toUpperCase())
    const circled = squares.flatMap((s, i) => (/[a-z]/.test(s) ? [i] : []))

    const words = answer.toUpperCase().split(/\s+/)
    const letters = circled.map((i) => solution[i]).join('')
    if ([...letters].sort().join('') !== [...words.join('')].sort().join('')) {
      throw new Error(`the circled letters ${letters} do not rearrange into "${answer}"`)
    }
    if (letters === words.join('')) throw new Error('the circled letters already spell the answer')

    const clueFor = new Map()
    for (const line of clues) {
      const [, word, clue] = line.match(/^([A-Za-z]+)\s*:\s*(.+)$/) ?? []
      if (!word) throw new Error(`clue "${line}" should look like "TURKEY: Roast bird"`)
      if (clueFor.has(word.toUpperCase())) throw new Error(`"${word}" has two clues`)
      clueFor.set(word.toUpperCase(), clue)
    }
    const entries = findWords(solution, width).map(({ word, ...entry }) => {
      const clue = clueFor.get(word)
      if (!clue) throw new Error(`"${word}" is in the grid but has no clue, or is in it twice`)
      clueFor.delete(word)
      return { ...entry, clue }
    })
    if (clueFor.size) throw new Error(`"${[...clueFor.keys()][0]}" has a clue but is not in the grid`)

    // Only `answer` is kept from the browser, so nothing outside it may contain a letter.
    return {
      ...q,
      finalClue,
      width,
      open: solution.map((s) => s !== '.'),
      circled,
      entries,
      wordLengths: words.map((w) => w.length),
      answer: words,
    }
  },

  // response: { letters: one per square ('' if blank), order: circled squares as the player arranged them }
  grade: (q, response) => (arranged(q, response) === q.answer.join('') ? q.points : 0),

  describe(q, value) {
    if (value === q.answer) return q.answer.join(' ')
    const text = arranged(q, value)
    if (!text || /^_+$/.test(text)) return null
    let at = 0
    return q.wordLengths.map((n) => text.slice(at, (at += n))).join(' ')
  },
}

/** The circled letters in the player's order, with _ for blanks. Null if the response is malformed. */
function arranged(q, response) {
  const { letters, order } = response ?? {}
  if (!Array.isArray(letters)) return null
  const tiles = order ?? q.circled
  if (!Array.isArray(tiles) || tiles.length !== q.circled.length) return null
  if (!q.circled.every((square) => tiles.includes(square))) return null
  return tiles.map((i) => (/^[A-Z]$/.test(letters[i]) ? letters[i] : '_')).join('')
}

/** Every run of two or more letters, numbered the way printed crosswords are. */
function findWords(solution, width) {
  const words = []
  const filled = (i) => solution[i] !== undefined && solution[i] !== '.'
  let number = 0
  solution.forEach((_, i) => {
    if (!filled(i)) return
    const col = i % width
    const starts = []
    if ((col === 0 || !filled(i - 1)) && col + 1 < width && filled(i + 1)) starts.push(['across', 1])
    if (!filled(i - width) && filled(i + width)) starts.push(['down', width])
    if (starts.length) number++
    for (const [direction, step] of starts) {
      const cells = []
      for (let c = i; filled(c) && (step !== 1 || c - i < width - col); c += step) cells.push(c)
      words.push({ number, direction, cells, word: cells.map((c) => solution[c]).join('') })
    }
  })
  return words
}
