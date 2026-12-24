import { computed, reactive, ref, watch } from 'vue'
import { api } from './api.js'
import { isAnswered } from './questions/index.js'

const KEY = 'xmasquiz2027:v1'

const blank = () => ({ attemptId: null, name: '', answers: {}, position: 1, submitted: null })

function load() {
  try {
    return { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }
  } catch {
    return blank()
  }
}

/** The player's progress. Every change is written to localStorage. */
export const player = reactive(load())
watch(player, (value) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(value))
  } catch {
    // Storage is full or blocked: the quiz still works, but a refresh loses progress.
  }
})

export const questions = ref([])
export const loadState = ref('loading') // loading | ready | failed
export const closed = ref(false)
export const board = ref(null) // the leaderboard
export const result = ref(null) // the player's marked answers, once the quiz has closed

export const answeredCount = computed(
  () => questions.value.filter((q) => isAnswered(q, player.answers[q.id])).length,
)

export async function loadQuiz() {
  loadState.value = 'loading'
  try {
    const quiz = await api('/quiz')
    questions.value = quiz.questions
    closed.value = quiz.closed
    loadState.value = 'ready'
  } catch {
    loadState.value = 'failed'
  }
}

/** Fetches the leaderboard, which also tells us when the quiz closes, and then the player's result. */
export async function refresh() {
  board.value = await api('/leaderboard')
  closed.value = board.value.closed
  if (!closed.value) result.value = null
  else if (player.attemptId) result.value = await api(`/results/${player.attemptId}`)
}

// crypto.randomUUID only exists on https and localhost; this also works on a LAN address.
function newId() {
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const hex = [...b].map((n) => n.toString(16).padStart(2, '0')).join('')
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')
}

export function startQuiz(name) {
  player.name = name
  player.attemptId ??= newId()
}

export function resetPlayer() {
  Object.assign(player, blank())
}

const snapshot = () => JSON.stringify([player.name, player.answers])
/** True if the player has changed something since they last submitted. */
export const unsent = computed(() => Boolean(player.submitted) && player.submitted.sent !== snapshot())

/** Can be repeated until the quiz closes: each time replaces what this player sent before. */
export async function submitQuiz() {
  const sent = snapshot()
  const [name, answers] = JSON.parse(sent)
  const { id } = await api('/results', { attemptId: player.attemptId, name, answers })
  player.submitted = { id, sent }
}
