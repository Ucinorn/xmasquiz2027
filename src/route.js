import { computed, ref } from 'vue'

// Hash routes keep the browser's back button working without a router library.
const hash = ref(location.hash)
addEventListener('hashchange', () => (hash.value = location.hash))

/** e.g. #/question/3 -> { page: 'question', param: '3' } */
export const route = computed(() => {
  const [page = '', param = ''] = hash.value.replace(/^#\/?/, '').split('/')
  return { page: page || 'start', param }
})

export const scrollToTop = () => document.getElementById('app').scrollTo(0, 0)

export function go(path, { replace = false } = {}) {
  if (replace) location.replace(`#/${path}`)
  else location.hash = `/${path}`
}
