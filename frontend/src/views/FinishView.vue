<script setup>
import { computed, ref } from 'vue'
import FairyLights from '../components/FairyLights.vue'
import { answeredCount, player, questions, refresh, resetPlayer, submitQuiz, unsent } from '../quiz.js'
import { isAnswered } from '../questions/index.js'
import { go, scrollToTop } from '../route.js'

const missing = computed(() =>
  questions.value
    .map((q, i) => ({ ...q, number: i + 1 }))
    .filter((q) => !isAnswered(q, player.answers[q.id])),
)
const done = computed(() => player.submitted && !unsent.value)
const title = computed(() => {
  if (done.value) return 'You’re on the leaderboard'
  if (unsent.value) return 'Submit your changes'
  if (!missing.value.length) return 'All lit up'
  return missing.value.length === 1 ? 'One bulb is still out' : 'A few bulbs are still out'
})
const sending = ref(false)
const error = ref('')

async function submit() {
  sending.value = true
  error.value = ''
  try {
    await submitQuiz()
    scrollToTop()
  } catch (e) {
    refresh().catch(() => {}) // if the quiz has just closed, this moves the player on
    error.value = `Your answers were not sent. ${e.message} They are still saved here, so try again.`
  } finally {
    sending.value = false
  }
}

function handOver() {
  const sure = confirm(
    `Start again with a new player? ${player.name}’s answers stay in the quiz, but they can’t be changed or looked up on this phone any more.`,
  )
  if (!sure) return
  resetPlayer()
  go('')
}
</script>

<template>
  <section>
    <FairyLights />
    <div class="body">
      <h1>{{ title }}</h1>
      <p v-if="done" role="status">
        Your answers are in, {{ player.name }}. Scores are revealed when the quiz closes. Until then you can
        change any answer: tap its bulb, then submit again.
      </p>
      <p v-else>
        You answered {{ answeredCount }} of {{ questions.length }}, {{ player.name }}.
        You can change your answers and submit again until the quiz closes.
      </p>
      <h2 v-if="done && missing.length">Still to answer</h2>
      <ul v-if="missing.length">
        <li v-for="q in missing" :key="q.id">
          <a :href="`#/question/${q.number}`">{{ q.number }}. {{ q.prompt }}</a>
        </li>
      </ul>
      <button v-if="done" type="button" class="link" @click="handOver">Someone else is playing next</button>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div class="actions">
        <button type="button" class="button quiet" @click="go(`question/${questions.length}`)">Back</button>
        <a v-if="done" class="button" href="#/leaderboard">Leaderboard</a>
        <button v-else type="button" class="button" :disabled="sending" @click="submit">
          {{ sending ? 'Submitting…' : unsent ? 'Submit changes' : 'Submit' }}
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.body { display: flex; flex: 1; flex-direction: column; gap: 1.25rem; padding-top: 1rem; }
h1 { font-size: 2.75rem; line-height: 0.95; }
h2 { font-size: 1.25rem; }
.link {
  align-self: flex-start;
  padding: 0.5rem 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
}
ul { display: grid; gap: 0.5rem; padding: 0; list-style: none; }
li a { display: block; padding: 0.875rem 1.25rem; border-radius: 1.25rem; background: #fff; }
.error { padding: 1rem 1.25rem; border: 3px solid var(--ink); border-radius: 1.25rem; background: #fff; }
</style>
