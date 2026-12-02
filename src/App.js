import { ref, watch } from 'vue'
import { useProgressStore } from './stores/progress.js'
import { tracks, LEVELS } from './content/index.js'
import { route } from './router.js'
import Home from './components/Home.js'
import LessonView from './components/LessonView.js'
import ExamView from './components/ExamView.js'

export default {
  name: 'App',
  components: { Home, LessonView, ExamView },
  setup() {
    const progress = useProgressStore()
    const menuOpen = ref(false)
    const confirmingReset = ref(false)
    // which tracks are expanded in the sidebar; the current one opens automatically
    const expanded = ref({ [route.value.trackId ?? 'vue']: true })
    watch(route, (r) => {
      menuOpen.value = false
      if (r.trackId) expanded.value[r.trackId] = true
    })

    const grouped = (track) => LEVELS
      .map(lv => ({ level: lv, items: track.lessons.map((l, i) => ({ l, i })).filter(x => x.l.level === lv.id) }))
      .filter(g => g.items.length)

    function doReset() {
      progress.reset()
      confirmingReset.value = false
    }
    return { progress, tracks, route, menuOpen, expanded, grouped, confirmingReset, doReset }
  },
  template: `
    <div class="layout">
      <button class="menu-btn" @click="menuOpen = !menuOpen" aria-label="Toggle menu">☰</button>
      <aside class="sidebar" :class="{ open: menuOpen }">
        <a href="#/" class="logo">🎓 VueLearn</a>
        <div v-for="t in tracks" :key="t.id" class="side-track">
          <button class="side-title" @click="expanded[t.id] = !expanded[t.id]">
            <span>{{ expanded[t.id] ? '▾' : '▸' }} {{ t.icon }} {{ t.title }}</span>
            <span class="small muted">{{ progress.trackProgress(t.id).done }}/{{ t.lessons.length }}</span>
          </button>
          <template v-if="expanded[t.id]">
            <template v-for="g in grouped(t)" :key="g.level.id">
              <div class="side-level" :style="{ color: g.level.color }">{{ g.level.label }}</div>
              <a v-for="{ l, i } in g.items" :key="l.id"
                 :href="'#/learn/' + t.id + '/' + l.id"
                 class="side-link"
                 :class="{ active: route.lessonId === l.id, locked: !progress.isUnlocked(t.id, i) }">
                <span class="status">{{ progress.isPassed(l.id) ? '✓' : progress.isUnlocked(t.id, i) ? '○' : '🔒' }}</span>
                {{ l.title }}
              </a>
            </template>
            <a :href="'#/exam/' + t.id" class="side-link exam"
               :class="{ active: route.name === 'exam' && route.trackId === t.id }">
              <span class="status">{{ progress.anyExamPassed(t.id) ? '🏅' : '🏆' }}</span>
              Exams
            </a>
          </template>
        </div>
        <div class="side-footer">
          <label class="small"><input type="checkbox" v-model="progress.unlockAll" /> Unlock all lessons</label>
          <template v-if="!confirmingReset">
            <button class="link small" @click="confirmingReset = true">Reset progress</button>
          </template>
          <div v-else class="small">
            Reset all progress?
            <button class="link small danger" @click="doReset">Yes, reset</button> ·
            <button class="link small" @click="confirmingReset = false">Cancel</button>
          </div>
        </div>
      </aside>

      <main class="content">
        <LessonView v-if="route.name === 'lesson'" :track-id="route.trackId" :lesson-id="route.lessonId" />
        <ExamView v-else-if="route.name === 'exam'" :track-id="route.trackId" />
        <Home v-else />
      </main>
    </div>
  `
}
