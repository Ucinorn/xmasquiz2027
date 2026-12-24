<script setup>
import { computed } from 'vue'
import { player, resetPlayer } from '../quiz.js'
import { plural } from '../points.js'
import { go } from '../route.js'

const result = computed(() => player.result)

function handOver() {
  resetPlayer()
  go('')
}
</script>

<template>
  <section v-if="result" class="results">
    <h1>{{ result.score }} out of {{ result.maxScore }} points</h1>
    <p class="lede">
      Nice one, {{ result.name }}. You were number {{ result.rank }} on the leaderboard when you finished.
    </p>
    <h2>Your answers</h2>
    <ol>
      <li v-for="r in result.review" :key="r.id" :class="{ right: r.points === r.maxPoints, partly: r.points > 0 && r.points < r.maxPoints }">
        <h3>{{ r.prompt }}</h3>
        <p class="points">{{ r.points }} of {{ plural(r.maxPoints) }}</p>
        <p v-if="r.points === r.maxPoints && r.yours === r.correct"><strong>Correct:</strong> {{ r.correct }}</p>
        <template v-else>
          <p><strong>You said:</strong> {{ r.yours ?? 'nothing' }}</p>
          <p><strong>Answer:</strong> {{ r.correct }}</p>
        </template>
        <p v-if="r.fact">{{ r.fact }}</p>
      </li>
    </ol>
    <div class="actions">
      <button type="button" class="button quiet" @click="handOver">New player</button>
      <a class="button" href="#/leaderboard">Leaderboard</a>
    </div>
  </section>
</template>

<style scoped>
.results { padding-top: 1.5rem; }
h1 { font-size: 3.75rem; line-height: 0.9; }
.lede { margin-block: 1.25rem 0; font-size: 1.1875rem; }
h2 { margin: 2rem 0 0.75rem; font-size: 1.5rem; }
ol { display: grid; gap: 0.75rem; margin-bottom: 1.25rem; padding: 0; list-style: none; }
li { display: grid; gap: 0.375rem; padding: 1rem 1.25rem; border-radius: 1.5rem; background: #fff; }
li.right { background: var(--mint); }
li.partly { background: var(--butter); }
.points { font-weight: 700; }
h3 { font-size: 1.125rem; line-height: 1.25; }
</style>
