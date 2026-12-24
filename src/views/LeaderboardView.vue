<script setup>
import { onMounted, ref } from 'vue'
import { fetchLeaderboard, player } from '../quiz.js'

const board = ref(null)
const failed = ref(false)

async function load() {
  failed.value = false
  try {
    board.value = await fetchLeaderboard()
  } catch {
    failed.value = true
  }
}
onMounted(load)
</script>

<template>
  <section class="board">
    <h1>Leaderboard</h1>
    <div v-if="failed" role="alert">
      <p>The leaderboard didn’t load.</p>
      <button type="button" class="button" @click="load">Try again</button>
    </div>
    <p v-else-if="!board">Loading scores…</p>
    <p v-else-if="!board.rows.length">Nobody has finished yet. The top spot is yours to take.</p>
    <template v-else>
      <p>
        {{ board.players }} {{ board.players === 1 ? 'player has' : 'players have' }} finished.
        <template v-if="board.players > board.rows.length">Showing the top {{ board.rows.length }}.</template>
      </p>
      <table>
        <thead>
          <tr><th scope="col">Rank</th><th scope="col">Name</th><th scope="col">Score</th></tr>
        </thead>
        <tbody>
          <tr v-for="row in board.rows" :key="row.id" :class="{ you: row.id === player.result?.id }">
            <td>{{ row.rank }}</td>
            <td>{{ row.name }}<template v-if="row.id === player.result?.id"> (you)</template></td>
            <td>{{ row.score }}/{{ row.maxScore }}</td>
          </tr>
        </tbody>
      </table>
    </template>
    <div class="actions">
      <a class="button" :href="player.result ? '#/results' : '#/'">
        {{ player.result ? 'Back to your results' : 'Go to the quiz' }}
      </a>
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
th:last-child, td:last-child { width: 6rem; text-align: right; white-space: nowrap; }
.you td { background: var(--butter); font-weight: 700; }
</style>
