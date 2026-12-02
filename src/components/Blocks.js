// Renders the "background" blocks of a lesson.
// Types: p, h, list, tip, warn, staff, code, table, deep { title, blocks } (recursive)
import { ref } from 'vue'
import { inline, highlight } from '../utils/format.js'

const CodeBlock = {
  props: { code: String, lang: String },
  setup(props) {
    const copied = ref(false)
    async function copy() {
      try {
        await navigator.clipboard.writeText(props.code)
        copied.value = true
        setTimeout(() => { copied.value = false }, 1500)
      } catch { /* clipboard unavailable */ }
    }
    return { copied, copy, highlight }
  },
  template: `
    <div class="code">
      <div class="code-bar">
        <span class="code-lang">{{ lang }}</span>
        <button class="code-copy" @click="copy">{{ copied ? 'Copied' : 'Copy' }}</button>
      </div>
      <pre><code v-html="highlight(code, lang)"></code></pre>
    </div>`
}

const Blocks = {
  name: 'Blocks',
  components: { CodeBlock },
  props: { blocks: { type: Array, required: true } },
  setup() {
    return { inline }
  },
  template: `
    <div class="blocks">
      <template v-for="(b, i) in blocks" :key="i">
        <p v-if="b.type === 'p'" v-html="inline(b.text)"></p>
        <h3 v-else-if="b.type === 'h'" class="block-h">{{ b.text }}</h3>
        <ul v-else-if="b.type === 'list'" class="points">
          <li v-for="(item, j) in b.items" :key="j" v-html="inline(item)"></li>
        </ul>
        <div v-else-if="b.type === 'tip'" class="callout tip">
          <span class="callout-label">Tip</span><span v-html="inline(b.text)"></span>
        </div>
        <div v-else-if="b.type === 'warn'" class="callout warn">
          <span class="callout-label">Pitfall</span><span v-html="inline(b.text)"></span>
        </div>
        <div v-else-if="b.type === 'staff'" class="callout staff">
          <span class="callout-label">Staff lens</span><span v-html="inline(b.text)"></span>
        </div>
        <CodeBlock v-else-if="b.type === 'code'" :code="b.code" :lang="b.lang" />
        <div v-else-if="b.type === 'table'" class="table-wrap">
          <table class="tbl">
            <thead><tr><th v-for="(h, j) in b.head" :key="j">{{ h }}</th></tr></thead>
            <tbody><tr v-for="(row, r) in b.rows" :key="r"><td v-for="(cell, c) in row" :key="c" v-html="inline(cell)"></td></tr></tbody>
          </table>
        </div>
        <details v-else-if="b.type === 'deep'" class="deep">
          <summary>🔬 {{ b.title }}</summary>
          <Blocks :blocks="b.blocks" />
        </details>
      </template>
    </div>
  `
}
export default Blocks
