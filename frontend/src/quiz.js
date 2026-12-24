import { computed, reactive, ref, watch } from 'vue'
import { isAnswered } from './questions/index.js'

const KEY = 'xmasquiz2027:v1'

const blank = () => ({ attemptId: null, name: '', answers: {}, position: 1, result: null })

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

export const answeredCount = computed(
  () => questions.value.filter((q) => isAnswered(q, player.answers[q.id])).length,
)

// Set when the site is built for Railway. In dev the API is on the same address.
const SERVER = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

async function api(path, options) {
  const res = await fetch(`${SERVER}/api${path}`, options).catch(() => {
    throw new Error('Check your connection.')
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error ?? 'The server did not respond properly.')
  return body
}

export async function loadQuiz() {
  loadState.value = 'loading'
  try {
    questions.value = (await api('/quiz')).questions
    loadState.value = 'ready'
  } catch {
    loadState.value = 'failed'
  }
}

export const fetchLeaderboard = () => api('/leaderboard')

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

/** Safe to retry: the server stores each attemptId once. */
export async function submitQuiz() {
  player.result = await api('/results', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      attemptId: player.attemptId,
      name: player.name,
      answers: player.answers,
    }),
  })
}
