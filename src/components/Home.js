import { useProgressStore } from '../stores/progress.js'
import { tracks, levelsIn } from '../content/index.js'
import { go } from '../router.js'

export default {
  name: 'Home',
  setup() {
    const progress = useProgressStore()
    const totalLessons = tracks.reduce((s, t) => s + t.lessons.length, 0)
    const totalQuestions = tracks.reduce((s, t) => s + t.lessons.reduce((a, l) => a + l.quiz.length, 0), 0)

    function resume(track, level) {
      const pool = level ? track.lessons.filter(l => l.level === level) : track.lessons
      const next = pool.find(l => !progress.isPassed(l.id)) ?? null
      go(next ? '/learn/' + track.id + '/' + next.id : '/exam/' + track.id)
    }
    return { progress, tracks, levelsIn, resume, totalLessons, totalQuestions }
  },
  template: `
    <div class="home">
      <header class="hero">
        <h1>Learn <span class="g">Vue</span>, <span class="y">Pinia</span> & <span class="n">Nuxt</span>, from first steps to staff level</h1>
        <p>{{ totalLessons }} lessons and {{ totalQuestions }} quiz questions across four tracks. Every lesson has background reading, many have live demos, and each ends with a quiz. Pass with 70% to unlock the next lesson.</p>
        <div class="legend">
          <span class="level-badge" style="--lv:#42b883">Foundations</span> core concepts and APIs
          <span class="level-badge" style="--lv:#60a5fa">Advanced</span> internals, patterns and tooling
          <span class="level-badge" style="--lv:#a78bfa">Staff</span> architecture, trade-offs and scale
        </div>
        <p class="small muted">Already experienced? The first lesson of every level is always open, so jump straight to Advanced or Staff.</p>
        <div class="overall">
          <div class="bar big"><div class="bar-fill" :style="{ width: progress.overall + '%' }"></div></div>
          <span>{{ progress.overall }}% complete overall</span>
        </div>
      </header>

      <div class="tracks">
        <div v-for="(t, i) in tracks" :key="t.id" class="card track-card" :style="{ borderTopColor: t.color }">
          <div class="track-icon">{{ t.icon }}</div>
          <h2>{{ i + 1 }}. {{ t.title }}</h2>
          <p class="muted">{{ t.blurb }}</p>
          <div class="level-rows">
            <button v-for="lv in levelsIn(t)" :key="lv.id" class="level-row" @click="resume(t, lv.id)">
              <span class="level-badge" :style="{ '--lv': lv.color }">{{ lv.label }}</span>
              <span class="level-bar"><span :style="{ width: progress.scopeProgress(t.id, lv.id).pct + '%', background: lv.color }"></span></span>
              <span class="small muted">{{ progress.scopeProgress(t.id, lv.id).done }}/{{ progress.scopeProgress(t.id, lv.id).total }}</span>
            </button>
          </div>
          <p class="small muted">{{ t.lessons.length }} lessons · {{ t.lessons.reduce((s, l) => s + l.quiz.length, 0) }} questions
            <span v-if="progress.anyExamPassed(t.id)"> · 🏅 exam passed</span></p>
          <button class="btn primary" @click="resume(t)">
            {{ progress.trackProgress(t.id).done === 0 ? 'Start' : progress.trackProgress(t.id).done === t.lessons.length ? 'Exams' : 'Continue' }} →
          </button>
        </div>
      </div>

      <div class="card about">
        <h3>How this app is built</h3>
        <p>This app is itself a Vue 3 + Pinia app with no build step (ES modules + an import map). Open <code>src/</code> to see:</p>
        <ul class="points">
          <li><code>src/stores/progress.js</code>: an options-style Pinia store with getters and actions</li>
          <li><code>src/stores/persist.js</code>: a Pinia plugin that saves progress to localStorage</li>
          <li><code>src/components/Quiz.js</code>: <code>ref</code>, <code>computed</code>, props and emits in practice</li>
          <li><code>src/components/Blocks.js</code>: a recursive component rendering lesson content</li>
          <li><code>src/components/Demos.js</code>: the live demos, including a composable and a setup store</li>
        </ul>
      </div>
    </div>
  `
}
