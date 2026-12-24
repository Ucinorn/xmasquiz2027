import { GROUND, HEIGHT, LETTER_UP, PLAYER_X } from './game.js'

const INK = '#3d2352'
const FUR = '#d9975f'
const CREAM = '#ffe9cf'
const RED = '#f0567f'

const flakes = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 97) % 500,
  y: (i * 61) % HEIGHT,
  size: 1.3 + (i % 3) * 0.7,
  fall: 16 + (i % 5) * 7,
}))

export function draw(ctx, game, letters, clock) {
  const { width } = game
  ctx.lineJoin = ctx.lineCap = 'round'

  ctx.fillStyle = '#c0e3ff'
  ctx.fillRect(0, 0, width, HEIGHT)
  hills(ctx, width, game.distance * 0.15, 118, 26, 210, '#ddf0ff')
  hills(ctx, width, game.distance * 0.35, 150, 16, 140, '#edf7ff')

  ctx.fillStyle = '#fff'
  for (const f of flakes) {
    const x = (((f.x - game.distance * 0.25 + Math.sin(clock + f.y) * 6) % 500) + 500) % 500
    dot(ctx, x, (f.y + clock * f.fall) % HEIGHT, f.size)
  }

  ctx.fillRect(0, GROUND, width, HEIGHT - GROUND)
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  line(ctx, [0, GROUND], [width, GROUND])
  ctx.strokeStyle = '#c0e3ff'
  for (let x = -((game.distance % 90) + 90); x < width; x += 90) {
    line(ctx, [x + 20, GROUND + 14], [x + 44, GROUND + 14])
    line(ctx, [x + 70, GROUND + 28], [x + 82, GROUND + 28])
  }

  for (const s of game.snowmen) {
    snowman(ctx, s.x)
    if (s.letter !== null) letterCard(ctx, s.x, GROUND - LETTER_UP + Math.sin(clock * 4 + s.letter) * 3, letters[s.letter])
  }

  // On the snow the kangaroo bounces along; that hop is only for show.
  const running = game.state === 'running'
  const hop = running && !game.up ? Math.abs(Math.sin(game.distance / 26)) * 9 : 0
  const tilt = game.state === 'hit' ? -0.35 : game.up ? Math.max(-0.22, Math.min(0.22, -game.rising / 2600)) : 0
  kangaroo(ctx, PLAYER_X, GROUND - game.up - hop, tilt, game.up > 0 || hop > 4, game.state === 'hit')
}

function dot(ctx, x, y, r) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}
function line(ctx, from, to) {
  ctx.beginPath()
  ctx.moveTo(...from)
  ctx.lineTo(...to)
  ctx.stroke()
}
function shape(ctx, fill, path) {
  ctx.beginPath()
  path()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.stroke()
}
function hills(ctx, width, offset, top, rise, length, colour) {
  ctx.fillStyle = colour
  ctx.beginPath()
  ctx.moveTo(0, HEIGHT)
  for (let x = 0; x <= width + 8; x += 8) ctx.lineTo(x, top - Math.sin(((x + offset) / length) * Math.PI * 2) * rise)
  ctx.lineTo(width + 8, HEIGHT)
  ctx.fill()
}

function snowman(ctx, x) {
  ctx.save()
  ctx.translate(x, GROUND)
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.5
  shape(ctx, '#fff', () => ctx.arc(0, -12, 14, 0, Math.PI * 2))
  shape(ctx, '#fff', () => ctx.arc(0, -32, 10, 0, Math.PI * 2))
  shape(ctx, RED, () => ctx.roundRect(-10, -26, 20, 5, 2.5))
  ctx.fillStyle = INK
  ctx.fillRect(-10, -42, 20, 3)
  ctx.fillRect(-6, -51, 12, 10)
  dot(ctx, -5, -35, 1.5)
  dot(ctx, 1, -35, 1.5)
  dot(ctx, 0, -14, 1.6)
  dot(ctx, 0, -8, 1.6)
  ctx.lineWidth = 1.5
  shape(ctx, '#ff9d4d', () => {
    ctx.moveTo(-2, -33)
    ctx.lineTo(-12, -30.5)
    ctx.lineTo(-2, -29)
    ctx.closePath()
  })
  ctx.restore()
}

