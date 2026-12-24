<script setup>
import { computed, ref } from 'vue'

// `order` holds, for each slot, the index in `letters` of the letter it shows, or null.
const props = defineProps({ letters: Array, order: Array, wordLengths: Array, square: Boolean })
const emit = defineEmits(['reorder'])

const words = computed(() => {
  let at = 0
  return props.wordLengths.map((n) => Array.from({ length: n }, () => at++))
})
const root = ref(null)
const picked = ref(-1)
const drag = ref(null) // { slot, pointer, x, y, dx, dy, over }

function swap(a, b) {
  const next = [...props.order]
  ;[next[a], next[b]] = [next[b], next[a]]
  emit('reorder', next)
}

function onPointerDown(e, slot) {
  if (drag.value || e.button !== 0) return
  e.currentTarget.setPointerCapture(e.pointerId)
  drag.value = { slot, pointer: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, over: slot }
}
function onPointerMove(e) {
  const d = drag.value
  if (d?.pointer !== e.pointerId) return
  d.dx = e.clientX - d.x
  d.dy = e.clientY - d.y
  // Slots stay still while the tile inside moves, so they can be measured directly.
  const distances = [...root.value.querySelectorAll('.slot')].map((el) => {
    const r = el.getBoundingClientRect()
    return Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY)
  })
  const nearest = distances.indexOf(Math.min(...distances))
  d.over = distances[nearest] < 60 ? nearest : d.slot
}
function onPointerUp(e) {
  const d = drag.value
  if (d?.pointer !== e.pointerId) return
  drag.value = null
  if (Math.hypot(d.dx, d.dy) <= 8) return pick(d.slot)
  picked.value = -1
  if (d.over !== d.slot) swap(d.slot, d.over)
}
/** Pick one tile, then the one to swap it with. */
function pick(slot) {
  if (picked.value >= 0 && picked.value !== slot) swap(picked.value, slot)
  picked.value = picked.value < 0 ? slot : -1
}
/** Taps are handled on release, because browsers drop the click of a tap made straight after a
 *  drag. That leaves Enter and Space, whose clicks have a detail of 0. */
function onClick(e, slot) {
  if (e.detail === 0) pick(slot)
}
</script>

<template>
  <div ref="root" class="tiles" :class="{ square }">
    <div v-for="(slots, w) in words" :key="w" class="word">
      <span v-for="slot in slots" :key="slot" class="slot" :class="{ over: drag && drag.over === slot }">
        <button
          type="button"
          :class="{ held: drag?.slot === slot, picked: picked === slot, blank: !letters[order[slot]] }"
          :style="drag?.slot === slot ? { transform: `translate(${drag.dx}px, ${drag.dy}px)` } : undefined"
          :aria-label="`Word ${w + 1}, letter ${slot - slots[0] + 1}: ${letters[order[slot]] || 'blank'}`"
          :aria-pressed="picked === slot"
          @pointerdown="onPointerDown($event, slot)"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="drag = null"
          @contextmenu.prevent
          @click="onClick($event, slot)"
        >{{ letters[order[slot]] }}</button>
      </span>
    </div>
  </div>
</template>

<style scoped>
.tiles { display: flex; flex-wrap: wrap; gap: 0.75rem 1.5rem; margin-block: 0.5rem; }
.tiles { --round: 50%; }
.tiles.square { --round: 0.625rem; }
/* Long words shrink their tiles to stay on one line. */
.word { display: flex; gap: 0.375rem; max-width: 100%; }
.slot { width: 2.75rem; min-width: 0; aspect-ratio: 1; border-radius: var(--round); background: rgb(255 255 255 / 0.6); }
.slot.over { box-shadow: 0 0 0 3px var(--ink); }
button {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 3px solid var(--pink-deep);
  border-radius: var(--round);
  background: #fff;
  color: inherit;
  font: inherit;
  font-size: 1.25rem;
  font-weight: 700;
  line-height: 1;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.blank { background: transparent; }
.held { position: relative; z-index: 1; border-color: var(--ink); cursor: grabbing; }
.picked { border-color: var(--ink); background: var(--butter-deep); }
</style>
