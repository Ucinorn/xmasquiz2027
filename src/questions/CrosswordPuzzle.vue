<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import LetterTiles from './LetterTiles.vue'

const props = defineProps({ question: { type: Object, required: true } })
const response = defineModel()

const { width, open, circled, entries } = props.question
const numbers = new Map(entries.map((e) => [e.cells[0], e.number]))
const clueLists = ['across', 'down'].map((direction) => ({
  direction,
  entries: entries.filter((e) => e.direction === direction),
}))

const saved = response.value
const letters = ref(open.map((_, i) => saved?.letters?.[i] ?? ''))
const savedOrder = saved?.order
const order = ref(
  savedOrder?.length === circled.length && circled.every((c) => savedOrder.includes(c)) ? savedOrder : null,
)
const save = () => (response.value = { letters: [...letters.value], order: order.value })

function rearrange(next) {
  order.value = next
  save()
}

// The selected square, and which of its words is being filled in.
const cell = ref(-1)
const entry = ref(null)
const board = ref(null)
const field = ref(null)
const dock = ref(null)
const reach = computed(() => new Set(entry.value?.cells))
const entriesAt = (i) => entries.filter((e) => e.cells.includes(i))
let last = [entries[0].cells[0], entries[0]]

async function select(i, word) {
  const opening = !entry.value
  cell.value = i
  entry.value = word
  last = [i, word]
  // iPhones only open the keyboard if the field is focused during the tap itself, so don't wait first.
  field.value.focus({ preventScroll: true })
  await nextTick()
  if (opening) board.value?.scrollIntoView({ block: 'start' })
  reveal()
}
/** Tapping the selected square again switches between its across and down words. */
function tap(i) {
  const words = entriesAt(i)
  const at = words.indexOf(entry.value)
  if (i === cell.value && at >= 0) select(i, words[(at + 1) % words.length])
  else select(i, at >= 0 ? entry.value : words[0])
}
function openEntry(e) {
  select(e.cells.find((c) => !letters.value[c]) ?? e.cells[0], e)
}
function step(by) {
  openEntry(entries[(entries.indexOf(entry.value) + by + entries.length) % entries.length])
}
function close() {
  cell.value = -1
  entry.value = null
}

// iPhones draw the keyboard over the page instead of shrinking it, so lift the clue bar by the overlap.
const covered = ref(0)
const view = window.visualViewport
let size = null
function onViewResize() {
  if (view.scale > 1.01) return
  // Android's back button hides the keyboard but leaves the field focused, and it would not reopen.
  if (entry.value && size?.width === view.width && view.height - size.height > 150) field.value.blur()
  size = { width: view.width, height: view.height }
  onViewMove()
}
async function onViewMove() {
  if (view.scale > 1.01 || !board.value) return
  const app = board.value.closest('#app').getBoundingClientRect()
  covered.value = Math.max(0, Math.round(app.bottom - view.offsetTop - view.height))
  await nextTick()
  reveal()
}
/** Scroll just enough to keep the selected square between the top of the screen and the clue bar. */
function reveal() {
  if (!entry.value || !dock.value) return
  const app = board.value.closest('#app')
  const square = board.value.querySelector(`[data-cell="${cell.value}"]`).getBoundingClientRect()
  const top = Math.max(app.getBoundingClientRect().top, view?.offsetTop ?? 0) + 8
  const bottom = dock.value.getBoundingClientRect().top - 8
  if (square.bottom > bottom) app.scrollTop += square.bottom - bottom
  else if (square.top < top) app.scrollTop -= top - square.top
}
onMounted(() => {
  if (!view) return
  size = { width: view.width, height: view.height }
  view.addEventListener('resize', onViewResize)
  view.addEventListener('scroll', onViewMove)
})
onBeforeUnmount(() => {
  view?.removeEventListener('resize', onViewResize)
  view?.removeEventListener('scroll', onViewMove)
})

function type(letter) {
  letters.value[cell.value] = letter
  save()
  const next = entry.value.cells[entry.value.cells.indexOf(cell.value) + 1]
  if (next !== undefined) select(next, entry.value)
}
function erase() {
  if (!letters.value[cell.value]) {
    const previous = entry.value.cells[entry.value.cells.indexOf(cell.value) - 1]
    if (previous === undefined) return
    select(previous, entry.value)
  }
  letters.value[cell.value] = ''
  save()
}

// The field always holds one space, so that Delete has something to remove and reports it.
// Android keyboards don't say which key was pressed, so letters are read from the field instead.
const HOLD = ' '
function onFocus() {
  field.value.value = HOLD
  if (!entry.value) select(...last)
}
function onInput() {
  const typed = field.value.value
  field.value.value = HOLD
  if (typed.length < HOLD.length) return erase()
  const letter = typed.match(/[a-z]/gi)?.at(-1)
  if (letter) type(letter.toUpperCase())
}

function onKeydown(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || !entry.value) return
  const i = cell.value
  const beside = { ArrowLeft: i % width ? i - 1 : -1, ArrowRight: (i + 1) % width ? i + 1 : -1, ArrowUp: i - width, ArrowDown: i + width }
  if (e.key === 'Escape') field.value.blur()
  else if (e.key === 'Enter') step(1)
  else if (e.key === ' ') tap(i)
  else if (e.key in beside) {
    const to = beside[e.key]
    const way = e.key === 'ArrowLeft' || e.key === 'ArrowRight' ? 'across' : 'down'
    if (open[to]) select(to, entriesAt(to).find((w) => w.direction === way) ?? entriesAt(to)[0])
  } else return
  e.preventDefault()
}