function letterCard(ctx, x, y, letter) {
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  shape(ctx, '#ffc83d', () => ctx.roundRect(x - 15, y - 15, 30, 30, 8))
  ctx.fillStyle = INK
  ctx.font = "750 20px 'Bricolage Grotesque Variable', sans-serif"
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(letter, x, y + 1.5)
}

/** Faces right, with its feet at x, y. */
function kangaroo(ctx, x, y, tilt, stretched, dizzy) {
  ctx.save()
  ctx.translate(x, y - 24)
  ctx.rotate(tilt)
  ctx.translate(0, 24)
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.5

  // Tail
  shape(ctx, FUR, () => {
    ctx.moveTo(-8, -24)
    ctx.quadraticCurveTo(-20, -10, -36, stretched ? -14 : -4)
    ctx.quadraticCurveTo(-24, 2, -6, -10)
  })
  // Far ear
  shape(ctx, FUR, () => ctx.ellipse(11, -64, 3.5, 9, -0.25, 0, Math.PI * 2))
  // Body, leaning forward into the neck
  shape(ctx, FUR, () => {
    ctx.moveTo(-14, -14)
    ctx.bezierCurveTo(-18, -34, -2, -38, 6, -52)
    ctx.lineTo(17, -48)
    ctx.bezierCurveTo(18, -34, 16, -8, 0, -6)
    ctx.quadraticCurveTo(-10, -5, -14, -14)
  })
  // Pouch
  ctx.fillStyle = CREAM
  ctx.beginPath()
  ctx.ellipse(8, -21, 5, 11, 0.2, 0, Math.PI * 2)
  ctx.fill()
  // Head and muzzle
  shape(ctx, FUR, () => {
    ctx.moveTo(4, -52)
    ctx.quadraticCurveTo(4, -64, 15, -63)
    ctx.quadraticCurveTo(22, -62, 30, -53)
    ctx.quadraticCurveTo(32, -46, 24, -46)
    ctx.quadraticCurveTo(8, -43, 4, -52)
  })
  // Near ear
  shape(ctx, FUR, () => ctx.ellipse(5, -65, 4, 10, -0.45, 0, Math.PI * 2))
  ctx.fillStyle = INK
  dot(ctx, 29, -51.5, 2.4)
  if (dizzy) {
    ctx.lineWidth = 1.8
    line(ctx, [14, -58], [19, -53])
    line(ctx, [19, -58], [14, -53])
    ctx.lineWidth = 2.5
  } else dot(ctx, 17, -55, 2)
  // Scarf
  shape(ctx, RED, () => {
    ctx.moveTo(3, -48)
    ctx.quadraticCurveTo(10, -41, 19, -43)
    ctx.lineTo(18, -37)
    ctx.quadraticCurveTo(8, -36, 0, -43)
    ctx.closePath()
  })
  // Arm
  ctx.lineWidth = 6.5
  line(ctx, [11, -31], [19, -25])
  ctx.strokeStyle = FUR
  ctx.lineWidth = 2.5
  line(ctx, [11, -31], [19, -25])
  ctx.strokeStyle = INK
  // Back leg and long foot
  shape(ctx, FUR, () => ctx.ellipse(-4, -15, 10, 12, 0.5, 0, Math.PI * 2))
  shape(ctx, FUR, () => {
    if (stretched) ctx.ellipse(0, -2, 13, 4, 0.5, 0, Math.PI * 2)
    else ctx.ellipse(5, -4, 14, 4, 0, 0, Math.PI * 2)
  })
  ctx.restore()
}
