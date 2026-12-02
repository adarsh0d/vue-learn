import vue from './vue.js'
import vueAdvanced from './vue-advanced.js'
import pinia from './pinia.js'
import piniaAdvanced from './pinia-advanced.js'
import nuxt from './nuxt.js'
import nuxtAdvanced from './nuxt-advanced.js'
import arch from './architecture.js'

export const LEVELS = [
  { id: 'foundations', label: 'Foundations', short: 'F', color: '#42b883' },
  { id: 'advanced', label: 'Advanced', short: 'A', color: '#60a5fa' },
  { id: 'staff', label: 'Staff', short: 'S', color: '#a78bfa' }
]
const levelOrder = Object.fromEntries(LEVELS.map((l, i) => [l.id, i]))

function build(track, extra = []) {
  const lessons = [...track.lessons, ...extra]
    .map(l => ({ level: 'foundations', ...l }))
    // stable sort: Foundations → Advanced → Staff, keeping authored order within a level
    .map((l, i) => ({ l, i }))
    .sort((a, b) => levelOrder[a.l.level] - levelOrder[b.l.level] || a.i - b.i)
    .map(x => x.l)
  return { ...track, lessons }
}

// Recommended learning order: Vue → Pinia → Nuxt → Architecture
export const tracks = [
  build(vue, vueAdvanced),
  build(pinia, piniaAdvanced),
  build(nuxt, nuxtAdvanced),
  build(arch)
]

export function findLesson(trackId, lessonId) {
  const track = tracks.find(t => t.id === trackId)
  if (!track) return null
  const index = track.lessons.findIndex(l => l.id === lessonId)
  return index === -1 ? null : { track, lesson: track.lessons[index], index }
}

export function levelOf(id) {
  return LEVELS.find(l => l.id === id)
}

export function levelsIn(track) {
  return LEVELS.filter(lv => track.lessons.some(l => l.level === lv.id))
}
