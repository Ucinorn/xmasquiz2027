<script setup>
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { closed, loadQuiz, loadState, player, refresh } from './quiz.js'
import { go, route, scrollToTop } from './route.js'
import StartView from './views/StartView.vue'
import QuestionView from './views/QuestionView.vue'
import FinishView from './views/FinishView.vue'
import ResultsView from './views/ResultsView.vue'
import LeaderboardView from './views/LeaderboardView.vue'

const views = {
  start: StartView,
  question: QuestionView,
  finish: FinishView,
  results: ResultsView,
  leaderboard: LeaderboardView,
}

// Send players to a page that makes sense for how far they have got.
const page = computed(() => {
  const wanted = route.value.page
  if (wanted === 'leaderboard') return wanted
  if (closed.value) return player.attemptId ? 'results' : 'start'
  if (wanted === 'results' && player.submitted) return 'finish'
  if (!player.attemptId || !views[wanted] || wanted === 'results') return 'start'
  return wanted
})
watch(
  [page, route, loadState],
  ([now, { page: wanted }]) => {
    if (loadState.value === 'loading') return // not known yet whether the quiz has closed
    if (now !== wanted) go(now === 'start' ? '' : now, { replace: true })
  },
  { immediate: true },
)
watch(page, scrollToTop)

const backdrops = ['pink', 'butter', 'mint', 'sky', 'lilac', 'peach']
const backdrop = computed(() => {
  if (page.value === 'question') return backdrops[(Number(route.value.param) || 1) % backdrops.length]
  return { finish: 'butter', results: 'lilac', leaderboard: 'sky' }[page.value] ?? 'pink'
})
watch(backdrop, (c) => (document.body.dataset.backdrop = c), { immediate: true })

// Notice the quiz closing without the player having to do anything.
const check = () => document.hidden || refresh().catch(() => {}) // offline: the next check may work
const timer = setInterval(check, 10_000)
document.addEventListener('visibilitychange', check)
onBeforeUnmount(() => {
  clearInterval(timer)
  document.removeEventListener('visibilitychange', check)
})
onMounted(loadQuiz)
</script>

<template>
  <div class="screen">
    <header>
      <a href="#/">Christmas Quiz</a>
      <a v-if="page !== 'leaderboard'" href="#/leaderboard">Leaderboard</a>
    </header>
    <main>
      <component :is="views[page]" v-if="loadState === 'ready' || page === 'leaderboard'" />
      <p v-else-if="loadState === 'loading'">Untangling the lights…</p>
      <div v-else role="alert">
        <p>The questions didn’t load. Check your connection.</p>
        <button type="button" class="button" @click="loadQuiz">Try again</button>
      </div>
    </main>
  </div>
</template>

<style scoped>
.screen { display: flex; flex-direction: column; min-height: 100%; }
header {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: calc(0.5rem + env(safe-area-inset-top)) 1.25rem 0;
  font-weight: 600;
}
header a { padding-block: 0.625rem; }
main { display: flex; flex: 1; flex-direction: column; padding-inline: 1.25rem; }
/* Views fill the screen, so .actions can sit at the bottom within thumb reach. */
main > :deep(section) { display: flex; flex: 1; flex-direction: column; padding-bottom: 1.25rem; }
:deep(.actions) {
  position: sticky;
  bottom: 0;
  z-index: 2;
  display: flex;
  gap: 0.75rem;
  margin: auto -1.25rem -1.25rem;
  padding: 1rem 1.25rem calc(1rem + env(safe-area-inset-bottom));
  background: var(--backdrop);
  transition: background-color 0.4s;
}
:deep(.actions .button) { flex: 1; padding-inline: 0.75rem; }
main > [role='alert'] { display: grid; justify-items: start; gap: 1rem; }
</style>
