/** Letters collected in a running game, then rearranged into the answer. See question-types.js. */
export const runner = {
  fields: ['final clue'],

  read({ 'final clue': finalClue, answer, ...q }) {
    if (!finalClue) throw new Error('"final clue" is missing')
    if (typeof answer !== 'string' || !/^[A-Za-z ]+$/.test(answer)) {
      throw new Error('"answer" can only have letters and spaces')
    }
    const words = answer.toUpperCase().split(/ +/)
    const letters = [...words.join('')]
    if (letters.length < 3 || letters.length > 16) throw new Error('"answer" needs 3 to 16 letters')
    // Sorted, so the order gives nothing away. The game hands them out at random.
    return { ...q, finalClue, letters: letters.sort(), wordLengths: words.map((w) => w.length), answer: words }
  },

  // response: { tiles: for each square, the index of the letter in it, or null }
  grade: (q, response) => (spelled(q, response) === q.answer.join('') ? q.points : 0),

  describe(q, value) {
    if (value === q.answer) return q.answer.join(' ')
    const text = spelled(q, value)
    if (!text || /^_+$/.test(text)) return null
    let at = 0
    return q.wordLengths.map((n) => text.slice(at, (at += n))).join(' ')
  },
}

/** The player's squares as text, with _ for blanks. Null if malformed or a letter is used twice. */
function spelled(q, response) {
  const tiles = response?.tiles
  if (!Array.isArray(tiles) || tiles.length !== q.letters.length) return null
  const used = tiles.filter((t) => t !== null)
  if (new Set(used).size !== used.length) return null
  if (!used.every((t) => Number.isInteger(t) && t >= 0 && t < q.letters.length)) return null
  return tiles.map((t) => (t === null ? '_' : q.letters[t])).join('')
}
