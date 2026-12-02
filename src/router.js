// A tiny hash router built from a ref, enough for this app.
// (Real apps use Vue Router; see the "Vue Router basics" lesson.)
import { ref, computed } from 'vue'

const path = ref(location.hash.slice(1) || '/')
window.addEventListener('hashchange', () => {
  path.value = location.hash.slice(1) || '/'
  window.scrollTo(0, 0)
})

export const route = computed(() => {
  const parts = path.value.split('/').filter(Boolean)
  if (parts[0] === 'learn' && parts.length === 3) return { name: 'lesson', trackId: parts[1], lessonId: parts[2] }
  if (parts[0] === 'exam' && parts.length === 2) return { name: 'exam', trackId: parts[1] }
  return { name: 'home' }
})

export function go(to) {
  location.hash = to
}
