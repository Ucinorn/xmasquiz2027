<script setup>
import { onMounted, ref } from 'vue'
import { board, refresh, result } from '../quiz.js'
import { plural } from '../points.js'

const failed = ref(false)
async function load() {
  failed.value = false
  try {
    await refresh()
  } catch {
    failed.value = true
  }
}
onMounted(load)
</script>

<template>
  <section v-if="!result" class="results">
    <div v-if="failed" role="alert">
      <p class="lede">The quiz has closed, but your score didn’t load.</p>
      <button type="button" class="button" @click="load">Try again</button>
    </div>
    <p v-else>Adding up your score…</p>
  </section>
  <section v-else-if="!result.submitted" class="results">
    <h1>The quiz has closed</h1>
    <p class="lede">Your answers weren’t submitted in time, so they don’t have a score.</p>
    <div class="actions"><a class="button" href="#/leaderboard">Leaderboard</a></div>
  </section>
  <section v-else class="results">
    <h1>{{ result.score }} out of {{ result.maxScore }} points</h1>
    <p class="lede">
      The quiz has closed. Nice one, {{ result.name }}: you finished number {{ result.rank }}<template v-if="board"> of {{ board.players }}</template>.
    </p>
    <h2>Your answers</h2>
    <ol>
      <li v-for="r in result.review" :key="r.id" :class="{ right: r.points === r.maxPoints, partly: r.points > 0 && r.points < r.maxPoints }">
        <h3>{{ r.prompt }}</h3>
        <p class="points">{{ r.points }} of {{ plural(r.maxPoints) }}<template v-if="r.points !== r.autoPoints">, changed by the quizmaster</template></p>
        <p v-if="r.points === r.maxPoints && r.yours === r.correct"><strong>Correct:</strong> {{ r.correct }}</p>
        <template v-else>
          <p><strong>You said:</strong> {{ r.yours ?? 'nothing' }}</p>
          <p><strong>Answer:</strong> {{ r.correct }}</p>
        </template>
        <p v-if="r.fact">{{ r.fact }}</p>
      </li>
    </ol>
    <div class="actions">
      <a class="button" href="#/leaderboard">Leaderboard</a>
    </div>
  </section>
</template>

<style scoped>
.results { padding-top: 1.5rem; }
h1 { font-size: 3.75rem; line-height: 0.9; }
.lede { margin-block: 1.25rem; font-size: 1.1875rem; }
h2 { margin: 2rem 0 0.75rem; font-size: 1.5rem; }
ol { display: grid; gap: 0.75rem; margin-bottom: 1.25rem; padding: 0; list-style: none; }
li { display: grid; gap: 0.375rem; padding: 1rem 1.25rem; border-radius: 1.5rem; background: #fff; }
li.right { background: var(--mint); }
li.partly { background: var(--butter); }
.points { font-weight: 700; }
h3 { font-size: 1.125rem; line-height: 1.25; }
</style>
