<script setup>
import { onMounted, ref, watch } from 'vue'
import { player, questions } from '../quiz.js'
import { isAnswered } from '../questions/index.js'
import { go } from '../route.js'

const props = defineProps({ current: { type: Number, default: 0 } })
const lit = (q) => isAnswered(q, player.answers[q.id])

// Keep the current bulb in the middle, so tapping one near the edge brings more into view.
const strip = ref(null)
function center(behavior) {
  const el = strip.value
  const bulb = el?.querySelector('[aria-current]') ?? el?.lastElementChild
  if (bulb) el.scrollTo({ left: bulb.offsetLeft + bulb.offsetWidth / 2 - el.clientWidth / 2, behavior })
}
onMounted(() => center('instant'))
const still = matchMedia('(prefers-reduced-motion: reduce)')
watch(() => props.current, () => center(still.matches ? 'instant' : 'smooth'), { flush: 'post' })
</script>

<template>
  <nav ref="strip" class="lights" aria-label="Questions">
    <button
      v-for="(q, i) in questions"
      :key="q.id"
      type="button"
      :class="{ lit: lit(q) }"
      :aria-current="i + 1 === current ? 'step' : undefined"
      :aria-label="`Question ${i + 1}, ${lit(q) ? 'answered' : 'not answered'}`"
      @click="go(`question/${i + 1}`)"
    >
      <svg viewBox="0 0 20 30" aria-hidden="true">
        <rect x="6.5" y="0" width="7" height="7" rx="1.5" fill="var(--ink)" />
        <path class="glass" d="M10 28C4 23 2.5 18 2.5 14a7.5 7.5 0 0 1 15 0c0 4-1.5 9-7.5 14Z" />
      </svg>
    </button>
  </nav>
</template>

<style scoped>
.lights {
  position: relative;
  display: flex;
  flex: none;
  margin-inline: -1.25rem;
  padding-inline: 1.25rem;
  overflow: auto hidden;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
}
.lights::-webkit-scrollbar { display: none; }
button {
  position: relative;
  flex: 1 0 3rem;
  height: 3.75rem;
  padding: 0;
  border: 0;
  background: none;
  touch-action: manipulation;
  cursor: pointer;
}
/* Each bulb hangs from the low point of its own loop of wire. */
button::before {
  content: '';
  position: absolute;
  inset: 0 0 auto;
  height: 14px;
  border-bottom: 3px solid var(--ink);
  border-radius: 0 0 50% 50% / 0 0 100% 100%;
}
svg {
  position: absolute;
  top: 12px;
  left: 50%;
  width: 22px;
  translate: -50%;
  transform-origin: 50% 0;
  transition: scale 0.2s;
}
.glass { fill: #fff; stroke: var(--ink); stroke-width: 2; transition: fill 0.25s; }
button:nth-child(5n + 1) { --c: var(--pink-deep); }
button:nth-child(5n + 2) { --c: var(--butter-deep); }
button:nth-child(5n + 3) { --c: var(--mint-deep); }
button:nth-child(5n + 4) { --c: var(--sky-deep); }
button:nth-child(5n) { --c: var(--lilac-deep); }
.lit .glass { fill: var(--c); }
[aria-current] svg { scale: 1.45; }
button:focus-visible { outline: 3px solid var(--ink); outline-offset: -3px; border-radius: 0.5rem; }
</style>
