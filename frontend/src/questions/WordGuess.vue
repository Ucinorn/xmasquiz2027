<script setup>
import { computed, nextTick, ref } from 'vue'
import { markGuess } from './wordle.js'

const SHOWN = 4

const props = defineProps({ question: { type: Object, required: true } })
const response = defineModel()

const { word, hint } = props.question
const { length } = word
const saved = response.value
const guesses = ref(Array.isArray(saved?.guesses) ? saved.guesses : [])
const count = ref(saved?.count ?? 0)
const solved = computed(() => guesses.value.at(-1)?.marks.every((m) => m === 'hit') ?? false)

const typed = ref('')
const focused = ref(false)
const field = ref(null)
const message = ref('')

function onInput() {
  const { value } = field.value
  const letters = value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, length)
  // Only write back when something was dropped: Android keyboards lose their place otherwise.
  if (letters.length !== value.length) field.value.value = letters
  typed.value = letters
  message.value = ''
}
/** Typing always happens at the end, wherever the row was tapped. */
function caretToEnd() {
  field.value.setSelectionRange(length, length)
}

async function guess() {
  if (solved.value) return
  const guessed = typed.value
  field.value.focus()
  if (guessed.length < length) {
    message.value = `Your guess needs ${length} letters.`
    return
  }
  guesses.value = [...guesses.value, { word: guessed, marks: markGuess(word, guessed) }].slice(-SHOWN)
  count.value++
  response.value = { guesses: guesses.value, count: count.value }
  typed.value = ''
  field.value.value = ''
  await nextTick()
  field.value?.scrollIntoView({ block: 'nearest' })
}

const words = { hit: 'right place', near: 'wrong place', miss: 'not in the word' }
const describe = ({ word, marks }) => [...word].map((l, i) => `${l} ${words[marks[i]]}`).join(', ')
</script>

<template>
  <div class="wordle" :style="{ '--n': length }">
    <h2>{{ hint }}</h2>
    <p>
      Guess the {{ length }}-letter word. Guess as often as you like, but only your last {{ SHOWN }} stay on screen.
    </p>
    <ul class="key">
      <li><i class="hit" />Right place</li>
      <li><i class="near" />Wrong place</li>
      <li><i class="miss" />Not in it</li>
    </ul>

    <div class="rows" role="log" aria-label="Your guesses">
      <div
        v-for="(g, i) in guesses"
        :key="count - guesses.length + i"
        class="row"
        role="img"
        :aria-label="describe(g)"
      >
        <span v-for="(mark, j) in g.marks" :key="j" :class="mark" :style="{ '--i': j }">{{ g.word[j] }}</span>
      </div>
    </div>

    <template v-if="!solved">
      <div class="row entry" :class="{ focused }">
        <span v-for="i in length" :key="i" :class="{ next: focused && i === Math.min(typed.length + 1, length) }">{{
          typed[i - 1]
        }}</span>
        <!-- The real field lies unseen over the squares, so a tap brings up the phone's own keyboard. -->
        <input
          ref="field"
          type="text"
          autocomplete="off"
          autocapitalize="characters"
          autocorrect="off"
          spellcheck="false"
          enterkeyhint="go"
          :aria-label="`Your guess, ${length} letters`"
          @input="onInput"
          @focus="(focused = true), caretToEnd()"
          @blur="focused = false"
          @click="caretToEnd"
          @keydown.enter.prevent="guess"
        />
      </div>
      <button type="button" class="button" @mousedown.prevent @click="guess">Guess</button>
    </template>
    <p role="status">
      <template v-if="message">{{ message }}</template>
      <template v-else-if="solved">You got it in {{ count }} {{ count === 1 ? 'guess' : 'guesses' }}.</template>
      <template v-else-if="count">Guesses so far: {{ count }}</template>
    </p>
  </div>
</template>

<style scoped>
.wordle { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; margin-bottom: 1.25rem; }
h2 { font-size: 1.375rem; line-height: 1.2; }
.key { display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; padding: 0; font-size: 0.9375rem; list-style: none; }
.key li { display: flex; align-items: center; gap: 0.375rem; }
.key i { width: 1.125rem; height: 1.125rem; border: 2px solid var(--ink); border-radius: 0.3125rem; }
.rows { display: grid; gap: 0.375rem; }
.row {
  position: relative;
  display: grid;
  grid-template-columns: repeat(var(--n), minmax(0, 3.25rem));
  justify-content: center;
  gap: 0.375rem;
}
.row span {
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  border: 3px solid var(--ink);
  border-radius: 0.75rem;
  background: #fff;
  font-size: min(1.5rem, 58vw / var(--n));
  font-weight: 750;
  line-height: 1;
}
.row .hit, .key .hit { background: var(--mint-deep); }
.row .near, .key .near { background: var(--butter-deep); }
.row .miss, .key .miss { background: #cfc8d6; }
.rows span { animation: turn 0.3s calc(var(--i) * 0.07s) backwards; }
@keyframes turn { from { transform: rotateX(90deg); } }
.entry .next { box-shadow: 0 0 0 3px var(--pink-deep); }
input {
  position: absolute;
  inset: 0;
  width: 100%;
  padding: 0;
  border: 0;
  opacity: 0;
  font-size: 1rem; /* any smaller and iPhones zoom in */
  cursor: text;
  scroll-margin: 1rem 0 6rem; /* room for the Guess button */
}
[role='status'] { min-height: 1.5em; text-align: center; font-weight: 600; }
</style>
