<script setup>
import { computed, nextTick, ref } from 'vue'

const props = defineProps({ question: { type: Object, required: true } })
const response = defineModel()

const ROW = 58 // pixels from the top of one row to the top of the next; matches the CSS
const { options } = props.question
const usable = response.value?.length === options.length && options.every((o) => response.value.includes(o))
const order = ref([...(usable ? response.value : options)])
const rows = ref(null)
const drag = ref(null) // { from, startY, dy }
const announcement = ref('')

const target = computed(() => {
  if (!drag.value) return -1
  const { from, dy } = drag.value
  return Math.min(Math.max(from + Math.round(dy / ROW), 0), order.value.length - 1)
})

function move(from, to) {
  if (to === from || to < 0 || to >= order.value.length) return
  const next = [...order.value]
  next.splice(to, 0, ...next.splice(from, 1))
  order.value = next
  response.value = next
  announcement.value = `${next[to]} is now number ${to + 1}`
}

function onPointerDown(e, i) {
  if (drag.value || e.button !== 0) return
  // Fingers drag by the handle only, so that swiping the rest of a row still scrolls the page.
  if (e.pointerType !== 'mouse' && !e.target.closest('.handle')) return
  e.currentTarget.setPointerCapture(e.pointerId)
  drag.value = { from: i, startY: e.clientY, dy: 0, pointer: e.pointerId }
}
function onPointerMove(e) {
  if (drag.value?.pointer === e.pointerId) drag.value.dy = e.clientY - drag.value.startY
}
function onPointerUp(e) {
  if (drag.value?.pointer !== e.pointerId) return
  const { from } = drag.value
  const to = target.value
  drag.value = null
  move(from, to)
}

async function onKey(i, by) {
  const item = order.value[i]
  move(i, i + by)
  await nextTick()
  rows.value.children[order.value.indexOf(item)].focus()
}

/** While dragging, the other rows slide aside to show where this one will land. */
function offset(i) {
  if (!drag.value) return
  const { from, dy } = drag.value
  if (i === from) return { transform: `translateY(${dy}px)` }
  if (from < i && i <= target.value) return { transform: `translateY(${-ROW}px)` }
  if (target.value <= i && i < from) return { transform: `translateY(${ROW}px)` }
}
</script>

<template>
  <div>
    <p class="hint">Drag the handles to change the order.</p>
    <p v-if="question.top" class="end">{{ question.top }}</p>
    <div class="order">
      <div class="numbers" aria-hidden="true">
        <b v-for="n in order.length" :key="n">{{ n }}</b>
      </div>
      <div ref="rows" class="rows" :class="{ sorting: drag }" role="group" aria-labelledby="prompt">
        <button
          v-for="(item, i) in order"
          :key="item"
          type="button"
          :class="{ held: drag?.from === i }"
          :style="[{ '--tint': `var(--${['pink', 'butter', 'mint', 'sky', 'peach'][question.options.indexOf(item) % 5]})` }, offset(i)]"
          :aria-label="`${item}, number ${i + 1} of ${order.length}. Use the up and down arrow keys to move it.`"
          @pointerdown="onPointerDown($event, i)"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="drag = null"
          @contextmenu.prevent
          @keydown.up.prevent="onKey(i, -1)"
          @keydown.down.prevent="onKey(i, 1)"
        >
          {{ item }}
          <span class="handle" aria-hidden="true">
            <svg viewBox="0 0 20 14" width="22">
              <path d="M1 2h18M1 7h18M1 12h18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
            </svg>
          </span>
        </button>
      </div>
    </div>
    <p v-if="question.bottom" class="end">{{ question.bottom }}</p>
    <p class="sr-only" aria-live="polite">{{ announcement }}</p>
  </div>
</template>

<style scoped>
.end { font-weight: 600; }
.order { display: flex; gap: 0.75rem; margin-block: 8px; }
.numbers, .rows { display: grid; grid-auto-rows: 52px; gap: 6px; }
.numbers b { display: grid; place-items: center; width: 1.5rem; font-size: 1.375rem; }
.rows { flex: 1; min-width: 0; }
button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0 0 0 1.125rem;
  border: 3px solid transparent;
  border-radius: 1.25rem;
  background: var(--tint);
  color: inherit;
  font: inherit;
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.15;
  text-align: left;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
/* A wide target for thumbs, reaching the edge of the row. */
.handle {
  display: grid;
  flex: none;
  place-items: center;
  align-self: stretch;
  width: 4.5rem;
  touch-action: none;
}
.sorting button { transition: transform 0.15s; }
.sorting .held {
  position: relative;
  z-index: 1;
  border-color: var(--ink);
  cursor: grabbing;
  transition: none;
}
.hint { margin-bottom: 0.75rem; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
