import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, PLAYER_X } from '../src/questions/runner/game.js'

/** Plays by jumping when a snowman is `lead` seconds from the kangaroo. */
function bot(width, seed, lead, fps, count = 9) {
  let n = seed
  const random = () => ((n = (n * 16807) % 2147483647) / 2147483647)
  const got = []
  const game = createGame({ width, count, random, onCollect: (l) => got.push(l) })
  game.press()
  for (let t = 0; t < 180 && game.state === 'running'; t += 1 / fps) {
    const next = game.snowmen.find((s) => s.x > PLAYER_X)
    if (next && game.up === 0 && (next.x - PLAYER_X) / game.speed < lead) game.press()
    game.step(1 / fps)
  }
  return { game, got }
}

test('the kangaroo game is winnable on any phone, and the snowmen do matter', () => {
  for (const width of [320, 375, 402]) {
    for (const fps of [30, 60, 120]) {
      for (let seed = 1; seed <= 20; seed++) {
        // Early and late jumpers both get there: the timing is forgiving.
        for (const lead of [0.2, 0.28, 0.34]) {
          const { game, got } = bot(width, seed * 7919, lead, fps)
          assert.equal(game.state, 'won', `${width}px ${fps}fps seed ${seed} lead ${lead}`)
          assert.equal(new Set(got).size, 9)
          for (let i = 0; i < fps; i++) game.step(1 / fps)
          assert.equal(game.up, 0, 'lands after winning')
        }
      }
    }
  }
  const { game, got } = bot(375, 5, -1, 60)
  assert.deepEqual([game.state, got.length], ['hit', 0])
  game.press()
  assert.equal(game.state, 'hit', 'a late tap does not restart it')
  game.step(1 / 30)
  for (let i = 0; i < 20; i++) game.step(1 / 30)
  game.press()
  assert.equal(game.state, 'running')
})
