export default {
  id: 'pinia',
  title: 'Pinia',
  icon: '🍍',
  color: '#f7d336',
  blurb: 'The official state management library for Vue.',
  lessons: [
    {
      id: 'pinia-why',
      title: 'Why a state store?',
      minutes: 4,
      background: [
        { type: 'p', text: 'As apps grow, many unrelated components need the same data: the logged-in user, a shopping cart, feature flags. Passing it through props and events becomes painful. A **store** is a single, shared, reactive source of truth that any component can use.' },
        { type: 'p', text: '**Pinia** is the official state management library for Vue and replaces **Vuex**. It is lightweight (~1.5kb), fully typed, works with both the Options and Composition APIs, and integrates with Vue DevTools (time-travel, state inspection).' },
        { type: 'list', items: [
          'No **mutations**. You change state directly or through **actions**.',
          'No nested modules. Each store is independent, and stores can use each other.',
          'Excellent TypeScript inference with no extra boilerplate.',
          'Works with SSR (Nuxt has a first-class `@pinia/nuxt` module).'
        ] },
        { type: 'code', lang: 'js', code: `// main.js
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'

createApp(App).use(createPinia()).mount('#app')` },
        { type: 'tip', text: 'This learning app uses Pinia too. Your progress lives in `src/stores/progress.js`. Open it to see a real store.' }
      ],
      quiz: [
        { q: 'Which library is Pinia the official successor to?', options: ['Redux', 'Vuex', 'MobX', 'Zustand'], answer: 1, explain: 'Pinia is the officially recommended replacement for Vuex.' },
        { q: 'Which Vuex concept does Pinia remove?', options: ['State', 'Getters', 'Mutations', 'Actions'], answer: 2, explain: 'Pinia has no mutations. Actions (or direct state changes) are enough.' },
        { q: 'How do you install Pinia into a Vue app?', options: ['app.use(createPinia())', 'Vue.use(Pinia)', 'new Pinia.Store()', 'app.provide("pinia")'], answer: 0, explain: '`app.use(createPinia())` registers the root Pinia instance.' }
      ]
    },
    {
      id: 'pinia-define',
      title: 'defineStore & state',
      minutes: 6,
      demo: 'cart',
      background: [
        { type: 'p', text: 'A store is created with `defineStore(id, options)`. The returned function (by convention `useXxxStore`) gives you the store instance when called inside a component.' },
        { type: 'code', lang: 'js', code: `// stores/counter.js
import { defineStore } from 'pinia'

export const useCounterStore = defineStore('counter', {
  state: () => ({
    count: 0,
    name: 'Eduardo'
  })
})` },
        { type: 'code', lang: 'vue', code: `<script setup>
import { useCounterStore } from '@/stores/counter'
const counter = useCounterStore()

counter.count++                               // direct mutation is allowed
counter.$patch({ count: 10, name: 'Ada' })    // patch several at once
counter.$patch(state => { state.count *= 2 }) // function form
counter.$reset()                              // back to initial state (options stores)
</script>

<template>{{ counter.name }}: {{ counter.count }}</template>` },
        { type: 'list', items: [
          '`state` must be a **function** returning the initial state (so each request/app gets fresh state in SSR).',
          'The store id (`"counter"`) must be **unique**. DevTools uses it as the store name.',
          'The store is created lazily the first time `useCounterStore()` is called.',
          '`store.$subscribe(cb)` reacts to any state change, which is useful for persistence.'
        ] }
      ],
      quiz: [
        { q: 'Why must `state` be a function in an options store?', options: ['For performance', 'To return fresh state per app/request (important for SSR)', 'Because arrow functions are required', 'It does not have to be'], answer: 1, explain: 'A factory function avoids sharing state across instances/requests.' },
        { q: 'How do you update multiple state properties in one change?', options: ['store.$set()', 'store.$patch({...})', 'store.commit()', 'store.update()'], answer: 1, explain: '`$patch` applies multiple changes as one grouped mutation.' },
        { q: 'What does `store.$reset()` do?', options: ['Deletes the store', 'Resets state to its initial value', 'Reloads the page', 'Clears localStorage'], answer: 1, explain: '`$reset` re-runs the `state()` function. In setup stores, you must implement it yourself.' }
      ]
    },
    {
      id: 'pinia-getters',
      title: 'Getters',
      minutes: 5,
      background: [
        { type: 'p', text: '**Getters** are the store equivalent of **computed** properties: cached values derived from state.' },
        { type: 'code', lang: 'js', code: `export const useCartStore = defineStore('cart', {
  state: () => ({ items: [] }),
  getters: {
    count: (state) => state.items.length,
    total: (state) => state.items.reduce((s, i) => s + i.price * i.qty, 0),

    // use another getter via "this" (regular function, not arrow)
    totalWithTax() {
      return this.total * 1.2
    },

    // getter that accepts an argument: return a function (NOT cached)
    byId: (state) => (id) => state.items.find(i => i.id === id)
  }
})` },
        { type: 'list', items: [
          'Access getters like properties: `cart.total`, not `cart.total()`.',
          'Arrow-function getters receive `state`; regular-function getters can use `this` to access other getters.',
          'Getters that return a function can take arguments, but are no longer cached.',
          'Getters can read other stores: `const user = useUserStore()` inside the getter.'
        ] }
      ],
      quiz: [
        { q: 'Getters are most similar to which Vue concept?', options: ['watch', 'computed', 'methods', 'props'], answer: 1, explain: 'Getters are cached derived values, like `computed`.' },
        { q: 'How do you pass an argument to a getter?', options: ['getters cannot take arguments', 'Make the getter return a function', 'Use store.getter(arg) directly', 'Use $patch'], answer: 1, explain: 'Return a function: `byId: (state) => (id) => ...`. Note that it is no longer cached.' },
        { q: 'To use `this` to access another getter, the getter must be…', options: ['An arrow function', 'A regular function', 'Async', 'Defined in state'], answer: 1, explain: 'Arrow functions do not bind `this`.' }
      ]
    },
    {
      id: 'pinia-actions',
      title: 'Actions (sync & async)',
      minutes: 6,
      background: [
        { type: 'p', text: '**Actions** are the store equivalent of **methods**. They hold business logic, can be **async**, and modify state through `this`.' },
        { type: 'code', lang: 'js', code: `export const useUserStore = defineStore('user', {
  state: () => ({ user: null, loading: false, error: null }),
  actions: {
    async login(email, password) {
      this.loading = true
      this.error = null
      try {
        this.user = await api.login(email, password)
      } catch (e) {
        this.error = e.message
        throw e
      } finally {
        this.loading = false
      }
    },
    logout() {
      this.user = null
      useCartStore().clear()  // actions can call other stores
    }
  }
})` },
        { type: 'code', lang: 'js', code: `// listen to every action call (logging, analytics, error reporting)
userStore.$onAction(({ name, args, after, onError }) => {
  const start = Date.now()
  after(() => console.log(name, 'took', Date.now() - start, 'ms'))
  onError((err) => console.error(name, 'failed', err))
})` },
        { type: 'tip', text: 'Keep components thin: put API calls and multi-step state changes in actions, and keep templates and event handlers simple.' }
      ],
      quiz: [
        { q: 'Can Pinia actions be async?', options: ['No', 'Yes, they can return promises and use await', 'Only with a plugin', 'Only in setup stores'], answer: 1, explain: 'Actions are plain functions and can be async.' },
        { q: 'Inside an options-store action, how do you access state?', options: ['state.count', 'this.count', 'store.state.count', 'context.state.count'], answer: 1, explain: 'Actions access state, getters and other actions through `this`.' },
        { q: 'What does `$onAction` let you do?', options: ['Define new actions', 'Subscribe to action calls (before/after/errors)', 'Cancel state changes', 'Undo actions'], answer: 1, explain: '`$onAction` subscribes to action invocations with `after` and `onError` hooks.' }
      ]
    },
    {
      id: 'pinia-setup',
      title: 'Setup stores & storeToRefs',
      minutes: 6,
      background: [
        { type: 'p', text: 'Besides the options syntax, Pinia supports **setup stores**: pass a function written just like a component\'s `setup()`.' },
        { type: 'code', lang: 'js', code: `import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useCounterStore = defineStore('counter', () => {
  const count = ref(0)                          // state
  const double = computed(() => count.value * 2) // getter
  function increment() { count.value++ }         // action

  return { count, double, increment } // must return all state!
})` },
        { type: 'list', items: [
          '`ref()` → state, `computed()` → getters, `function` → actions.',
          'You must **return every piece of state** for DevTools, SSR and plugins to see it.',
          'Setup stores can use composables (e.g. `useRoute()`, VueUse) and `watch`.',
          '`$reset()` is not built in for setup stores. Write your own `reset` action.'
        ] },
        { type: 'p', text: 'The store is a reactive object, so **destructuring breaks reactivity**. Use `storeToRefs()` for state and getters; actions can be destructured directly.' },
        { type: 'code', lang: 'js', code: `import { storeToRefs } from 'pinia'
const store = useCounterStore()

const { count, double } = storeToRefs(store) // reactive refs ✅
const { increment } = store                    // actions are fine ✅
// const { count } = store                     // ❌ not reactive` }
      ],
      quiz: [
        { q: 'In a setup store, what does `computed()` become?', options: ['State', 'A getter', 'An action', 'A plugin'], answer: 1, explain: 'ref → state, computed → getter, function → action.' },
        { q: '`const { count } = useCounterStore()`. Is `count` reactive?', options: ['Yes', 'No, use storeToRefs()', 'Only in templates', 'Only for setup stores'], answer: 1, explain: 'Destructuring loses reactivity. `storeToRefs` converts state/getters to refs.' },
        { q: 'What must a setup store do with its state refs?', options: ['Freeze them', 'Return them all', 'Export them separately', 'Wrap them in reactive()'], answer: 1, explain: 'Unreturned state is invisible to DevTools, SSR hydration and plugins.' },
        { q: 'Is it OK to destructure actions from a store directly?', options: ['Yes, actions are bound to the store', 'No, use storeToRefs', 'Only async actions', 'Only in options stores'], answer: 0, explain: 'Actions are bound to the store and can be destructured safely.' }
      ]
    },
    {
      id: 'pinia-plugins',
      title: 'Plugins & persistence',
      minutes: 5,
      background: [
        { type: 'p', text: 'Pinia **plugins** are functions that run for every store, letting you add properties, wrap actions or persist state.' },
        { type: 'code', lang: 'js', code: `// A real plugin from this app: src/stores/persist.js
export function persistPlugin({ store, options }) {
  if (!options.persist) return
  const key = 'vuelearn:' + store.$id
  const saved = localStorage.getItem(key)
  if (saved) store.$patch(JSON.parse(saved))
  store.$subscribe((_m, state) => {
    localStorage.setItem(key, JSON.stringify(state))
  })
}

pinia.use(persistPlugin)

// opt in from a store
defineStore('progress', { state: ..., persist: true })` },
        { type: 'list', items: [
          'A plugin receives `{ pinia, app, store, options }`.',
          'Returning an object from a plugin adds those properties to every store.',
          'The popular `pinia-plugin-persistedstate` package does this with many options.',
          'Testing: `@pinia/testing` provides `createTestingPinia()` to stub actions in unit tests.'
        ] }
      ],
      quiz: [
        { q: 'How is a plugin registered?', options: ['defineStore({ plugins })', 'pinia.use(plugin)', 'app.plugin(pinia)', 'store.$use(plugin)'], answer: 1, explain: 'Plugins are added to the Pinia instance with `pinia.use()`.' },
        { q: 'Which store method is ideal for persisting every state change?', options: ['$onAction', '$subscribe', '$patch', '$dispose'], answer: 1, explain: '`$subscribe` fires after each state mutation.' },
        { q: 'Which package helps unit-test components that use stores?', options: ['@pinia/testing', 'pinia-mock', 'vue-test-store', 'vitest-pinia'], answer: 0, explain: '`@pinia/testing` provides `createTestingPinia()`.' }
      ]
    }
  ]
}
