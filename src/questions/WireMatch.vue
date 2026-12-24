<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'

const props = defineProps({ question: { type: Object, required: true } })
const response = defineModel()

// Sizes in pixels, matching the CSS, so wires can be drawn without measuring anything.
const ROW = 58 // top of one item to the top of the next
const ITEM = 50
const GAP = 60 // between the columns
const COLOURS = ['pink', 'butter', 'mint', 'sky', 'lilac', 'peach']

const { left, right } = props.question
const saved = response.value
const links = ref(
  left.map((_, i) => {
    const at = right.indexOf(saved?.[i])
    return at < 0 ? null : at
  }),
) // for each item on the left, the index of its partner on the right, or null
const gutter = ref(null)
const drag = ref(null) // { side, index, pointer, startX, startY, x, y, over, moved }
const picked = ref(null) // { side, index } while joining by taps
const announcement = ref('')

const columns = [
  { side: 'left', items: left },
  { side: 'right', items: right },
]
const partner = (side, i) => {
  const at = side === 'left' ? links.value[i] : links.value.indexOf(i)
  return at === null || at < 0 ? null : at
}
const colourOf = (leftIndex) => COLOURS[leftIndex % COLOURS.length]
/** The left-hand item whose wire reaches this one, which decides its colour. */
const wireOf = (side, i) => (side === 'left' ? (partner(side, i) === null ? null : i) : partner(side, i))
const plugY = (i) => i * ROW + ITEM / 2

function save() {
  response.value = links.value.map((r) => (r === null ? null : right[r]))
}
function connect(a, b) {
  const [l, r] = a.side === 'left' ? [a.index, b.index] : [b.index, a.index]
  // Each plug takes one wire, so whatever was on either end comes out.
  links.value = links.value.map((old, i) => (i === l ? r : old === r ? null : old))
  announcement.value = `${left[l]} connected to ${right[r]}`
  save()
}
function unplug({ side, index }) {
  const l = side === 'left' ? index : links.value.indexOf(index)
  if (l < 0 || links.value[l] === null) return
  links.value[l] = null
  announcement.value = `${left[l]} disconnected`
  save()
}

function onPointerDown(e, side, index) {
  if (drag.value || e.button !== 0) return
  e.currentTarget.setPointerCapture(e.pointerId)
  drag.value = { side, index, pointer: e.pointerId, startX: e.clientX, startY: e.clientY, x: 0, y: 0, over: null, moved: false }
  frame = requestAnimationFrame(scrollAtEdges)
}
function onPointerMove(e) {
  const d = drag.value
  if (d?.pointer !== e.pointerId) return
  if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 8) d.moved = true
  finger = { x: e.clientX, y: e.clientY }
  follow()
}
function follow() {
  const d = drag.value
  const box = gutter.value.getBoundingClientRect()
  d.x = finger.x - box.left
  d.y = finger.y - box.top
  // Past the middle of the gap, the wire snaps to the nearest item on the other side.
  const across = d.side === 'left' ? d.x > GAP / 2 : d.x < GAP / 2
  const row = Math.round((d.y - ITEM / 2) / ROW)
  d.over = across && row >= 0 && row < left.length ? row : null
}

/** On short phones, holding a wire near the top or bottom brings the hidden rows into view. */
let finger, frame
function scrollAtEdges() {
  if (!drag.value) return
  if (drag.value.moved) {
    const screen = document.getElementById('app')
    const bottom = document.querySelector('.actions').getBoundingClientRect().top
    const by = finger.y > bottom - 30 ? 5 : finger.y < screen.getBoundingClientRect().top + 50 ? -5 : 0
    if (by) {
      screen.scrollBy(0, by)
      follow()
    }
  }
  frame = requestAnimationFrame(scrollAtEdges)
}
onBeforeUnmount(() => cancelAnimationFrame(frame))

