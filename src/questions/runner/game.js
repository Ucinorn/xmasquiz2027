/** The rules of the kangaroo game, with no drawing or timers, so they can be tested on their own. */

export const HEIGHT = 230
export const GROUND = 186 // y of the snow the kangaroo lands on
export const PLAYER_X = 62
export const SNOWMAN = 46 // height
export const LETTER_UP = 92 // height of a letter's middle above the snow

const GRAVITY = 2300
const JUMP = 690 // rises about 103 pixels, just clear of a letter over a snowman
const START_SPEED = 215
const TOP_SPEED = 320
const EARLY = 0.13 // a tap this many seconds before landing still counts

/**
 * @param count   how many letters there are to collect
 * @param owned   indexes of the letters already collected
 * @param onCollect called with a letter's index
 */
export function createGame({ width, count, owned = [], onCollect = () => {}, random = Math.random }) {
  const collected = new Set(owned)
  const game = {
    width,
    state: collected.size === count ? 'won' : 'ready', // ready | running | hit | won
    up: 0, // height above the snow
    rising: 0, // upward speed
    speed: START_SPEED,
    distance: 0,
    time: 0,
    snowmen: [], // { x, letter: index or null }
    press,
    step,
    pause,
  }
  let untilNext = 0
  let wantsJump = 0
  let sinceLetter = 0

  function start() {
    Object.assign(game, { state: 'running', up: 0, rising: 0, speed: START_SPEED, time: 0, snowmen: [] })
    untilNext = 0.5
    wantsJump = 0
    sinceLetter = 1
  }

  /** One tap: starts, restarts or jumps. */
  function press() {
    if (game.state === 'running') wantsJump = EARLY
    // The short wait stops a late jump from restarting the game by accident.
    else if (game.state === 'ready' || (game.state === 'hit' && game.time > 0.5)) start()
  }

  function pause() {
    if (game.state === 'running') game.state = 'ready'
  }

  function fly(dt) {
    if (!game.rising && !game.up) return
    game.up += game.rising * dt - (GRAVITY * dt * dt) / 2
    game.rising -= GRAVITY * dt
    if (game.up <= 0) game.up = game.rising = 0
  }

  function addSnowman() {
    const waiting = new Set(game.snowmen.map((s) => s.letter))
    const left = Array.from({ length: count }, (_, i) => i).filter((i) => !collected.has(i) && !waiting.has(i))
    // Most snowmen carry a letter, and never two in a row without.
    const carries = left.length && (sinceLetter >= 1 || random() < 0.65)
    sinceLetter = carries ? 0 : sinceLetter + 1
    game.snowmen.push({ x: game.width + 30, letter: carries ? left[Math.floor(random() * left.length)] : null })
    untilNext = 1.25 + random() * 0.9
  }

  function step(seconds) {
    // A slow frame must not carry the kangaroo through a snowman.
    const dt = Math.min(seconds, 1 / 30)
    game.time += dt
    if (game.state === 'won') fly(dt) // land after catching the last letter
    if (game.state !== 'running') return

    if (wantsJump > 0 && game.up === 0) {
      game.rising = JUMP
      wantsJump = 0
    }
    wantsJump -= dt
    fly(dt)

    game.speed = Math.min(game.speed + 4 * dt, TOP_SPEED)
    game.distance += game.speed * dt
    for (const s of game.snowmen) s.x -= game.speed * dt
    game.snowmen = game.snowmen.filter((s) => s.x > -40)
    untilNext -= dt
    if (untilNext <= 0) addSnowman()

    for (const s of game.snowmen) {
      const apart = Math.abs(s.x - PLAYER_X)
      if (s.letter !== null && apart < 30 && game.up + 52 > LETTER_UP - 16 && game.up < LETTER_UP + 16) {
        collected.add(s.letter)
        onCollect(s.letter)
        s.letter = null
        if (collected.size === count) game.state = 'won'
      }
      // Smaller than the drawing, so a near miss is a miss.
      if (apart < 24 && game.up < SNOWMAN - 10 && game.state === 'running') {
        game.state = 'hit'
        game.time = 0
      }
    }
  }

  return game
}
