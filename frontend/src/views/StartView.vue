<script setup>
import { ref } from 'vue'
import { answeredCount, closed, player, questions, startQuiz } from '../quiz.js'
import { go } from '../route.js'

const name = ref(player.name)
const resuming = Boolean(player.attemptId)

function start() {
  const clean = name.value.trim()
  if (!clean) return
  startQuiz(clean)
  go(`question/${Math.min(player.position, questions.value.length)}`)
}
</script>

<template>
  <section v-if="closed" class="start">
    <h1>The quiz has closed</h1>
    <p class="lede">The scores are in. See who won.</p>
    <a class="button" href="#/leaderboard">Leaderboard</a>
  </section>
  <section v-else class="start">
    <h1>Josebsters Christmas Quiz</h1>
    <p class="lede">
      {{ questions.length }} questions about Christmas and the year that was 2026.
      Submit your answers to join the leaderboard. You can change them until the quiz closes.
    </p>
    <form @submit.prevent="start">
      <label for="name">Your name for the leaderboard</label>
      <div class="row">
        <input id="name" v-model="name" maxlength="24" autocomplete="nickname" required />
        <button class="button">{{ resuming ? 'Carry on' : 'Start the quiz' }}</button>
      </div>
      <p v-if="resuming" class="note">
        You have answered {{ answeredCount }} of {{ questions.length }}. Your answers are saved on this device.
      </p>
    </form>
  </section>
</template>

<style scoped>
.start { justify-content: center; }
h1 { font-size: min(4rem, 17.5vw); line-height: 0.9; }
.lede { margin-block: 1.5rem 2rem; font-size: 1.1875rem; line-height: 1.4; }
label { display: block; margin-bottom: 0.5rem; font-weight: 600; }
.row { display: grid; gap: 0.75rem; }
input {
  width: 100%;
  padding: 0.875rem 1.25rem;
  border: 3px solid var(--ink);
  border-radius: 1.25rem;
  background: #fff;
  color: inherit;
  font: inherit;
  font-size: 1.125rem;
}
.note { margin-top: 1rem; }
</style>
