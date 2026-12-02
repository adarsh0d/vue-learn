// Final exam: random questions drawn from a track, optionally scoped to one level.
import { ref, computed, watch } from 'vue'
import { useProgressStore, PASS_RATIO } from '../stores/progress.js'
import { tracks, levelsIn } from '../content/index.js'
import { shuffle } from '../utils/format.js'
import { go } from '../router.js'
import Quiz from './Quiz.js'

const EXAM_SIZE = 12

export default {
  name: 'ExamView',
  components: { Quiz },
  props: { trackId: String },
  setup(props) {
    const progress = useProgressStore()
    const track = computed(() => tracks.find(t => t.id === props.trackId))
    const scopes = computed(() => {
      if (!track.value) return []
      const lv = levelsIn(track.value)
      const list = lv.map(l => ({ id: l.id, label: l.label + ' exam', color: l.color }))
      return lv.length > 1 ? [{ id: 'all', label: 'Full track exam', color: track.value.color }, ...list] : list
    })
    const scope = ref(null)
    const attempt = ref(0)
    const questions = ref([])
    const started = ref(false)

    watch(() => props.trackId, () => { started.value = false; scope.value = null }, { immediate: true })

    function pool(s) {
      const lessons = s === 'all' ? track.value.lessons : track.value.lessons.filter(l => l.level === s)
      return lessons.flatMap(l => l.quiz)
    }
    function begin(s) {
      scope.value = s
      questions.value = shuffle(pool(s)).slice(0, EXAM_SIZE)
      attempt.value++
      started.value = true
    }
    function best(s) {
      const v = progress.exams[props.trackId + ':' + s]
      return v == null ? null : Math.round(v * 100)
    }
    const scopeLabel = computed(() => scopes.value.find(s => s.id === scope.value)?.label ?? '')
    const nextTrack = computed(() => tracks[tracks.indexOf(track.value) + 1])
    function onContinue() {
      go(nextTrack.value ? '/learn/' + nextTrack.value.id + '/' + nextTrack.value.lessons[0].id : '/')
    }

    return { progress, track, scopes, scope, attempt, questions, started, begin, best, pool, scopeLabel,
      nextTrack, onContinue, EXAM_SIZE, PASS_RATIO }
  },
  template: `
    <div v-if="!track" class="card">Unknown track.</div>

    <div v-else-if="!started" class="exam-intro">
      <h1>{{ track.icon }} {{ track.title }} exams</h1>
      <p class="muted">Each exam draws up to {{ EXAM_SIZE }} random questions. Score {{ Math.round(PASS_RATIO * 100) }}% or more to earn the badge.
        An exam unlocks when you've passed every lesson it covers.</p>
      <div class="exam-grid">
        <div v-for="s in scopes" :key="s.id" class="card exam-card" :style="{ borderTopColor: s.color }">
          <h3>{{ s.label }}</h3>
          <p class="small muted">
            {{ progress.scopeProgress(track.id, s.id).done }} / {{ progress.scopeProgress(track.id, s.id).total }} lessons passed
            · {{ pool(s.id).length }} questions in pool
          </p>
          <p v-if="best(s.id) != null" class="small">Best: <strong>{{ best(s.id) }}%</strong> <span v-if="progress.examPassed(track.id, s.id)">🏅</span></p>
          <button class="btn primary" :disabled="!progress.examUnlocked(track.id, s.id)" @click="begin(s.id)">
            {{ progress.examUnlocked(track.id, s.id) ? 'Start' : '🔒 Locked' }}
          </button>
        </div>
      </div>
    </div>

    <div v-else>
      <Quiz :key="attempt" :questions="questions" :title="track.title + ': ' + scopeLabel"
        @complete="r => progress.recordExam(track.id, scope, r)" @continue="onContinue" />
      <p class="muted small center">
        <a href="#" @click.prevent="begin(scope)">Draw a new set of questions</a> ·
        <a href="#" @click.prevent="started = false">Back to exams</a>
      </p>
    </div>
  `
}
