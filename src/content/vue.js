// Vue 3 track. Block types: p, code, tip, list. Inline `code` in text is supported.
export default {
  id: 'vue',
  title: 'Vue 3',
  icon: '🟢',
  color: '#42b883',
  blurb: 'Reactivity, templates, components and the Composition API.',
  lessons: [
    {
      id: 'vue-intro',
      title: 'What is Vue?',
      minutes: 4,
      background: [
        { type: 'p', text: 'Vue is a **progressive** JavaScript framework for building user interfaces. "Progressive" means you can drop it into one widget on an existing page, or use it to build a full single-page app with routing and state management.' },
        { type: 'p', text: 'Vue is **declarative**: you describe *what* the UI should look like for a given state, and Vue updates the DOM for you when that state changes. It does this with a **reactivity system** plus a **virtual DOM**.' },
        { type: 'code', lang: 'js', code: `import { createApp, ref } from 'vue'

createApp({
  setup() {
    const message = ref('Hello Vue!')
    return { message }
  },
  template: '<h1>{{ message }}</h1>'
}).mount('#app')` },
        { type: 'list', items: [
          '`createApp()` creates an application instance from a root component.',
          '`.mount("#app")` renders it into a DOM element.',
          '`{{ }}` (mustache syntax) interpolates JavaScript expressions into text.',
          'Most real projects use **Single-File Components** (`.vue` files) built with **Vite**: `npm create vue@latest`.'
        ] },
        { type: 'tip', text: 'Vue 3 offers two API styles: the **Options API** (`data`, `methods`, `computed` objects) and the **Composition API** (`setup()` / `<script setup>`). Both are supported. New projects usually prefer the Composition API.' }
      ],
      quiz: [
        { q: 'What does "progressive framework" mean for Vue?', options: ['It only works with progressive web apps', 'You can adopt it incrementally, from one widget to a full SPA', 'It renders pages progressively over the network', 'It requires TypeScript'], answer: 1, explain: 'Vue can be adopted incrementally, from enhancing static HTML to full SPAs and SSR.' },
        { q: 'Which call renders a Vue app into the page?', options: ['app.render("#app")', 'app.mount("#app")', 'Vue.attach("#app")', 'createApp("#app")'], answer: 1, explain: '`createApp(Root).mount(selector)` mounts the app into the matching element.' },
        { q: 'What is the recommended way to scaffold a new Vue 3 project?', options: ['vue init webpack', 'npm create vue@latest', 'npx create-react-app', 'npm install vue-cli-legacy'], answer: 1, explain: '`npm create vue@latest` runs create-vue, the official Vite-based scaffolding tool.' }
      ]
    },
    {
      id: 'vue-reactivity',
      title: 'Reactivity: ref & reactive',
      minutes: 6,
      demo: 'counter',
      background: [
        { type: 'p', text: 'Reactive state is data that Vue tracks: when it changes, anything that depends on it (the template, computed values, watchers) updates automatically.' },
        { type: 'p', text: '`ref()` wraps any value (including primitives) in an object with a `.value` property. In templates, refs are **auto-unwrapped**, so you write `count`, not `count.value`.' },
        { type: 'code', lang: 'vue', code: `<script setup>
import { ref, reactive } from 'vue'

const count = ref(0)                 // primitive -> use ref
const user = reactive({ name: 'Ada', age: 36 }) // object -> reactive works too

function increment() {
  count.value++        // .value in JS
  user.age++           // no .value with reactive
}
</script>

<template>
  <button @click="increment">Clicked {{ count }} times</button>
  <p>{{ user.name }} is {{ user.age }}</p>
</template>` },
        { type: 'list', items: [
          '`reactive()` only works with objects/arrays/Maps/Sets and returns a **Proxy**.',
          'Destructuring a `reactive()` object **loses reactivity**. Use `toRefs()` if you need to destructure.',
          'Reassigning a `reactive` variable entirely (`state = {...}`) breaks the connection; refs can be reassigned via `.value`.',
          'The Vue docs recommend `ref()` as the primary API because it has fewer pitfalls.'
        ] },
        { type: 'tip', text: 'Vue 3 uses JavaScript **Proxies** to track property access (`get`) and changes (`set`). This is why adding new properties to a reactive object just works, unlike in Vue 2.' }
      ],
      quiz: [
        { q: 'In `<script setup>`, how do you increment `const count = ref(0)`?', options: ['count++', 'count.value++', 'count.set(count + 1)', 'this.count++'], answer: 1, explain: 'In JavaScript you access and modify a ref through `.value`. Templates unwrap it automatically.' },
        { q: 'Which value can `reactive()` NOT make reactive?', options: ['An object', 'An array', 'A number like 42', 'A Map'], answer: 2, explain: '`reactive()` needs an object type. For primitives, use `ref()`.' },
        { q: '`const { name } = reactive({ name: "Ada" })`. Is `name` reactive?', options: ['Yes, always', 'No, destructuring loses reactivity', 'Only inside templates', 'Only if you call toRaw()'], answer: 1, explain: 'Destructuring copies the plain value. Use `toRefs(state)` to keep a reactive link.' },
        { q: 'Which JavaScript feature does Vue 3 reactivity rely on?', options: ['Object.defineProperty only', 'Proxy', 'Web Workers', 'MutationObserver'], answer: 1, explain: 'Vue 3 uses ES Proxies (plus getters/setters for refs).' }
      ]
    },
    {
      id: 'vue-template',
      title: 'Template syntax & directives',
      minutes: 7,
      demo: 'directives',
      background: [
        { type: 'p', text: 'Vue templates are valid HTML extended with **directives**: special attributes prefixed with `v-` that apply reactive behavior to the DOM.' },
        { type: 'code', lang: 'vue', code: `<template>
  <!-- attribute binding (shorthand :) -->
  <img :src="avatarUrl" :alt="user.name" />
  <div :class="{ active: isActive, 'text-danger': hasError }"></div>

  <!-- events (shorthand @) with modifiers -->
  <form @submit.prevent="save">…</form>
  <input @keyup.enter="search" />

  <!-- conditional rendering -->
  <p v-if="items.length === 0">No items</p>
  <p v-else-if="items.length < 5">A few items</p>
  <p v-else>Lots of items</p>
  <aside v-show="sidebarOpen">toggled with CSS display</aside>

  <!-- lists: always give a stable :key -->
  <li v-for="(item, index) in items" :key="item.id">
    {{ index }} - {{ item.name }}
  </li>

  <!-- raw HTML (beware of XSS) -->
  <div v-html="trustedHtml"></div>
</template>` },
        { type: 'list', items: [
          '`v-bind:attr` (or `:attr`) binds an attribute to an expression.',
          '`v-on:event` (or `@event`) listens to DOM events. Modifiers like `.prevent`, `.stop`, `.once` and key modifiers like `.enter` save boilerplate.',
          '`v-if` adds/removes elements from the DOM; `v-show` only toggles `display: none`. Use `v-show` for frequent toggles, `v-if` for rarely-changing conditions.',
          '`v-for` needs a unique `:key` so Vue can track and reuse elements efficiently.',
          'Avoid using `v-if` and `v-for` on the same element. In Vue 3, `v-if` has higher priority.'
        ] }
      ],
      quiz: [
        { q: 'What is `:href="url"` shorthand for?', options: ['v-on:href', 'v-bind:href', 'v-model:href', 'v-attr:href'], answer: 1, explain: '`:` is shorthand for `v-bind:`.' },
        { q: 'You toggle a panel open/closed many times per second. Which directive fits best?', options: ['v-if', 'v-show', 'v-for', 'v-once'], answer: 1, explain: '`v-show` keeps the element in the DOM and toggles CSS, which makes frequent toggling cheap.' },
        { q: 'Why does `v-for` need a `:key`?', options: ['For CSS styling', 'So Vue can identify and efficiently reuse/reorder nodes', 'It is required by HTML', 'To enable two-way binding'], answer: 1, explain: 'Keys give each node identity so the diffing algorithm can patch lists correctly.' },
        { q: 'Which modifier prevents the default form submission?', options: ['@submit.stop', '@submit.prevent', '@submit.self', '@submit.once'], answer: 1, explain: '`.prevent` calls `event.preventDefault()`.' },
        { q: 'In Vue 3, if `v-if` and `v-for` are on the same element, which runs first?', options: ['v-for', 'v-if', 'They run in parallel', 'It is a compile error'], answer: 1, explain: 'In Vue 3, `v-if` has higher precedence, so it cannot access the `v-for` variable. Use a wrapping `<template>` instead.' }
      ]
    },
    {
      id: 'vue-vmodel',
      title: 'Forms & v-model',
      minutes: 5,
      demo: 'todo',
      background: [
        { type: 'p', text: '`v-model` creates **two-way binding** between form inputs and state. It is syntactic sugar for binding a value plus listening for an input event.' },
        { type: 'code', lang: 'vue', code: `<script setup>
import { ref } from 'vue'
const name = ref('')
const agreed = ref(false)
const color = ref('red')
const tags = ref([])
</script>

<template>
  <input v-model.trim="name" placeholder="Name" />
  <input type="checkbox" v-model="agreed" /> I agree
  <select v-model="color">
    <option>red</option><option>green</option>
  </select>
  <!-- multiple checkboxes bound to one array -->
  <label><input type="checkbox" value="vue" v-model="tags" /> Vue</label>
  <label><input type="checkbox" value="nuxt" v-model="tags" /> Nuxt</label>
</template>

<!-- v-model="name" is roughly: -->
<!-- :value="name" @input="name = $event.target.value" -->` },
        { type: 'list', items: [
          'Modifiers: `.trim` trims whitespace, `.number` casts to a number, `.lazy` syncs on `change` instead of `input`.',
          'On a **component**, `v-model` maps to a `modelValue` prop and an `update:modelValue` event.',
          'Vue 3.4+ provides `defineModel()` to implement `v-model` in a child component with one line.'
        ] },
        { type: 'code', lang: 'vue', code: `<!-- Child: MyInput.vue (Vue 3.4+) -->
<script setup>
const model = defineModel()
</script>
<template><input v-model="model" /></template>

<!-- Parent -->
<MyInput v-model="search" />` }
      ],
      quiz: [
        { q: 'Which modifier converts input to a number?', options: ['.int', '.number', '.parse', '.cast'], answer: 1, explain: '`v-model.number` casts the value with `parseFloat`.' },
        { q: 'When used on a custom component, `v-model` uses which prop/event pair by default (Vue 3)?', options: ['value / input', 'modelValue / update:modelValue', 'model / change', 'v / setV'], answer: 1, explain: 'Vue 3 uses `modelValue` and `update:modelValue`. The Vue 2 pair was `value`/`input`.' },
        { q: 'What does `.lazy` do?', options: ['Defers rendering', 'Syncs on change instead of every input', 'Loads the component lazily', 'Debounces by 300ms'], answer: 1, explain: '`.lazy` listens to the `change` event instead of `input`.' }
      ]
    },
    {
      id: 'vue-computed',
      title: 'Computed & watchers',
      minutes: 6,
      demo: 'computed',
      background: [
        { type: 'p', text: '**Computed properties** derive values from reactive state. They are **cached**: recalculated only when their dependencies change.' },
        { type: 'code', lang: 'js', code: `import { ref, computed, watch, watchEffect } from 'vue'

const items = ref([{ price: 10, qty: 2 }, { price: 5, qty: 1 }])

// cached, read-only derived value
const total = computed(() =>
  items.value.reduce((sum, i) => sum + i.price * i.qty, 0)
)

// side effect when a specific source changes
const query = ref('')
watch(query, async (newQ, oldQ) => {
  results.value = await search(newQ)
}, { immediate: false })

// runs immediately; tracks whatever it reads automatically
watchEffect(() => {
  document.title = 'Total: ' + total.value
})` },
        { type: 'list', items: [
          'Use **computed** for derived *values*; use **watch** for *side effects* (API calls, localStorage, DOM work).',
          'A method called in the template re-runs on every render; computed values do not.',
          '`watch` options: `immediate: true` runs right away, `deep: true` watches nested changes, `once: true` (3.4+) runs once.',
          'Computed getters should be pure: no async work and no mutation of other state.'
        ] },
        { type: 'tip', text: 'Writable computed: `computed({ get() {...}, set(v) {...} })`. It is rarely needed but handy for v-model on derived data.' }
      ],
      quiz: [
        { q: 'What is the key advantage of `computed` over a method in a template?', options: ['It can be async', 'It is cached until dependencies change', 'It runs on the server', 'It can mutate props'], answer: 1, explain: 'Computed values are cached; methods re-run on every render.' },
        { q: 'You need to call an API when a search term changes. Best tool?', options: ['computed', 'watch', 'v-model.lazy', 'provide'], answer: 1, explain: 'API calls are side effects, which belong in `watch` (or `watchEffect`).' },
        { q: 'How does `watchEffect` know what to track?', options: ['You pass an array of sources', 'It tracks reactive values read during its execution', 'It tracks all component state', 'It only tracks props'], answer: 1, explain: '`watchEffect` auto-tracks dependencies accessed while running.' },
        { q: 'Which option makes `watch` fire immediately on setup?', options: ['{ eager: true }', '{ immediate: true }', '{ now: true }', '{ flush: "sync" }'], answer: 1, explain: '`immediate: true` triggers the callback right away with the current value.' }
      ]
    },
    {
      id: 'vue-components',
      title: 'Components: props & emits',
      minutes: 7,
      demo: 'props',
      background: [
        { type: 'p', text: 'Components are reusable, self-contained pieces of UI. Data flows **down** via **props** and messages flow **up** via **emitted events**. This is called **one-way data flow**.' },
        { type: 'code', lang: 'vue', code: `<!-- TodoItem.vue -->
<script setup>
const props = defineProps({
  title: { type: String, required: true },
  done: { type: Boolean, default: false }
})
const emit = defineEmits(['toggle', 'remove'])
</script>

<template>
  <li :class="{ done }">
    <input type="checkbox" :checked="done" @change="emit('toggle')" />
    {{ title }}
    <button @click="emit('remove', title)">✕</button>
  </li>
</template>

<!-- Parent.vue -->
<TodoItem
  v-for="t in todos" :key="t.id"
  :title="t.title" :done="t.done"
  @toggle="t.done = !t.done"
  @remove="removeTodo"
/>` },
        { type: 'list', items: [
          '**Never mutate a prop** in the child. Emit an event and let the parent change its own state.',
          '`defineProps` and `defineEmits` are **compiler macros**: no import needed in `<script setup>`.',
          'With TypeScript: `defineProps<{ title: string; done?: boolean }>()`.',
          'Attributes not declared as props (like `class`, `id`) fall through to the root element (`$attrs`).'
        ] }
      ],
      quiz: [
        { q: 'A child component needs to change a value it received as a prop. What should it do?', options: ['Assign to the prop directly', 'Emit an event so the parent updates its state', 'Use v-html', 'Call this.$parent.value = x'], answer: 1, explain: 'Props are read-only. Use events (or v-model, which is built on events).' },
        { q: 'Do you need to import `defineProps` in `<script setup>`?', options: ['Yes, from "vue"', 'No, it is a compiler macro', 'Yes, from "@vue/compiler"', 'Only in TypeScript'], answer: 1, explain: '`defineProps`, `defineEmits`, `defineModel` and others are compile-time macros.' },
        { q: 'What is "one-way data flow"?', options: ['Data can only be fetched once', 'Props flow down from parent to child; children communicate up via events', 'Only the root component holds state', 'Events flow down to children'], answer: 1, explain: 'Parent → child via props, child → parent via events.' }
      ]
    },
    {
      id: 'vue-slots',
      title: 'Slots & provide/inject',
      minutes: 6,
      background: [
        { type: 'p', text: '**Slots** let a parent pass *template content* into a child, which makes components like cards, modals and layouts flexible.' },
        { type: 'code', lang: 'vue', code: `<!-- Card.vue -->
<template>
  <div class="card">
    <header><slot name="header">Default title</slot></header>
    <slot />   <!-- default slot -->
    <footer><slot name="footer" :year="2026" /></footer>
  </div>
</template>

<!-- Usage -->
<Card>
  <template #header>Profile</template>
  <p>Main body content</p>
  <template #footer="{ year }">© {{ year }}</template> <!-- scoped slot -->
</Card>` },
        { type: 'p', text: '**provide / inject** passes data down through many levels without "prop drilling" through every intermediate component.' },
        { type: 'code', lang: 'js', code: `// Ancestor
import { provide, ref } from 'vue'
const theme = ref('dark')
provide('theme', theme)

// Any descendant, however deep
import { inject } from 'vue'
const theme = inject('theme', 'light') // 'light' = default` },
        { type: 'tip', text: 'For app-wide state shared by unrelated components, reach for **Pinia** instead of provide/inject.' }
      ],
      quiz: [
        { q: 'What does `#header` mean in `<template #header>`?', options: ['A CSS id selector', 'Shorthand for v-slot:header (named slot)', 'An HTML anchor', 'A private field'], answer: 1, explain: '`#name` is shorthand for `v-slot:name`.' },
        { q: 'What is a scoped slot?', options: ['A slot with scoped CSS', 'A slot where the child passes data back to the parent-provided template', 'A slot only visible in dev mode', 'A slot inside a v-for'], answer: 1, explain: 'Scoped slots expose child data (slot props) to the slot content.' },
        { q: 'What problem does provide/inject solve?', options: ['Global CSS', 'Prop drilling through many component levels', 'Server-side rendering', 'Lazy loading'], answer: 1, explain: 'It passes data to deep descendants without threading props through each level.' }
      ]
    },
    {
      id: 'vue-lifecycle',
      title: 'Lifecycle hooks & template refs',
      minutes: 5,
      background: [
        { type: 'p', text: 'Each component goes through a lifecycle: it is created, **mounted** into the DOM, **updated** when state changes, and **unmounted** when removed. You can hook into each stage.' },
        { type: 'code', lang: 'vue', code: `<script setup>
import { ref, onMounted, onUpdated, onUnmounted } from 'vue'

const input = ref(null)   // template ref
let timer

onMounted(() => {
  input.value.focus()     // DOM exists now
  timer = setInterval(tick, 1000)
})
onUpdated(() => console.log('re-rendered'))
onUnmounted(() => clearInterval(timer))  // clean up!
</script>

<template>
  <input ref="input" />
</template>` },
        { type: 'list', items: [
          'Order: `setup` → `onBeforeMount` → `onMounted` → (`onBeforeUpdate` → `onUpdated`)* → `onBeforeUnmount` → `onUnmounted`.',
          'Access the DOM in `onMounted` or later, never directly in `setup`.',
          'Always clean up timers, listeners and subscriptions in `onUnmounted` to avoid memory leaks.',
          'Vue 3.5+ adds `useTemplateRef("input")` as an explicit alternative to matching ref names.'
        ] }
      ],
      quiz: [
        { q: 'Where is it safe to access a template ref\'s DOM element?', options: ['At the top of setup', 'In onMounted or later', 'In onBeforeMount', 'In defineProps'], answer: 1, explain: 'The DOM element exists only after the component is mounted.' },
        { q: 'Where should you clear an interval started in onMounted?', options: ['onUpdated', 'onUnmounted', 'onBeforeMount', 'It cleans itself up'], answer: 1, explain: 'Clean up side effects in `onUnmounted` (or `onBeforeUnmount`).' },
        { q: 'Which hook runs after a reactive change re-renders the component?', options: ['onMounted', 'onUpdated', 'onCreated', 'onRendered'], answer: 1, explain: '`onUpdated` runs after the DOM has been patched.' }
      ]
    },
    {
      id: 'vue-composables',
      title: 'Composables',
      minutes: 6,
      demo: 'mouse',
      background: [
        { type: 'p', text: 'A **composable** is a function that uses Composition API features to encapsulate and **reuse stateful logic**. By convention its name starts with `use`.' },
        { type: 'code', lang: 'js', code: `// composables/useMouse.js
import { ref, onMounted, onUnmounted } from 'vue'

export function useMouse() {
  const x = ref(0)
  const y = ref(0)
  const update = (e) => { x.value = e.pageX; y.value = e.pageY }
  onMounted(() => window.addEventListener('mousemove', update))
  onUnmounted(() => window.removeEventListener('mousemove', update))
  return { x, y }
}

// any component
const { x, y } = useMouse()` },
        { type: 'list', items: [
          'Composables replace Vue 2 **mixins**, without their naming collisions and unclear data sources.',
          'Each call creates **fresh state**; state is not shared unless you create it outside the function.',
          'Return an object of **refs** so callers can destructure without losing reactivity.',
          'The **VueUse** library ships 200+ ready-made composables (`useLocalStorage`, `useFetch`, `useDark`…).'
        ] }
      ],
      quiz: [
        { q: 'What is a composable?', options: ['A component with no template', 'A function that encapsulates reusable stateful logic using the Composition API', 'A Vue plugin', 'A CSS utility'], answer: 1, explain: 'Composables are plain functions using ref/computed/lifecycle hooks to share logic.' },
        { q: 'Why do composables usually return refs rather than a reactive object?', options: ['Refs are faster', 'So callers can destructure without losing reactivity', 'reactive cannot be returned', 'It is required by Vite'], answer: 1, explain: 'Destructuring a reactive object loses reactivity; refs stay reactive.' },
        { q: 'Two components each call `useMouse()`. Do they share the same x/y refs?', options: ['Yes', 'No, each call creates its own state', 'Only in production', 'Only if they are siblings'], answer: 1, explain: 'State is created inside the function, so every call gets new state.' }
      ]
    },
    {
      id: 'vue-router',
      title: 'Vue Router basics',
      minutes: 6,
      background: [
        { type: 'p', text: '**Vue Router** is the official router. It maps URLs to components so your SPA can have multiple "pages" without full reloads.' },
        { type: 'code', lang: 'js', code: `// router.js
import { createRouter, createWebHistory } from 'vue-router'
import Home from './views/Home.vue'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Home },
    { path: '/users/:id', component: () => import('./views/User.vue') }, // lazy-loaded
    { path: '/:pathMatch(.*)*', component: NotFound }
  ]
})

// main.js
createApp(App).use(router).mount('#app')` },
        { type: 'code', lang: 'vue', code: `<!-- App.vue -->
<nav>
  <RouterLink to="/">Home</RouterLink>
  <RouterLink :to="{ path: '/users/42' }">User 42</RouterLink>
</nav>
<RouterView />

<!-- User.vue -->
<script setup>
import { useRoute, useRouter } from 'vue-router'
const route = useRoute()     // current location: route.params.id === '42'
const router = useRouter()   // navigation: router.push('/')
</script>` },
        { type: 'list', items: [
          '`<RouterView>` renders the matched component; `<RouterLink>` renders a navigation link.',
          '`useRoute()` reads the current route; `useRouter()` navigates programmatically.',
          '**Navigation guards** like `router.beforeEach((to, from) => ...)` handle auth and redirects.',
          'In **Nuxt**, routes are generated automatically from the `pages/` directory.'
        ] }
      ],
      quiz: [
        { q: 'Which component displays the currently matched route component?', options: ['<RouterLink>', '<RouterView>', '<RoutePage>', '<Outlet>'], answer: 1, explain: '`<RouterView>` is the placeholder for the matched component.' },
        { q: 'How do you read `:id` from `/users/:id`?', options: ['useRouter().id', 'useRoute().params.id', 'this.$id', 'route.query.id'], answer: 1, explain: 'Dynamic segments are in `route.params`. Query strings are in `route.query`.' },
        { q: 'What does `component: () => import("./User.vue")` achieve?', options: ['Server rendering', 'Lazy-loading (code splitting) the route', 'Preloading all routes', 'Nothing, it is invalid'], answer: 1, explain: 'Dynamic imports split the route into its own chunk loaded on demand.' }
      ]
    }
  ]
}
