/** Guess a hidden word, with coloured hints after each guess. See question-types.js. */
export const wordle = {
  fields: ['hint'],

  read({ hint, answer, ...q }) {
    if (!hint) throw new Error('"hint" is missing')
    if (typeof answer !== 'string' || !/^[A-Za-z]{2,12}$/.test(answer)) {
      throw new Error('"answer" should be one word of 2 to 12 letters')
    }
    // The browser marks the guesses, so unlike other answers this one is sent to it, as `word`.
    const word = answer.toUpperCase()
    return { ...q, hint, word, answer: word }
  },

  // response: { guesses: the latest ones as { word, marks }, count: how many in all }
  grade: (q, response) => (lastWord(q, response) === q.answer ? q.points : 0),

  describe: (q, value) => (value === q.answer ? q.answer : lastWord(q, value)),
}

const isWord = (q, word) => typeof word === 'string' && word.length === q.word.length && /^[A-Z]+$/.test(word)

function lastWord(q, response) {
  const word = Array.isArray(response?.guesses) ? response.guesses.at(-1)?.word : null
  return isWord(q, word) ? word : null
}
