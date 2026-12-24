import { test } from 'node:test'
import assert from 'node:assert/strict'
import { markGuess } from '../src/questions/wordle.js'

test('wordle guesses are marked letter by letter', () => {
  const short = (guess) => markGuess('NVIDIA', guess).map((m) => m[0]).join('')
  assert.equal(short('NVIDIA'), 'hhhhhh')
  assert.equal(short('IIIIII'), 'mmhmhm')
  assert.equal(short('AAXXXX'), 'nmmmmm', 'one A in the word explains one A in the guess')
  assert.equal(short('DIVINA'), 'nnnnnh')
})
