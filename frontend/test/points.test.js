import { test } from 'node:test'
import assert from 'node:assert/strict'
import { worth } from '../src/points.js'

test('every kind of question says what it is worth', () => {
  assert.equal(worth({ type: 'multiple-choice', points: 1 }), '1 point')
  assert.equal(worth({ type: 'labelling', points: 2, each: true }), '2 points for each right answer')
  assert.equal(worth({ type: 'ordering', points: 1, each: true }), '1 point for each in the right place')
  assert.equal(worth({ type: 'matching', points: 1, each: false }), '1 point for getting them all right')
  assert.equal(worth({ type: 'range', points: 1, tolerance: 0, exactPoints: 1 }), '1 point')
  assert.equal(worth({ type: 'range', points: 1, tolerance: 5, exactPoints: 1 }), '1 point if within 5')
  assert.equal(
    worth({ type: 'range', points: 1, tolerance: 5, exactPoints: 2 }),
    '2 points if exact, 1 if within 5',
  )
})