function onPointerUp(e) {
  const d = drag.value
  if (d?.pointer !== e.pointerId) return
  drag.value = null
  if (!d.moved) return pick(d.side, d.index)
  picked.value = null
  if (d.over !== null) connect(d, { side: d.side === 'left' ? 'right' : 'left', index: d.over })
  else unplug(d)
}
/** Tapping one item and then one opposite joins them too. */
function pick(side, index) {
  const first = picked.value
  if (first && first.side !== side) {
    connect(first, { side, index })
    picked.value = null
  } else picked.value = first?.index === index ? null : { side, index }
}
/** Taps are handled on release. That leaves Enter and Space, whose clicks have a detail of 0. */
function onClick(e, side, index) {
  if (e.detail === 0) pick(side, index)
}

const path = (x1, y1, x2, y2) => {
  const mid = (x1 + x2) / 2
  return `M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`
}
const wires = computed(() => {
  const d = drag.value?.moved ? drag.value : null
  const lifted = d && (d.side === 'left' ? d.index : links.value.indexOf(d.index))
  const list = links.value.flatMap((r, l) =>
    r === null || l === lifted ? [] : [{ key: l, colour: colourOf(l), d: path(0, plugY(l), GAP, plugY(r)) }],
  )
  if (d) {
    const far = d.side === 'left' ? GAP : 0
    const end = d.over === null ? [d.x, d.y] : [far, plugY(d.over)]
    const l = d.side === 'left' ? d.index : (d.over ?? lifted)
    list.push({
      key: 'held',
      colour: l >= 0 ? colourOf(l) : 'lilac',
      d: path(GAP - far, plugY(d.index), ...end),
      end,
    })
  }
  return list
})
const isPicked = (side, i) => picked.value?.side === side && picked.value.index === i
const isTarget = (side, i) => drag.value?.moved && drag.value.side !== side && drag.value.over === i

function label(side, i) {
  const at = partner(side, i)
  const other = side === 'left' ? right : left
  return `${columns[side === 'left' ? 0 : 1].items[i]}, ${at === null ? 'not connected' : `connected to ${other[at]}`}`
}
</script>

<template>
  <div>
    <p class="hint">Drag a wire across, or tap both ends.</p>
    <div class="board" :style="{ '--count': left.length }">
      <div v-for="{ side, items } in columns" :key="side" :class="side">
        <button
          v-for="(item, i) in items"
          :key="item"
          type="button"
          :class="{ picked: isPicked(side, i), target: isTarget(side, i) }"
          :style="wireOf(side, i) === null ? undefined : { background: `var(--${colourOf(wireOf(side, i))})` }"
          :aria-label="label(side, i)"
          :aria-pressed="isPicked(side, i)"
          @pointerdown="onPointerDown($event, side, i)"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="drag = null"
          @contextmenu.prevent
          @click="onClick($event, side, i)"
        >
          {{ item }}<i aria-hidden="true" />
        </button>
      </div>
      <svg ref="gutter" :width="GAP" :height="left.length * ROW" aria-hidden="true">
        <g v-for="w in wires" :key="w.key">
          <path :d="w.d" stroke="var(--ink)" stroke-width="11" />
          <path :d="w.d" :stroke="`var(--${w.colour}-deep)`" stroke-width="5.5" />
          <circle v-if="w.end" :cx="w.end[0]" :cy="w.end[1]" r="9" fill="var(--ink)" />
        </g>
      </svg>
    </div>
    <p class="sr-only" aria-live="polite">{{ announcement }}</p>
  </div>
</template>

<style scoped>
.hint { margin-bottom: 0.75rem; }
.board {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  column-gap: 60px;
}
.left, .right { display: grid; grid-template-columns: minmax(0, 1fr); grid-auto-rows: 50px; gap: 8px; }
button {
  position: relative;
  padding: 0 0.625rem;
  border: 3px solid var(--ink);
  border-radius: 1rem;
  background: #fff;
  color: inherit;
  font: inherit;
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.15;
  text-align: left;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
/* Sockets face the gap, where the wires plug in. */
i {
  position: absolute;
  top: 50%;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--ink);
  translate: 0 -50%;
}
.left i { right: -12px; }
.right i { left: -12px; }
.picked, .target { box-shadow: 0 0 0 3px var(--ink); }
svg {
  position: absolute;
  top: 0;
  left: calc(50% - 30px);
  z-index: 1;
  overflow: visible;
  pointer-events: none;
}
path { fill: none; stroke-linecap: round; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
