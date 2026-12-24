<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { plural } from '../points.js'

const props = defineProps({ question: { type: Object, required: true } })
const response = defineModel()

const GAP = 10 // pixels between neighbouring numbers
const { min, max } = props.question.range
const start = Math.round((min + max) / 2)
const numbers = Array.from({ length: max - min + 1 }, (_, i) => min + i)

const scale = ref(null)
const answered = computed(() => Number.isInteger(response.value))
// Kept here because the model only updates after the parent re-renders, too late for fast input.
const shown = ref(answered.value ? response.value : start)
const choose = (n) => (response.value = shown.value = n)

const clamp = (n) => Math.min(Math.max(n, min), max)
const place = (n) => (scale.value.scrollLeft = (n - min) * GAP)

onMounted(() => place(shown.value))
onBeforeUnmount(() => clearTimeout(settling))

// Touch swipes are native scrolling, so they keep the phone's own momentum.
let held = false
let settling
function onScroll() {
  const n = clamp(Math.round(scale.value.scrollLeft / GAP) + min)
  if (n !== shown.value) choose(n)
  settle()
}
/** Once the scale stops, line the pointer up with the nearest number. */
function settle() {
  clearTimeout(settling)
  settling = setTimeout(() => !held && place(shown.value), 150)
}
function release() {
  held = false
  settle()
}

// A mouse cannot swipe a scroll area, so on a computer it drags instead.
let drag = null
function onPointerDown(e) {
  if (e.pointerType !== 'mouse') return
  drag = { x: e.clientX, left: scale.value.scrollLeft }
  held = true
  scale.value.setPointerCapture(e.pointerId)
}
function onPointerMove(e) {
  if (drag) scale.value.scrollLeft = drag.left + drag.x - e.clientX
}
function onPointerEnd() {
  if (!drag) return
  drag = null
  release()
}

/** Tapping without swiping accepts the number under the pointer. */
const accept = () => choose(shown.value)

function onKeydown(e) {
  const moves = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }
  const to = { Home: min, End: max }[e.key] ?? (moves[e.key] && shown.value + moves[e.key])
  if (to === undefined) return
  e.preventDefault()
  choose(clamp(to))
  place(shown.value)
}
</script>

<template>
  <div class="range">
    <output class="value" :class="{ waiting: !answered }" aria-hidden="true">{{ shown }}</output>
    <div class="window">
      <div
        ref="scale"
        class="scale"
        role="slider"
        tabindex="0"
        aria-labelledby="prompt"
        :aria-valuemin="min"
        :aria-valuemax="max"
        :aria-valuenow="shown"
        :aria-valuetext="answered ? String(shown) : `${shown}, not chosen yet`"
        @scroll.passive="onScroll"
        @touchstart.passive="held = true"
        @touchend.passive="release"
        @touchcancel.passive="release"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerEnd"
        @pointercancel="onPointerEnd"
        @click="accept"
        @keydown="onKeydown"
      >
        <div class="tape">
          <div class="ticks" :style="{ width: `${(max - min) * GAP}px` }">
            <span
              v-for="n in numbers"
              :key="n"
              :class="{ ten: n % 10 === 0, five: n % 5 === 0 }"
              :style="{ left: `${(n - min) * GAP}px` }"
            ><b v-if="n % 10 === 0">{{ n }}</b></span>
          </div>
        </div>
      </div>
      <div class="pointer" aria-hidden="true" />
    </div>
    <p>
      Swipe the scale left or right, from {{ min }} to {{ max }}.
      <template v-if="question.exactPoints > question.points">
        Within {{ question.tolerance }} scores {{ plural(question.points) }}. The exact number scores {{ question.exactPoints }}.
      </template>
      <template v-else-if="question.tolerance">Within {{ question.tolerance }} counts as correct.</template>
    </p>
  </div>
</template>

<style scoped>
/* minmax(0, …) stops the long tape from stretching the page. */
.range { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; text-align: center; }
.value { font-size: 5.5rem; font-weight: 750; line-height: 1; letter-spacing: -0.04em; font-variant-numeric: tabular-nums; }
.waiting { opacity: 0.35; }

/* Runs edge to edge so there is as much room to swipe as possible. */
.window { position: relative; margin-inline: -1.25rem; }
.scale {
  overflow: auto hidden;
  overscroll-behavior-x: contain;
  touch-action: pan-x;
  scrollbar-width: none;
  background: var(--butter);
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
}
.scale::-webkit-scrollbar { display: none; }
.scale:active { cursor: grabbing; }
.scale:focus-visible { outline-offset: -3px; }
.tape { display: flex; height: 8.5rem; }
/* Half a screen of space at each end lets the first and last numbers reach the pointer. */
.tape::before, .tape::after { content: ''; flex: none; width: 50%; }
.ticks { position: relative; flex: none; }
.ticks span {
  position: absolute;
  bottom: 0;
  width: 2px;
  height: 1.5rem;
  margin-left: -1px;
  background: var(--ink);
  opacity: 0.45;
}
.ticks .five { height: 2.25rem; opacity: 0.7; }
.ticks .ten { width: 3px; height: 3.25rem; margin-left: -1.5px; opacity: 1; }
.ticks b { position: absolute; bottom: 3.5rem; left: 50%; font-size: 1.125rem; translate: -50%; }
.pointer {
  position: absolute;
  inset: -0.5rem auto 0 50%;
  width: 6px;
  border-radius: 3px 3px 0 0;
  background: var(--pink-deep);
  box-shadow: 0 0 0 3px var(--ink);
  translate: -50%;
  clip-path: inset(-3px -3px 0);
  pointer-events: none;
}
</style>
