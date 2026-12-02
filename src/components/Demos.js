// Live, interactive demos shown in the "Try it" step of a lesson.
// Each one is a real Vue component, so the code here mirrors what the lessons teach.
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { defineStore, storeToRefs } from 'pinia'

const counter = {
  setup() {
    const count = ref(0)
    const user = reactive({ name: 'Ada', age: 36 })
    return { count, user }
  },
  template: `
    <div>
      <p>A <code>ref</code> and a <code>reactive</code> object. Click and watch the template update.</p>
      <button class="btn primary" @click="count++">count is {{ count }}</button>
      <button class="btn" @click="user.age++">{{ user.name }} is {{ user.age }} 🎂</button>
      <button class="btn" @click="count = 0">reset</button>
      <pre class="state">count.value = {{ count }}\nuser = {{ JSON.stringify(user) }}</pre>
    </div>`
}

const directives = {
  setup() {
    const show = ref(true)
    const active = ref(false)
    const fruits = ref(['🍎 Apple', '🍌 Banana', '🍒 Cherry'])
    const add = () => fruits.value.push(['🥝 Kiwi', '🍇 Grape', '🍑 Peach'][fruits.value.length % 3])
    return { show, active, fruits, add }
  },
  template: `
    <div>
      <div class="row">
        <button class="btn" @click="show = !show">toggle v-if</button>
        <button class="btn" @click="active = !active">toggle :class</button>
        <button class="btn" @click="add">v-for: add item</button>
      </div>
      <p v-if="show" class="pill">I'm rendered with v-if</p>
      <p v-else class="pill muted">v-else branch</p>
      <div class="box" :class="{ 'box-active': active }">:class="{ 'box-active': {{ active }} }"</div>
      <ul><li v-for="(f, i) in fruits" :key="f + i">{{ i }}: {{ f }} <button class="link" @click="fruits.splice(i, 1)">remove</button></li></ul>
    </div>`
}

const todo = {
  setup() {
    const text = ref('')
    const todos = ref([{ id: 1, title: 'Learn ref()', done: true }, { id: 2, title: 'Learn v-model', done: false }])
    let id = 3
    function add() {
      if (!text.value) return
      todos.value.push({ id: id++, title: text.value, done: false })
      text.value = ''
    }
    return { text, todos, add }
  },
  template: `
    <div>
      <form class="row" @submit.prevent="add">
        <input v-model.trim="text" placeholder="New todo… (v-model.trim)" />
        <button class="btn primary">Add</button>
      </form>
      <p class="muted small">Live value of <code>text</code>: "{{ text }}"</p>
      <ul class="todo-list">
        <li v-for="t in todos" :key="t.id" :class="{ done: t.done }">
          <label><input type="checkbox" v-model="t.done" /> {{ t.title }}</label>
        </li>
      </ul>
    </div>`
}

const computedDemo = {
  setup() {
    const items = ref([{ name: 'Book', price: 12, qty: 1 }, { name: 'Pen', price: 2, qty: 3 }])
    const total = computed(() => items.value.reduce((s, i) => s + i.price * i.qty, 0))
    const log = ref([])
    watch(total, (n, o) => log.value.unshift('watch: total changed ' + o + ' → ' + n))
    return { items, total, log }
  },
  template: `
    <div>
      <table class="tbl">
        <thead><tr><th>Item</th><th>Price</th><th>Qty</th></tr></thead>
        <tbody><tr v-for="i in items" :key="i.name">
          <td>{{ i.name }}</td><td>{{ i.price }}</td>
          <td><input type="number" min="0" v-model.number="i.qty" class="num" /></td>
        </tr></tbody>
      </table>
      <p><strong>computed total: {{ total }}</strong></p>
      <pre class="state">{{ log.slice(0, 5).join('\\n') || 'Change a quantity to trigger the watcher…' }}</pre>
    </div>`
}

const RatingStars = {
  props: { modelValue: { type: Number, default: 0 }, label: String },
  emits: ['update:modelValue'],
  template: `
    <div class="stars">
      <span class="muted">{{ label }}</span>
      <button v-for="n in 5" :key="n" class="star" @click="$emit('update:modelValue', n)">{{ modelValue >= n ? '★' : '☆' }}</button>
    </div>`
}

const props = {
  components: { RatingStars },
  setup() {
    const vue = ref(4)
    const pinia = ref(3)
    return { vue, pinia }
  },
  template: `
    <div>
      <p>The child <code>RatingStars</code> receives a prop and <em>emits</em> <code>update:modelValue</code>. The parent owns the state.</p>
      <RatingStars label="Vue" v-model="vue" />
      <RatingStars label="Pinia" :modelValue="pinia" @update:modelValue="pinia = $event" />
      <pre class="state">parent state: vue = {{ vue }}, pinia = {{ pinia }}</pre>
    </div>`
}

function useMouseIn(el) {
  const x = ref(0), y = ref(0)
  const update = (e) => {
    const r = el.value.getBoundingClientRect()
    x.value = Math.round(e.clientX - r.left)
    y.value = Math.round(e.clientY - r.top)
  }
  onMounted(() => el.value.addEventListener('mousemove', update))
  onUnmounted(() => el.value?.removeEventListener('mousemove', update))
  return { x, y }
}

const mouse = {
  setup() {
    const area = ref(null)
    const { x, y } = useMouseIn(area)
    return { area, x, y }
  },
  template: `
    <div>
      <p>This box uses a <code>useMouseIn()</code> composable (see <code>src/components/Demos.js</code>).</p>
      <div ref="area" class="mouse-area">
        <div class="dot" :style="{ left: x + 'px', top: y + 'px' }"></div>
        <span>x: {{ x }}, y: {{ y }}</span>
      </div>
    </div>`
}

// A real Pinia setup store used by the cart demo.
export const useDemoCartStore = defineStore('demo-cart', () => {
  const items = ref([])
  const count = computed(() => items.value.reduce((s, i) => s + i.qty, 0))
  const total = computed(() => items.value.reduce((s, i) => s + i.qty * i.price, 0))
  function add(product) {
    const found = items.value.find(i => i.id === product.id)
    found ? found.qty++ : items.value.push({ ...product, qty: 1 })
  }
  function clear() { items.value = [] }
  return { items, count, total, add, clear }
})

const CartBadge = {
  setup() {
    const { count, total } = storeToRefs(useDemoCartStore())
    return { count, total }
  },
  template: `<div class="pill">🛒 {{ count }} items · {{ total }} €  <span class="muted small">(separate component)</span></div>`
}

const cart = {
  components: { CartBadge },
  setup() {
    const store = useDemoCartStore()
    const products = [{ id: 1, name: '📘 Vue book', price: 30 }, { id: 2, name: '🍍 Pinia sticker', price: 3 }, { id: 3, name: '⛰️ Nuxt mug', price: 12 }]
    return { store, products }
  },
  template: `
    <div>
      <p>Two components share one Pinia store, with no props passed between them.</p>
      <CartBadge />
      <div class="row">
        <button v-for="p in products" :key="p.id" class="btn" @click="store.add(p)">+ {{ p.name }} ({{ p.price }} €)</button>
        <button class="btn" @click="store.clear()">clear</button>
      </div>
      <pre class="state">store.items = {{ JSON.stringify(store.items, null, 1) }}</pre>
    </div>`
}

export const demos = { counter, directives, todo, computed: computedDemo, props, mouse, cart }
