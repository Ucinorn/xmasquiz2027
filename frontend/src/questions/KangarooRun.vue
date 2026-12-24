<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import LetterTiles from './LetterTiles.vue'
import { draw } from './runner/draw.js'
import { createGame, HEIGHT } from './runner/game.js'

const props = defineProps({ question: { type: Object, required: true } })
const response = defineModel()

const { letters, wordLengths } = props.question
const saved = response.value?.tiles
const usable = saved?.length === letters.length && saved.every((t) => t === null || t in letters)
const tiles = ref(usable ? [...saved] : letters.map(() => null))
let moved = usable && Boolean(response.value.moved)
const left = computed(() => tiles.value.filter((t) => t === null).length)
const save = () => (response.value = { tiles: [...tiles.value], moved })

function collect(letter) {
  tiles.value[tiles.value.indexOf(null)] = letter
  save()
}
function rearrange(next) {
  tiles.value = next
  moved = true
  save()
}

const canvas = ref(null)
const state = ref('ready')
const message = computed(
  () =>
    ({
      ready: left.value < letters.length ? 'Tap to keep hopping' : 'Tap to start, then tap to jump',
      hit: 'Bonk! Tap to try again',
      won: 'You got every letter!',
    })[state.value],
)

let game, ctx, frame, last, watcher
function resize() {
  const { clientWidth } = canvas.value
  const sharpness = Math.min(devicePixelRatio || 1, 3)
  canvas.value.width = clientWidth * sharpness
  canvas.value.height = HEIGHT * sharpness
  ctx.setTransform(sharpness, 0, 0, sharpness, 0, 0)
  game.width = clientWidth
}
function tick(now) {
  game.step((now - (last ?? now)) / 1000)
  last = now
  draw(ctx, game, letters, now / 1000)
  state.value = game.state
  frame = requestAnimationFrame(tick)
}
const pauseIfHidden = () => document.hidden && game.pause()

onMounted(() => {
  ctx = canvas.value.getContext('2d')
  game = createGame({
    width: canvas.value.clientWidth,
    count: letters.length,
    owned: tiles.value.filter((t) => t !== null),
    onCollect: collect,
  })
  watcher = new ResizeObserver(resize)
  watcher.observe(canvas.value)
  document.addEventListener('visibilitychange', pauseIfHidden)
  resize()
  frame = requestAnimationFrame(tick)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  watcher.disconnect()
  document.removeEventListener('visibilitychange', pauseIfHidden)
})

const play = ref(null)
function press() {
  // On short phones, make sure the ground is not behind the buttons.
  if (game.state !== 'running') play.value.scrollIntoView({ block: 'nearest' })
  game.press()
}
function onKeydown(e) {
  if (![' ', 'ArrowUp', 'Enter'].includes(e.key)) return
  e.preventDefault()
  if (!e.repeat) press()
}
</script>

<template>
  <div class="run">
    <button
      ref="play"
      type="button"
      class="play"
      aria-label="Kangaroo game. Press space to start, and to jump over snowmen."
      @pointerdown="press"
      @contextmenu.prevent
      @keydown="onKeydown"
    >
      <canvas ref="canvas" :style="{ height: `${HEIGHT}px` }" />
      <span v-if="message" class="message">{{ message }}</span>
    </button>
    <p class="sr-only" aria-live="polite">{{ letters.length - left }} of {{ letters.length }} letters collected</p>

    <h2>{{ question.finalClue }}</h2>
    <LetterTiles square :letters="letters" :order="tiles" :word-lengths="wordLengths" @reorder="rearrange" />
    <p v-if="left">Jump over the snowmen to collect {{ left === 1 ? 'the last letter' : `${left} ${left < letters.length ? 'more ' : ''}letters` }}.</p>
    <p v-else>Drag the letters to spell the answer, or tap two to swap them.</p>
  </div>
</template>

<style scoped>
.run { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
/* Runs edge to edge, so there is more time to see a snowman coming. */
.play {
  position: relative;
  display: block;
  margin-inline: -1.25rem;
  padding: 0;
  border: 0;
  background: var(--sky);
  color: inherit;
  font: inherit;
  cursor: pointer;
  touch-action: none;
  scroll-margin-bottom: 8.5rem;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
}
.play:focus-visible { outline-offset: -3px; }
canvas { display: block; width: 100%; }
.message {
  position: absolute;
  top: 1rem;
  left: 50%;
  width: max-content;
  max-width: calc(100% - 2.5rem);
  padding: 0.5rem 1rem;
  border-radius: 1rem;
  background: var(--ink);
  color: #fff;
  font-weight: 600;
  line-height: 1.3;
  translate: -50%;
}
h2 { font-size: 1.375rem; line-height: 1.2; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
