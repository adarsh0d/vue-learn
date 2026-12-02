// One lesson = steps: 1) Background  2) Try it (optional live demo)  3) Quiz
import { ref, computed, watch } from 'vue'
import { useProgressStore } from '../stores/progress.js'
import { findLesson, levelOf } from '../content/index.js'
import { go } from '../router.js'
import Blocks from './Blocks.js'
import Quiz from './Quiz.js'
import { demos } from './Demos.js'

export default {
  name: 'LessonView',
  components: { Blocks, Quiz },
  props: { trackId: String, lessonId: String },
  setup(props) {
    const progress = useProgressStore()
    const found = computed(() => findLesson(props.trackId, props.lessonId))
    const step = ref(0)
    watch(() => props.lessonId, () => { step.value = 0 })

    const steps = computed(() => {
      const s = [{ key: 'bg', label: '📖 Background' }]
      if (found.value?.lesson.demo) s.push({ key: 'demo', label: '🧪 Try it' })
      s.push({ key: 'quiz', label: '✅ Quiz' })
      return s
    })
    const stepKey = computed(() => steps.value[step.value].key)
    const demoComponent = computed(() => demos[found.value?.lesson.demo])
    const locked = computed(() => found.value && !progress.isUnlocked(props.trackId, found.value.index))

    const nextTarget = computed(() => {
      const { track, index } = found.value
      const nextLesson = track.lessons[index + 1]
      return nextLesson ? { label: 'Next: ' + nextLesson.title, to: '/learn/' + track.id + '/' + nextLesson.id }
                        : { label: '🏆 ' + track.title + ' final exam', to: '/exam/' + track.id }
    })
    const prevTarget = computed(() => {
      const { track, index } = found.value
      const prev = track.lessons[index - 1]
      return prev ? '/learn/' + track.id + '/' + prev.id : null
    })

    function onComplete(ratio) {
      progress.recordLesson(props.lessonId, ratio)
    }

    return { levelOf, progress, found, step, steps, stepKey, demoComponent, locked, nextTarget, prevTarget, onComplete, go }
  },
  template: `
    <div v-if="!found" class="card"><h2>Lesson not found</h2><a href="#/">Go home</a></div>

    <div v-else-if="locked" class="card locked-card">
      <h2>🔒 {{ found.lesson.title }}</h2>
      <p>Pass the quiz of the previous lesson to unlock this one (or turn on <em>Unlock all lessons</em> in the sidebar).</p>
      <button class="btn primary" @click="go(prevTarget)">← Go to previous lesson</button>
    </div>

    <article v-else class="lesson">
      <div class="crumbs">
        <span :style="{ color: found.track.color }">{{ found.track.icon }} {{ found.track.title }}</span>
        · Lesson {{ found.index + 1 }} of {{ found.track.lessons.length }} · ~{{ found.lesson.minutes }} min
        <span class="level-badge" :style="{ '--lv': levelOf(found.lesson.level).color }">{{ levelOf(found.lesson.level).label }}</span>
        <span v-if="progress.isPassed(found.lesson.id)" class="badge ok">✓ passed ({{ Math.round(progress.scores[found.lesson.id] * 100) }}%)</span>
      </div>
      <h1>{{ found.lesson.title }}</h1>

      <nav class="stepper">
        <button v-for="(s, i) in steps" :key="s.key" class="step" :class="{ active: step === i, done: step > i }" @click="step = i">
          <span class="step-num">{{ i + 1 }}</span> {{ s.label }}
        </button>
      </nav>

      <section v-if="stepKey === 'bg'" class="card">
        <Blocks :blocks="found.lesson.background" />
        <div class="actions"><button class="btn primary" @click="step++">{{ steps[1].label }} →</button></div>
      </section>

      <section v-else-if="stepKey === 'demo'" class="card">
        <h3>Live demo</h3>
        <div class="demo"><component :is="demoComponent" /></div>
        <div class="actions">
          <button class="btn" @click="step--">← Background</button>
          <button class="btn primary" @click="step++">Take the quiz →</button>
        </div>
      </section>

      <section v-else>
        <Quiz :key="found.lesson.id" :questions="found.lesson.quiz" @complete="onComplete" @continue="go(nextTarget.to)" />
      </section>

      <div class="lesson-nav">
        <button v-if="prevTarget" class="btn ghost" @click="go(prevTarget)">← Previous lesson</button>
        <span></span>
        <button class="btn ghost" :disabled="!progress.isPassed(found.lesson.id) && !progress.unlockAll" @click="go(nextTarget.to)"
          :title="progress.isPassed(found.lesson.id) ? '' : 'Pass the quiz to continue'">{{ nextTarget.label }} →</button>
      </div>
    </article>
  `
}