function describeCell(i) {
  const where = entriesAt(i).map((e) => `${e.number} ${e.direction}, letter ${e.cells.indexOf(i) + 1}`)
  return `${where.join('; ')}; ${letters.value[i] || 'blank'}${circled.includes(i) ? '; circled' : ''}`
}
</script>

<template>
  <div class="crossword">
    <div ref="board" class="board" :style="{ '--columns': width }" role="group" aria-label="Crossword" @mousedown.prevent>
      <template v-for="(isOpen, i) in open" :key="i">
        <button
          v-if="isOpen"
          type="button"
          :data-cell="i"
          :class="{ circled: circled.includes(i), inWord: reach.has(i), here: i === cell }"
          tabindex="-1"
          :aria-label="describeCell(i)"
          @click="tap(i)"
        >
          <small v-if="numbers.has(i)">{{ numbers.get(i) }}</small>{{ letters[i] }}
        </button>
        <span v-else />
      </template>
      <!-- An invisible field over the selected square, which brings up the phone's own keyboard. -->
      <input
        ref="field"
        type="text"
        autocomplete="off"
        autocapitalize="characters"
        autocorrect="off"
        spellcheck="false"
        enterkeyhint="next"
        :aria-label="cell < 0 ? 'Crossword letter' : describeCell(cell)"
        :style="{ gridColumn: (Math.max(cell, 0) % width) + 1, gridRow: Math.floor(Math.max(cell, 0) / width) + 1 }"
        @focus="onFocus"
        @blur="close"
        @input="onInput"
        @keydown="onKeydown"
      />
    </div>

    <p v-if="!entry">Tap a square to see its clue.</p>

    <section v-for="list in clueLists" :key="list.direction" class="clues" @mousedown.prevent>
      <h2>{{ list.direction === 'across' ? 'Across' : 'Down' }}</h2>
      <button v-for="e in list.entries" :key="e.number" type="button" @click="openEntry(e)">
        <b>{{ e.number }}</b>{{ e.clue }} ({{ e.cells.length }})
      </button>
    </section>

    <section>
      <h2>{{ question.finalClue }}</h2>
      <p>Fill the circled squares, then drag the letters to spell the answer. You can also tap two to swap them.</p>
      <LetterTiles
        :letters="letters"
        :order="order ?? circled"
        :word-lengths="question.wordLengths"
        @reorder="rearrange"
      />
    </section>

    <div v-if="entry" ref="dock" class="dock" :class="{ lifted: covered }" :style="{ bottom: `${covered}px` }" @mousedown.prevent>
      <button type="button" aria-label="Previous clue" @click="step(-1)">‹</button>
      <p aria-live="polite">
        <b>{{ entry.number }} {{ entry.direction }}</b> {{ entry.clue }} ({{ entry.cells.length }})
      </p>
      <button type="button" aria-label="Next clue" @click="step(1)">›</button>
    </div>
  </div>
</template>

<style scoped>
.crossword { display: flex; flex: 1; flex-direction: column; gap: 1rem; }
button {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  touch-action: manipulation;
  cursor: pointer;
}
.board {
  position: relative;
  display: grid;
  grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
  gap: 3px;
  scroll-margin-top: 0.75rem;
}
.board button, .board span { aspect-ratio: 1; }
.board button {
  position: relative;
  display: grid;
  place-items: center;
  border-radius: 0.375rem;
  background: #fff;
  font-size: 1.1875rem;
  font-weight: 700;
  line-height: 1;
}
.board small { position: absolute; z-index: 1; top: 2px; left: 2px; padding: 0 1px; border-radius: 3px; background: inherit; font-size: 0.5625rem; font-weight: 600; }
.board .inWord { background: var(--butter); }
.board .here { background: var(--butter-deep); box-shadow: 0 0 0 3px var(--ink); z-index: 1; }
.board input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  opacity: 0;
  font-size: 1rem; /* any smaller and iPhones zoom in */
  pointer-events: none;
}
.circled::after {
  content: '';
  position: absolute;
  inset: 2px;
  border: 2px solid var(--pink-deep);
  border-radius: 50%;
}
.here.circled::after { border-color: var(--ink); }
section { display: grid; gap: 0.5rem; }
h2 { font-size: 1.375rem; line-height: 1.2; }
.clues button { display: flex; gap: 0.625rem; min-height: 2.75rem; align-items: center; text-align: left; }
.clues b { flex: none; width: 1.25rem; }

.dock {
  position: sticky;
  bottom: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  min-height: 3.5rem;
  margin: auto -1.25rem -1.25rem;
  padding: 0.25rem 0.375rem calc(0.25rem + env(safe-area-inset-bottom));
  background: var(--ink);
  color: #fff;
}
.dock.lifted { padding-bottom: 0.25rem; }
.dock p { flex: 1; font-size: 1rem; line-height: 1.25; text-align: center; }
.dock b { text-transform: capitalize; }
.dock button { flex: none; width: 2.75rem; height: 2.75rem; font-size: 1.75rem; line-height: 1; }
.dock button:focus-visible { outline-color: var(--butter); outline-offset: -3px; }
</style>
