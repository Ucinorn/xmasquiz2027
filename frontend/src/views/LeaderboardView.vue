<script setup>
import { computed, onMounted, ref } from 'vue'
import { board, closed, player, refresh } from '../quiz.js'

const isYou = (row) => row.id === (player.submitted?.id ?? null)
const back = computed(() => {
  if (closed.value) return player.attemptId ? ['#/results', 'Your result'] : null
  return player.submitted ? ['#/finish', 'Back to your answers'] : ['#/', 'Go to the quiz']
})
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
  <section class="board">
    <h1>Leaderboard</h1>
    <div v-if="failed && !board" role="alert">
      <p>The leaderboard didn’t load.</p>
      <button type="button" class="button" @click="load">Try again</button>
    </div>
    <p v-else-if="!board">Loading the leaderboard…</p>
    <p v-else-if="!board.rows.length">{{ closed ? 'The quiz closed with nobody on the board.' : 'Nobody has finished yet. The top spot is yours to take.' }}</p>
    <template v-else>
      <p>
        {{ board.players }} {{ board.players === 1 ? 'player has' : 'players have' }} finished.
        {{ closed ? 'The quiz has closed, so these are the final scores.' : 'Scores are revealed when the quiz closes.' }}
        <template v-if="board.players > board.rows.length">Showing the top {{ board.rows.length }}.</template>
      </p>
      <table>
        <thead>
          <tr><th scope="col">Rank</th><th scope="col">Name</th><th v-if="closed" scope="col">Score</th></tr>
        </thead>
        <tbody>
          <tr v-for="row in board.rows" :key="row.id" :class="{ you: isYou(row) }">
            <td>{{ row.rank }}</td>
            <td>{{ row.name }}<template v-if="isYou(row)"> (you)</template></td>
            <td v-if="closed" class="score">{{ row.score }}/{{ row.maxScore }}</td>
          </tr>
        </tbody>
      </table>
    </template>
    <div v-if="back" class="actions">
      <a class="button" :href="back[0]">{{ back[1] }}</a>
    </div>
  </section>
</template>

<style scoped>
.board { gap: 1rem; padding-top: 1.5rem; }
h1 { font-size: 3rem; line-height: 0.95; }
table { width: 100%; border-spacing: 0 0.5rem; font-variant-numeric: tabular-nums; }
th { padding: 0 1rem; text-align: left; }
td { padding: 0.75rem 1rem; background: #fff; overflow-wrap: anywhere; }
td:first-child { width: 4rem; border-radius: 1.25rem 0 0 1.25rem; font-weight: 700; }
td:last-child { border-radius: 0 1.25rem 1.25rem 0; }
th:nth-child(3), .score { width: 6rem; text-align: right; white-space: nowrap; }
.you td { background: var(--butter); font-weight: 700; }
</style>
