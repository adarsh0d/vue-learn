export default [
  {
    id: 'pinia-internals',
    level: 'advanced',
    title: 'How Pinia works inside',
    minutes: 10,
    background: [
      { type: 'p', text: 'Pinia is small because it reuses Vue\'s reactivity. Knowing its shape explains most of its rules.' },
      { type: 'list', items: [
        '`createPinia()` creates a root object holding `pinia.state`, a `ref({})` containing **every store\'s state keyed by id**, a registry of instantiated stores (`pinia._s`, a Map), and an `effectScope` that owns all stores.',
        '`defineStore()` returns a `useStore` function; **nothing is created until it is first called**. On first call the store is built inside its own child effectScope and cached in `_s`, so subsequent calls return the same instance.',
        'An **options store** is converted to a setup store internally: state → refs bound to `pinia.state.value[id]`, getters → `computed`, actions → wrapped functions (to support `$onAction`).',
        'The store itself is a `reactive()` object, so refs inside it are **unwrapped**. That is why you write `store.count`, not `store.count.value`, and why destructuring loses reactivity.',
        '`storeToRefs(store)` iterates the store\'s raw object and creates refs only for **state and getters** (skipping functions), via `toRef`.'
      ] },
      { type: 'code', lang: 'js', code: `const pinia = createPinia()
app.use(pinia)

const counter = useCounterStore()
pinia.state.value.counter            // { count: 0 }: the same data as counter.$state
counter.$state === pinia.state.value.counter   // true (reactive identity aside)

// Replace whole state (keeps reactivity): used by SSR hydration & devtools
pinia.state.value = JSON.parse(serializedState)

// Dispose a store (tests, micro-frontends)
counter.$dispose()                   // stops its effectScope, removes from registry` },
      { type: 'deep', title: 'Under the hood: why setup stores must return all state', blocks: [
        { type: 'p', text: 'For a setup store, Pinia inspects the returned object: refs/reactives that are not computed become **state** and are written into `pinia.state.value[id]`. A ref you keep private is never registered, so **SSR serialisation, DevTools, `$patch`, `$subscribe` and plugins cannot see it**. It also becomes a module-like private variable that can leak across requests if created outside the setup function.' }
      ] },
      { type: 'staff', text: 'Because state for every store lives in **one serialisable tree** (`pinia.state`), you get time-travel debugging, SSR hydration and persistence almost for free. The cost of that design is that **state must be serialisable** (no class instances, functions or DOM nodes in state). Enforce that in code review.' }
    ],
    quiz: [
      { q: 'When is a store instance created?', options: ['When defineStore() runs at import time', 'The first time useXxxStore() is called', 'When app.use(pinia) runs', 'On every call to useXxxStore()'], answer: 1, explain: 'Stores are lazy and cached per pinia instance.' },
      { q: 'Why can you write `store.count` instead of `store.count.value`?', options: ['Pinia converts refs to plain values', 'The store is a reactive() object, which unwraps refs', 'Getters are used internally', 'It is a template-only feature'], answer: 1, explain: 'reactive() unwraps nested refs on access.' },
      { q: 'Where does Pinia keep all store state?', options: ['In localStorage', 'In pinia.state, a single ref keyed by store id', 'In each component', 'In a WeakMap per component'], answer: 1, explain: 'A single state tree enables SSR hydration, devtools and $state replacement.' },
      { q: 'A setup store keeps `const secret = ref(1)` but doesn\'t return it. What breaks?', options: ['Nothing', 'SSR hydration, devtools and plugins cannot see it as state', 'The store throws', 'It becomes a getter'], answer: 1, explain: 'Only returned refs are registered as state.' },
      { q: 'Why should store state avoid class instances and functions?', options: ['Pinia throws', 'State must be serialisable for SSR, devtools and persistence', 'They are slower', 'TypeScript forbids it'], answer: 1, explain: 'Non-serialisable state breaks hydration and time-travel.' }
    ]
  },
  {
    id: 'pinia-architecture',
    level: 'staff',
    title: 'Store architecture at scale',
    minutes: 13,
    background: [
      { type: 'p', text: 'The most common large-app mistake is putting **everything** in global stores. Decide by asking: *who owns this data, and how long does it live?*' },
      { type: 'table', head: ['Kind of state', 'Best home', 'Why'], rows: [
        ['Server data (lists, entities)', 'A server-state cache (Pinia Colada, TanStack Query, Nuxt useAsyncData)', 'Caching, dedupe, refetch, staleness are solved problems'],
        ['Global client state (session, cart, preferences)', 'Pinia store', 'Shared, long-lived, needs devtools/SSR'],
        ['URL-shareable state (filters, page, tab)', 'The route query', 'Back button, deep links, sharing'],
        ['Form/draft state', 'Local component state or a form library', 'Short-lived, owned by one screen'],
        ['Reusable logic without shared state', 'Composable', 'Each call gets its own state']
      ] },
      { type: 'h', text: 'Normalise entity data' },
      { type: 'code', lang: 'ts', code: `// ❌ Nested duplicates: the same user lives in 3 places
posts: [{ id: 1, author: { id: 7, name: 'Ada' }, comments: [{ author: { id: 7, ... } }] }]

// ✅ Normalised: one source of truth per entity
export const useEntities = defineStore('entities', () => {
  const users = ref<Record<number, User>>({})
  const posts = ref<Record<number, Post>>({})    // post.authorId instead of post.author
  const postWithAuthor = computed(() => (id: number) => {
    const p = posts.value[id]; return p && { ...p, author: users.value[p.authorId] }
  })
  function upsertUsers(list: User[]) { for (const u of list) users.value[u.id] = u }
  return { users, posts, postWithAuthor, upsertUsers }
})` },
      { type: 'h', text: 'Composing stores safely' },
      { type: 'code', lang: 'ts', code: `export const useCartStore = defineStore('cart', () => {
  const user = useUserStore()        // ✅ use another store at the top of setup
  const items = ref<Item[]>([])
  const canCheckout = computed(() => user.isLoggedIn && items.value.length > 0)
  return { items, canCheckout }
})

// ⚠️ Circular: A reads B's state in setup AND B reads A's state in setup → infinite loop.
// Fix: only access the other store inside getters/actions, or extract shared state into C.` },
      { type: 'list', items: [
        'Organise stores **by domain** (`useCartStore`, `useCatalogStore`), not by technical layer.',
        'Keep stores free of UI concerns (no toasts, router pushes or DOM). Return results and let the component decide.',
        'Expose a **minimal public API**; wrap state in `readonly()` if consumers must go through actions.',
        'Stores are singletons per app, which makes them a poor fit for "one per tab/panel" state. Use a store factory (`defineStore("editor-" + id, ...)`) or a composable with provide/inject.'
      ] },
      { type: 'staff', text: 'Heuristic for reviews: if a store\'s actions are mostly `fetchX()` + `loading` + `error` flags, it is a hand-rolled, incomplete query cache. Moving that to a server-state library usually deletes code **and** fixes staleness bugs, and leaves Pinia for real client state.' }
    ],
    quiz: [
      { q: 'Where should "current table filters that users want to share via link" live?', options: ['A Pinia store', 'The route query string', 'localStorage', 'A component ref'], answer: 1, explain: 'URL state supports deep links, back/forward and sharing.' },
      { q: 'Why normalise entities in a store?', options: ['To reduce bundle size', 'To have one source of truth per entity, so updates are consistent everywhere', 'Pinia requires it', 'To enable SSR'], answer: 1, explain: 'Duplicated nested copies drift apart after updates.' },
      { q: 'Two stores read each other\'s state at the top level of their setup functions. Likely result?', options: ['Works fine', 'Circular dependency / infinite recursion during creation', 'Type error only', 'They merge'], answer: 1, explain: 'Access the other store lazily inside getters/actions, or extract the shared part.' },
      { q: 'You need independent editor state for each of several open documents. Best approach?', options: ['One global store with if/else', 'A store factory with dynamic ids, or a composable provided per editor', 'Global variables', 'localStorage'], answer: 1, explain: 'Plain stores are singletons. Use parameterised ids or scoped composables.' },
      { q: 'A store is mostly `fetchUsers`, `loading`, `error`, `lastFetched`. What is the staff-level suggestion?', options: ['Add more flags', 'Move it to a server-state/query cache library', 'Split it into 4 stores', 'Persist it in localStorage'], answer: 1, explain: 'Server state has caching/invalidation needs that query libraries already solve.' }
    ]
  },
  {
    id: 'pinia-ssr',
    level: 'staff',
    title: 'SSR, hydration & cross-request safety',
    minutes: 12,
    background: [
      { type: 'p', text: 'On the server, **one Node process serves many users**. Anything module-level is shared by all of them. Pinia avoids leaks by keeping state on the `pinia` instance, and you must create **one pinia per request**.' },
      { type: 'code', lang: 'ts', code: `// entry-server.ts (manual Vite SSR; Nuxt's @pinia/nuxt does this for you)
export async function render(url: string) {
  const app = createSSRApp(App)
  const pinia = createPinia()          // fresh per request!
  app.use(pinia)
  const html = await renderToString(app)
  // devalue (not JSON.stringify) handles Dates/Maps and escapes </script> safely
  const state = devalue.uneval(pinia.state.value)
  return { html, stateScript: 'window.__PINIA__=' + state }
}

// entry-client.ts
const pinia = createPinia()
pinia.state.value = window.__PINIA__     // hydrate BEFORE any useStore() call
createSSRApp(App).use(pinia).mount('#app')` },
      { type: 'h', text: 'Using stores outside components' },
      { type: 'code', lang: 'ts', code: `// ❌ At module level: runs before app.use(pinia), and in SSR it binds to the wrong request
const user = useUserStore()

// ✅ Inside a guard or function: runs after pinia is installed
router.beforeEach((to) => {
  const user = useUserStore()        // works in SPA (active pinia is set)
  if (to.meta.auth && !user.isLoggedIn) return '/login'
})

// ✅ In SSR code outside components, pass the instance explicitly
const user = useUserStore(pinia)` },
      { type: 'code', lang: 'ts', code: `// Client-only state inside a setup store: don't overwrite it with server state
import { skipHydrate } from 'pinia'
import { useLocalStorage } from '@vueuse/core'

export const usePrefs = defineStore('prefs', () => {
  const theme = useLocalStorage('theme', 'light')
  return { theme: skipHydrate(theme) }
})` },
      { type: 'warn', text: 'Security: never inject state with `JSON.stringify` straight into a `<script>` tag. A user-controlled string containing `</script><script>…` becomes **stored XSS**. Use a serialiser that escapes (devalue, `serialize-javascript`). Also keep **secrets out of store state**, because everything in it is sent to the browser.' },
      { type: 'staff', text: 'The cross-request pollution bug class (user A sees user B\'s data) is rare, severe and hard to reproduce locally because you are the only user. Guard against it structurally: lint against module-level `ref()`/`reactive()` in shared code, and load test SSR with two concurrent sessions in CI for critical pages.' }
    ],
    quiz: [
      { q: 'Why must SSR create a new pinia per request?', options: ['Performance', 'Otherwise state is shared between different users\' requests', 'Pinia throws otherwise', 'For devtools'], answer: 1, explain: 'A single server process handles concurrent users.' },
      { q: 'On the client, when must `pinia.state.value` be set from the server payload?', options: ['After mounting', 'Before any store is used', 'In onMounted of App', 'It is optional'], answer: 1, explain: 'Stores read initial state from pinia.state on creation.' },
      { q: 'Why is `JSON.stringify(state)` inside a `<script>` tag dangerous?', options: ['It is slow', 'Strings containing `</script>` can break out and execute code (XSS)', 'It loses numbers', 'Browsers reject it'], answer: 1, explain: 'Use an escaping serialiser such as devalue.' },
      { q: 'What does `skipHydrate()` do?', options: ['Skips SSR rendering', 'Marks a state ref so it is not overwritten by server state on hydration', 'Disables a store', 'Skips devtools'], answer: 1, explain: 'Useful for client-only values like localStorage-backed refs.' },
      { q: 'Where is calling `useUserStore()` problematic?', code: `// router.ts
import { useUserStore } from './stores/user'
const user = useUserStore()        // (A)
router.beforeEach(() => { const u = useUserStore() })   // (B)`, options: ['(A), at module level before pinia is active', '(B)', 'Both', 'Neither'], answer: 0, explain: 'Module-level calls may run before app.use(pinia) and are shared across SSR requests.' }
    ]
  },
  {
    id: 'pinia-plugins-advanced',
    level: 'advanced',
    title: 'Typed plugins, undo/redo & HMR',
    minutes: 11,
    background: [
      { type: 'code', lang: 'ts', code: `// A typed plugin adding custom options and properties
import 'pinia'
declare module 'pinia' {
  export interface DefineStoreOptionsBase<S, Store> {
    debounce?: Partial<Record<keyof StoreActions<Store>, number>>
  }
  export interface PiniaCustomProperties {
    readonly $createdAt: Date
  }
}

pinia.use(({ store, options }) => {
  if (options.debounce) {
    // wrap matching actions with debounce
    return Object.fromEntries(Object.entries(options.debounce)
      .map(([action, ms]) => [action, debounce(store[action], ms)]))
  }
})
pinia.use(() => ({ $createdAt: new Date() }))` },
      { type: 'h', text: 'Undo / redo with $subscribe' },
      { type: 'code', lang: 'ts', code: `export function useHistory(store, limit = 50) {
  const past = [], future = []
  let applying = false
  store.$subscribe((_m, state) => {
    if (applying) return
    past.push(structuredClone(toRaw(state)))
    if (past.length > limit) past.shift()
    future.length = 0
  }, { flush: 'sync' })
  return {
    undo() { if (past.length < 2) return; future.push(past.pop()); apply(past.at(-1)) },
    redo() { const s = future.pop(); if (s) { past.push(s); apply(s) } }
  }
  function apply(s) { applying = true; store.$patch(structuredClone(s)); applying = false }
}` },
      { type: 'code', lang: 'ts', code: `// Hot Module Replacement: keep state while editing store code (Vite)
import { defineStore, acceptHMRUpdate } from 'pinia'
export const useTodos = defineStore('todos', { /* ... */ })
if (import.meta.hot) import.meta.hot.accept(acceptHMRUpdate(useTodos, import.meta.hot))` },
      { type: 'list', items: [
        '`$subscribe` gives `mutation.type`: `"direct"`, `"patch object"` or `"patch function"`. `$patch` groups changes into one notification.',
        '`$subscribe` options: `{ detached: true }` keeps it alive after the component unmounts, and `flush` works like watchers.',
        '`$onAction` gives `name`, `args`, `store`, `after(result => …)`, `onError(err => …)`. It is ideal for logging, analytics, retries and optimistic-update rollbacks.',
        'Return values from a plugin are merged into the store **and** show in devtools; assigning to `store.x` directly does not.'
      ] },
      { type: 'staff', text: 'Plugins are a cross-cutting-concerns tool (logging, persistence, telemetry, error reporting). Keep business logic out of them, and document every custom option, because hidden plugin behaviour surprises new team members.' }
    ],
    quiz: [
      { q: 'How do you add a typed `$createdAt` property to all stores?', options: ['Edit node_modules', 'Augment PiniaCustomProperties and return it from a plugin', 'Use globalProperties', 'Add it to each store'], answer: 1, explain: 'Module augmentation plus a plugin returning the property.' },
      { q: 'What does `acceptHMRUpdate` provide?', options: ['SSR support', 'Hot-reloading store definitions without losing state', 'Persistence', 'Undo/redo'], answer: 1, explain: 'It swaps the store implementation during Vite HMR.' },
      { q: 'Which hook is best for rolling back an optimistic update when an action fails?', options: ['$subscribe', '$onAction with onError', '$reset', 'watch'], answer: 1, explain: '$onAction exposes after/onError around each action call.' },
      { q: 'Why might an undo stack need `{ flush: "sync" }` on $subscribe?', options: ['Required by Pinia', 'To capture every state change individually instead of a batched final state', 'For SSR', 'For performance'], answer: 1, explain: 'Default flush batches, so intermediate states would be missed.' }
    ]
  },
  {
    id: 'pinia-testing',
    level: 'advanced',
    title: 'Testing stores & components that use them',
    minutes: 9,
    background: [
      { type: 'code', lang: 'ts', code: `// Unit-testing a store directly
import { setActivePinia, createPinia } from 'pinia'
beforeEach(() => setActivePinia(createPinia()))     // fresh state per test

it('adds items', () => {
  const cart = useCartStore()
  cart.add({ id: 1, price: 10 })
  expect(cart.total).toBe(10)
})` },
      { type: 'code', lang: 'ts', code: `// Component tests with a stubbed pinia
import { createTestingPinia } from '@pinia/testing'
import { vi } from 'vitest'

const wrapper = mount(CartButton, {
  global: { plugins: [createTestingPinia({
    createSpy: vi.fn,
    initialState: { cart: { items: [{ id: 1, price: 10, qty: 2 }] } },
    // stubActions: true (default) → actions are spies that do nothing
  })] }
})
const cart = useCartStore()            // the same testing instance
await wrapper.get('button').trigger('click')
expect(cart.checkout).toHaveBeenCalledOnce()

// getters can be overridden in tests
cart.total = 999` },
      { type: 'list', items: [
        '`stubActions: false` runs real actions (integration style); keep the default for isolated component tests.',
        'Mock the API layer (MSW or an injected client) rather than store internals when testing actions.',
        'For setup stores using composables like `useRoute()`, provide those dependencies or mock their modules.'
      ] },
      { type: 'staff', text: 'Make stores easy to test by **injecting dependencies** (API clients) instead of importing singletons deep inside actions. Taken further, this is the same seam you need for running the same stores in SSR, Storybook and tests.' }
    ],
    quiz: [
      { q: 'What does `setActivePinia(createPinia())` in beforeEach achieve?', options: ['Enables devtools', 'A fresh, isolated store state for each test', 'Mocks all actions', 'Loads persisted state'], answer: 1, explain: 'Without it, state leaks between tests.' },
      { q: 'By default, what happens to actions under `createTestingPinia()`?', options: ['They run normally', 'They are replaced with spies that do not execute', 'They throw', 'They are removed'], answer: 1, explain: 'stubActions defaults to true.' },
      { q: 'How do you start a component test with a pre-filled store?', options: ['Call actions in beforeAll', 'initialState option in createTestingPinia', 'Edit localStorage', 'It is impossible'], answer: 1, explain: 'initialState is keyed by store id.' }
    ]
  },
  {
    id: 'pinia-server-state',
    level: 'staff',
    title: 'Server state, caching & optimistic updates',
    minutes: 12,
    background: [
      { type: 'p', text: '**Server state** is a cache of data owned by the backend. It is shared, can go stale and needs revalidation. **Client state** is owned by the UI. Mixing them in hand-written store actions leads to duplicated loading flags, stale screens and race conditions.' },
      { type: 'code', lang: 'ts', code: `// Pinia Colada: the Pinia team's data-fetching layer
import { useQuery, useMutation, useQueryCache } from '@pinia/colada'

const { data: todos, status, error, refresh } = useQuery({
  key: () => ['todos', filter.value],      // cache key (getter → refetches when filter changes)
  query: () => api.getTodos(filter.value),
  staleTime: 30_000                        // fresh for 30s → no refetch on remount
})

const queryCache = useQueryCache()
const { mutate: addTodo } = useMutation({
  mutation: (text: string) => api.addTodo(text),
  onMutate(text) {                         // optimistic update
    const key = ['todos', filter.value]
    const prev = queryCache.getQueryData(key)
    queryCache.setQueryData(key, [...(prev ?? []), { id: 'tmp', text }])
    return { prev, key }
  },
  onError(_e, _vars, ctx) { queryCache.setQueryData(ctx.key, ctx.prev) },  // rollback
  onSettled() { queryCache.invalidateQueries({ key: ['todos'] }) }        // refetch truth
})` },
      { type: 'list', items: [
        'Core features you don\'t want to hand-roll: **dedupe** of concurrent requests, **stale-while-revalidate**, cache invalidation by key prefix, retry/backoff, refetch on focus/reconnect, SSR hydration, garbage collection of unused entries.',
        '**Cache keys** are your API: design them hierarchically (`["todos", "list", filters]`, `["todos", "detail", id]`) so you can invalidate precisely.',
        '**Optimistic updates** make UIs feel instant but need rollback and a final revalidation. Use them where failure is rare and reversible (likes, toggles), not for payments.',
        'Alternatives: TanStack Query (`@tanstack/vue-query`), and in Nuxt, `useAsyncData` with keys plus `refreshNuxtData`.'
      ] },
      { type: 'staff', text: 'Adopting a server-state library is an **architecture decision**: write an ADR covering key conventions, default `staleTime`, error/retry policy, and what stays in Pinia. The biggest wins come from consistency across teams, not from the library itself.' }
    ],
    quiz: [
      { q: 'Which is server state?', options: ['Is the sidebar open?', 'The list of invoices from the API', 'Current dark-mode preference', 'Text typed in a draft'], answer: 1, explain: 'Data owned by the backend that the client caches.' },
      { q: 'What does `staleTime: 30_000` do?', options: ['Deletes data after 30s', 'Treats cached data as fresh for 30s, avoiding refetches', 'Times out requests after 30s', 'Polls every 30s'], answer: 1, explain: 'Within staleTime, the cache is used without revalidation.' },
      { q: 'An optimistic update fails on the server. What should happen?', options: ['Nothing', 'Roll back to the previous cache value and revalidate', 'Reload the page', 'Retry forever'], answer: 1, explain: 'Restore the snapshot taken in onMutate, then refetch the truth.' },
      { q: 'Why design hierarchical cache keys like ["todos", "detail", id]?', options: ['Shorter URLs', 'So you can invalidate groups precisely (all todos vs one detail)', 'Required by HTTP', 'For SEO'], answer: 1, explain: 'Prefix-based invalidation depends on a deliberate key structure.' },
      { q: 'Where are optimistic updates a poor fit?', options: ['Liking a post', 'Toggling a todo', 'Submitting a payment', 'Starring a repo'], answer: 2, explain: 'High-stakes, non-reversible actions should wait for server confirmation.' }
    ]
  }
]
