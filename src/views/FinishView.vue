<script setup>
import { computed, ref } from 'vue'
import FairyLights from '../components/FairyLights.vue'
import { answeredCount, player, questions, submitQuiz } from '../quiz.js'
import { isAnswered } from '../questions/index.js'
import { go } from '../route.js'

const missing = computed(() =>
  questions.value
    .map((q, i) => ({ ...q, number: i + 1 }))
    .filter((q) => !isAnswered(q, player.answers[q.id])),
)
const sending = ref(false)
const error = ref('')

async function submit() {
  sending.value = true
  error.value = ''
  try {
    await submitQuiz()
    go('results', { replace: true })
  } catch (e) {
    error.value = `Your answers were not sent. ${e.message} They are still saved here, so try again.`
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <section>
    <FairyLights />
    <div class="body">
      <h1>{{ missing.length ? missing.length === 1 ? 'One bulb is still out' : 'A few bulbs are still out' : 'All lit up' }}</h1>
      <p>
        You answered {{ answeredCount }} of {{ questions.length }}, {{ player.name }}.
        You can’t change your answers after you submit.
      </p>
      <ul v-if="missing.length">
        <li v-for="q in missing" :key="q.id">
          <a :href="`#/question/${q.number}`">{{ q.number }}. {{ q.prompt }}</a>
        </li>
      </ul>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div class="actions">
        <button type="button" class="button quiet" @click="go(`question/${questions.length}`)">Back</button>
        <button type="button" class="button" :disabled="sending" @click="submit">
          {{ sending ? 'Submitting…' : 'Submit' }}
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.body { display: flex; flex: 1; flex-direction: column; gap: 1.25rem; padding-top: 1rem; }
h1 { font-size: 2.75rem; line-height: 0.95; }
ul { display: grid; gap: 0.5rem; padding: 0; list-style: none; }
li a { display: block; padding: 0.875rem 1.25rem; border-radius: 1.25rem; background: #fff; }
.error { padding: 1rem 1.25rem; border: 3px solid var(--ink); border-radius: 1.25rem; background: #fff; }
</style>
