// Multiple-choice quiz: one question at a time, instant feedback, final review.
import { ref, computed } from 'vue'
import { inline, shuffle, highlight } from '../utils/format.js'
import { PASS_RATIO } from '../stores/progress.js'

export default {
  name: 'Quiz',
  props: {
    questions: { type: Array, required: true },
    title: { type: String, default: 'Knowledge check' }
  },
  emits: ['complete', 'continue'],
  setup(props, { emit }) {
    const prepared = ref([])
    const index = ref(0)
    const selected = ref(null)
    const checked = ref(false)
    const answers = ref([]) // { correct, chosenText, correctText }
    const finished = ref(false)

    function start() {
      // Shuffle options so you learn the answer rather than its position.
      prepared.value = props.questions.map(q => ({
        ...q,
        choices: shuffle(q.options.map((text, i) => ({ text, correct: i === q.answer })))
      }))
      index.value = 0
      selected.value = null
      checked.value = false
      answers.value = []
      finished.value = false
    }
    start()

    const current = computed(() => prepared.value[index.value])
    const score = computed(() => answers.value.filter(a => a.correct).length)
    const ratio = computed(() => score.value / prepared.value.length)
    const passed = computed(() => ratio.value >= PASS_RATIO)
    const isLast = computed(() => index.value === prepared.value.length - 1)

    function check() {
      if (selected.value === null) return
      const choice = current.value.choices[selected.value]
      answers.value.push({
        q: current.value.q,
        correct: choice.correct,
        chosenText: choice.text,
        correctText: current.value.choices.find(c => c.correct).text,
        code: current.value.code,
        explain: current.value.explain
      })
      checked.value = true
    }

    function next() {
      if (isLast.value) {
        finished.value = true
        emit('complete', ratio.value)
        return
      }
      index.value++
      selected.value = null
      checked.value = false
    }

    function choiceClass(i, choice) {
      if (!checked.value) return { selected: selected.value === i }
      return {
        correct: choice.correct,
        wrong: selected.value === i && !choice.correct,
        dim: !choice.correct && selected.value !== i
      }
    }

    return { prepared, index, selected, checked, answers, finished, current, score, ratio, passed, isLast,
      start, check, next, choiceClass, inline, highlight, PASS_RATIO, emit }
  },
  template: `
    <div class="quiz card">
      <template v-if="!finished">
        <div class="quiz-head">
          <h3>{{ title }}</h3>
          <span class="muted">Question {{ index + 1 }} / {{ prepared.length }}</span>
        </div>
        <div class="bar"><div class="bar-fill" :style="{ width: (index / prepared.length * 100) + '%' }"></div></div>

        <p class="question" v-html="inline(current.q)"></p>
        <div v-if="current.code" class="code q-code"><pre><code v-html="highlight(current.code, current.lang || 'js')"></code></pre></div>
        <div class="choices">
          <button
            v-for="(c, i) in current.choices" :key="i"
            class="choice" :class="choiceClass(i, c)"
            :disabled="checked"
            @click="selected = i"
          >
            <span class="choice-letter">{{ 'ABCD'[i] }}</span>
            <span v-html="inline(c.text)"></span>
          </button>
        </div>

        <div v-if="checked" class="feedback" :class="answers[answers.length - 1].correct ? 'ok' : 'bad'">
          <strong>{{ answers[answers.length - 1].correct ? '✅ Correct!' : '❌ Not quite.' }}</strong>
          <span v-html="inline(current.explain)"></span>
        </div>

        <div class="actions">
          <button v-if="!checked" class="btn primary" :disabled="selected === null" @click="check">Check answer</button>
          <button v-else class="btn primary" @click="next">{{ isLast ? 'See results' : 'Next question →' }}</button>
        </div>
      </template>

      <template v-else>
        <div class="result" :class="passed ? 'ok' : 'bad'">
          <div class="result-score">{{ score }} / {{ prepared.length }}</div>
          <div class="result-msg">
            {{ passed ? '🎉 Passed! Nice work.' : 'Keep going. You need ' + Math.round(PASS_RATIO * 100) + '% to pass. Review the background and try again.' }}
          </div>
        </div>
        <details class="review">
          <summary>Review answers</summary>
          <div v-for="(a, i) in answers" :key="i" class="review-item" :class="a.correct ? 'ok' : 'bad'">
            <div class="review-q">{{ a.correct ? '✅' : '❌' }} <span v-html="inline(a.q)"></span></div>
            <pre v-if="a.code" class="state">{{ a.code }}</pre>
            <div v-if="!a.correct" class="muted">Your answer: <span v-html="inline(a.chosenText)"></span></div>
            <div>Correct: <span v-html="inline(a.correctText)"></span></div>
            <div class="muted small" v-html="inline(a.explain)"></div>
          </div>
        </details>
        <div class="actions">
          <button class="btn" @click="start">↻ Retry</button>
          <button v-if="passed" class="btn primary" @click="emit('continue')">Continue →</button>
        </div>
      </template>
    </div>
  `
}
