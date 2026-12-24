/** Marks a guess against the word: "hit", "near" or "miss" for each letter. Both in capitals. */
export function markGuess(word, guess) {
  const marks = [...guess].map((letter, i) => (letter === word[i] ? 'hit' : 'miss'))
  // Each letter of the word can only explain one letter of the guess.
  const spare = [...word].filter((_, i) => marks[i] !== 'hit')
  ;[...guess].forEach((letter, i) => {
    const at = spare.indexOf(letter)
    if (marks[i] === 'hit' || at < 0) return
    marks[i] = 'near'
    spare.splice(at, 1)
  })
  return marks
}
