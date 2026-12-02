// Vue: Advanced & Staff-level lessons.
// Block types: h, p, code, list, tip, warn, staff, deep { title, blocks }, table { head, rows }
// Question may carry `code` (shown above the options).
export default [
  {
    id: 'vue-reactivity-internals',
    level: 'staff',
    title: 'Reactivity internals: track, trigger & effects',
    minutes: 14,
    background: [
      { type: 'p', text: 'Every reactive feature in Vue (templates, `computed`, `watch`) is built on one primitive: a **reactive effect**. An effect is a function that Vue runs while recording which reactive properties it reads. When any of those properties is written, Vue re-runs (or schedules) the effect.' },
      { type: 'h', text: 'The core loop' },
      { type: 'code', lang: 'js', code: `// A deliberately tiny model of Vue's reactivity (not the real source)
let activeEffect = null
const targetMap = new WeakMap()   // target -> Map(key -> Set(effect))

function track(target, key) {
  if (!activeEffect) return
  let depsMap = targetMap.get(target)
  if (!depsMap) targetMap.set(target, (depsMap = new Map()))
  let dep = depsMap.get(key)
  if (!dep) depsMap.set(key, (dep = new Set()))
  dep.add(activeEffect)
}

function trigger(target, key) {
  targetMap.get(target)?.get(key)?.forEach(effect => effect.scheduler
    ? effect.scheduler()   // e.g. queue a component re-render
    : effect.run())
}

function reactive(obj) {
  return new Proxy(obj, {
    get(t, k, r) { track(t, k); const v = Reflect.get(t, k, r)
      return typeof v === 'object' && v !== null ? reactive(v) : v },  // lazy deep conversion
    set(t, k, v, r) { const old = t[k]; const ok = Reflect.set(t, k, v, r)
      if (!Object.is(old, v)) trigger(t, k); return ok }
  })
}` },
      { type: 'list', items: [
        '**Dependency collection is dynamic.** An effect re-collects its dependencies on every run, so `v-if` branches that are not taken are not tracked.',
        '**Deep conversion is lazy.** Nested objects become proxies only when accessed, which keeps `reactive(hugeObject)` cheap until you touch it.',
        '`ref()` uses a getter/setter on `.value` (a class with `get value()` / `set value()`), not a Proxy. That is why primitives work.',
        '`Object.is` is used for change detection: setting the same value does not trigger, and `NaN → NaN` is not considered a change.',
        'Array mutators (`push`, `splice`…) are instrumented so that they don\'t track `length` reads and cause infinite loops.'
      ] },
      { type: 'deep', title: 'Under the hood: Vue 3.4 & 3.5 changes', blocks: [
        { type: 'p', text: '**Vue 3.4** made `computed` "stable": a computed value only triggers its dependents when its *result actually changes*, not just when its dependencies change. A `computed(() => list.value.length > 0)` no longer re-renders the component each time an item is added.' },
        { type: 'p', text: '**Vue 3.5** rewrote the internals around **version counting** and a **doubly-linked list** of dependency links (similar to Preact Signals). Each dep has a version number; a computed checks whether any source version changed before recomputing. Vue reports roughly **56% less memory** and large speedups for deep reactive arrays. The public API did not change.' },
        { type: 'p', text: 'Computed values are **lazy and pull-based**: a write marks them dirty, but they only recompute when read. Effects (render, watchers) are **push-based** via the scheduler.' }
      ] },
      { type: 'staff', text: 'Why this matters in reviews: most "Vue is slow" reports come from **over-tracking** (a giant object made deeply reactive), **unstable computed results** (returning a new array/object every time, which always counts as "changed"), and **effects that read more than they need**. Knowing track/trigger lets you reason about exactly which component re-renders and why.' },
      { type: 'warn', text: 'Reactivity is lost when you read a value **outside** an effect and pass the plain value along, for example `const n = state.count` or destructuring props. The effect never saw the property access, so it can never be triggered by it.' }
    ],
    quiz: [
      { q: 'What does `track()` record?', options: ['Every write to an object', 'That the currently running effect depends on target[key]', 'The previous value of a property', 'Which component owns the object'], answer: 1, explain: 'track links the active effect to the (target, key) pair being read; trigger later uses that map.' },
      { q: 'Given `const show = ref(false)`, does this render effect depend on `user.name`?', code: `<p v-if="show">{{ user.name }}</p>`, options: ['Yes, always', 'No, only once `show` becomes true and the branch runs', 'Only in production', 'Only if user is reactive()'], answer: 1, explain: 'Dependencies are collected dynamically per run. Untaken branches are not read, so they are not tracked.' },
      { q: 'Why can `ref()` hold primitives while `reactive()` cannot?', options: ['ref uses a Proxy on the number', 'ref wraps the value in an object with a tracked .value getter/setter', 'reactive is deprecated', 'Primitives are converted to strings'], answer: 1, explain: 'Proxies need an object target. ref is an object whose `.value` accessor calls track/trigger.' },
      { q: 'What did Vue 3.4 change about `computed`?', options: ['It became async', 'It only triggers dependents if its value actually changed', 'It is now eager', 'It no longer caches'], answer: 1, explain: 'Computed stability: if the recomputed value is the same (Object.is), dependents are not triggered.' },
      { q: 'A computed returns `items.value.filter(i => i.active)`. Why might it still cause re-renders even when the active set is unchanged?', options: ['filter is not reactive', 'It returns a new array each time, so Object.is sees a change', 'Computed cannot use filter', 'It is never cached'], answer: 1, explain: 'A fresh array is always a "new" value. Stable results (primitives, or returning the old value when equal) avoid downstream triggers.' },
      { q: 'Are computed values push-based or pull-based in Vue?', options: ['Push: recomputed immediately on every write', 'Pull: marked dirty on write, recomputed lazily when read', 'Neither: they poll', 'Push in dev, pull in prod'], answer: 1, explain: 'Computed is lazy. Only effects such as render and watchers are scheduled eagerly.' }
    ]
  },
  {
    id: 'vue-scheduler',
    level: 'advanced',
    title: 'Scheduler, nextTick & watcher timing',
    minutes: 10,
    background: [
      { type: 'p', text: 'Vue does **not** update the DOM synchronously when state changes. Writes queue jobs, and the scheduler flushes them in a **microtask**. Many changes in the same tick result in a single re-render per component.' },
      { type: 'code', lang: 'js', code: `import { ref, nextTick } from 'vue'

const count = ref(0)
async function increment() {
  count.value++
  count.value++
  count.value++                 // one render, not three
  console.log(el.textContent)   // still the OLD DOM
  await nextTick()
  console.log(el.textContent)   // updated DOM
}` },
      { type: 'h', text: 'Watcher flush timing' },
      { type: 'table', head: ['flush', 'Runs', 'Use for'], rows: [
        ['`"pre"` (default)', 'Before the component re-renders', 'Reacting to state before the DOM changes'],
        ['`"post"` / `watchPostEffect`', 'After the DOM is patched', 'Measuring or reading the updated DOM'],
        ['`"sync"` / `watchSyncEffect`', 'Synchronously on every write', 'Rare. Bypasses batching, so it is expensive and easy to loop']
      ] },
      { type: 'code', lang: 'js', code: `import { watch, onWatcherCleanup } from 'vue'   // onWatcherCleanup: Vue 3.5+

watch(id, async (newId) => {
  const controller = new AbortController()
  onWatcherCleanup(() => controller.abort())   // cancel stale request
  data.value = await fetch('/api/items/' + newId, { signal: controller.signal })
    .then(r => r.json())
})

// stop / pause (3.5+)
const { stop, pause, resume } = watch(source, cb)` },
      { type: 'list', items: [
        'Queue order: parent components update before children. Jobs are de-duplicated and sorted by component uid.',
        'Watchers created synchronously in `setup` are stopped automatically on unmount. Watchers created asynchronously (after an `await`) are not. Stop them yourself or create them in an `effectScope`.',
        '`deep: true` traverses the whole object on every trigger. Vue 3.5 accepts a number (`deep: 2`) to limit depth.',
        'Race conditions: without cleanup, a slow response for an old `id` can overwrite a fast response for the new one.'
      ] },
      { type: 'staff', text: 'Race-safe async watchers (abort or ignore stale results) should be a team convention, ideally wrapped in a shared composable or a data-fetching library rather than re-implemented in every component.' }
    ],
    quiz: [
      { q: 'What does the console log?', code: `count.value = 1          // DOM shows 0
count.value = 2
console.log(p.textContent)`, options: ['"2"', '"0", because DOM updates are batched until the next microtask', '"1"', 'It throws'], answer: 1, explain: 'DOM patching is asynchronous. Use `await nextTick()` to read the updated DOM.' },
      { q: 'You need to measure an element\'s height right after state changes it. Which watcher option?', options: ['flush: "pre"', 'flush: "post"', 'flush: "sync"', 'immediate: true'], answer: 1, explain: 'Post-flush watchers run after the DOM has been patched.' },
      { q: 'Which watcher is NOT automatically stopped on unmount?', code: `setup() {
  watch(a, cb)              // (1)
  await loadConfig()
  watch(b, cb)              // (2)
}`, options: ['(1)', '(2)', 'Both are stopped', 'Neither is stopped'], answer: 1, explain: 'After an `await`, there is no active component instance, so (2) is not bound to the component lifecycle and leaks.' },
      { q: 'What problem does `onWatcherCleanup` / the cleanup callback solve?', options: ['Memory of computed', 'Stale async results overwriting newer ones (race conditions)', 'Hydration mismatches', 'Prop mutation'], answer: 1, explain: 'Cleanup runs before the next callback, so you can abort or ignore the previous in-flight request.' },
      { q: 'Why is `flush: "sync"` discouraged?', options: ['It is deprecated', 'It runs on every single write and bypasses batching', 'It doesn\'t work with refs', 'It only works in SSR'], answer: 1, explain: 'Sync watchers fire per mutation. Pushing 1000 items fires 1000 callbacks.' }
    ]
  },
  {
    id: 'vue-escape-hatches',
    level: 'advanced',
    title: 'Reactivity escape hatches',
    minutes: 10,
    background: [
      { type: 'p', text: 'Deep reactivity is convenient but not free: every nested object becomes a proxy, and every property read is tracked. For large or external data you need finer control.' },
      { type: 'table', head: ['API', 'What it does', 'Typical use'], rows: [
        ['`shallowRef(v)`', 'Only `.value` assignment is reactive', 'Large immutable datasets, API responses you replace wholesale'],
        ['`shallowReactive(o)`', 'Only root-level properties are reactive', 'Flat state with heavy nested values'],
        ['`markRaw(o)`', 'Object will never be made reactive', 'Class instances: maps, editors, charts, SDK clients'],
        ['`toRaw(p)`', 'Returns the original object behind a proxy', 'Passing to third-party code, structuredClone, comparisons'],
        ['`triggerRef(r)`', 'Force-trigger a shallowRef after in-place mutation', 'Mutating a shallowRef deliberately'],
        ['`customRef()`', 'Full control over track/trigger', 'Debounced refs, refs backed by external stores'],
        ['`readonly()` / `shallowReadonly()`', 'Proxy that warns on writes', 'Exposing state from a composable/store safely'],
        ['`effectScope()`', 'Groups effects so they can be stopped together', 'Composables shared outside components, libraries']
      ] },
      { type: 'code', lang: 'js', code: `import { shallowRef, triggerRef, markRaw, customRef, effectScope } from 'vue'

// 10k rows: replace, don't mutate
const rows = shallowRef([])
rows.value = await api.getRows()        // reactive (new value)
rows.value[0].name = 'x'                // NOT reactive
triggerRef(rows)                        // ...unless you force it

// third-party instance: don't proxy it
const map = markRaw(new mapboxgl.Map({ container: 'map' }))

// debounced ref
function useDebouncedRef(value, delay = 300) {
  let t
  return customRef((track, trigger) => ({
    get() { track(); return value },
    set(v) { clearTimeout(t); t = setTimeout(() => { value = v; trigger() }, delay) }
  }))
}

// effectScope: stop many effects at once
const scope = effectScope()
scope.run(() => {
  const doubled = computed(() => counter.value * 2)
  watch(doubled, console.log)
})
scope.stop()   // disposes the computed and the watcher` },
      { type: 'warn', text: 'Proxy identity pitfall: `reactive(obj) !== obj`. If you store the raw object in a Set/Map and later look it up through the proxy (or vice versa), the lookup fails. Also, class instances with private fields (`#x`) break when proxied. Use `markRaw` for them.' },
      { type: 'staff', text: 'A good default for data-heavy screens (tables, charts, editors) is: **`shallowRef` for server data, which is treated as immutable and replaced on refetch**, plus deep reactivity only for local, user-editable state. This often cuts memory and render cost dramatically without code complexity.' }
    ],
    quiz: [
      { q: 'Which line triggers an update?', code: `const list = shallowRef([1, 2, 3])
list.value.push(4)          // (a)
list.value = [...list.value, 5]  // (b)`, options: ['(a) only', '(b) only', 'Both', 'Neither'], answer: 1, explain: 'A shallowRef only tracks `.value` assignment. In-place mutation needs `triggerRef`.' },
      { q: 'What should you use for a Monaco editor instance stored in component state?', options: ['reactive()', 'markRaw()', 'readonly()', 'toRefs()'], answer: 1, explain: 'Proxying large third-party instances is wasteful and can break them. `markRaw` opts out.' },
      { q: 'What does `effectScope().stop()` do?', options: ['Pauses rendering', 'Disposes all computed/watchers created inside scope.run()', 'Clears localStorage', 'Unmounts the app'], answer: 1, explain: 'Effect scopes collect effects so they can be disposed together. Libraries like VueUse and Pinia use them.' },
      { q: 'Why might `set.has(reactiveObj)` return false even though you added the object?', options: ['Sets are not supported', 'You added the raw object but looked up the proxy (different identity)', 'Vue clears sets', 'has() is not tracked'], answer: 1, explain: 'A proxy is a different object from its target. Use `toRaw()` consistently.' },
      { q: 'Best tool to build a ref that only updates 300ms after the last write?', options: ['shallowRef', 'customRef', 'readonly', 'markRaw'], answer: 1, explain: '`customRef` lets you decide when to call track and trigger.' }
    ]
  },
  {
    id: 'vue-compiler-renderer',
    level: 'staff',
    title: 'Compiler & renderer: how templates get fast',
    minutes: 14,
    background: [
      { type: 'p', text: 'Vue templates are **compiled** to render functions that produce virtual DOM (VNodes). Unlike a "pure" virtual DOM library, Vue\'s compiler analyses the template and leaves **hints** for the runtime, so updates skip work it can prove is unnecessary. This is called *compiler-informed virtual DOM*.' },
      { type: 'code', lang: 'vue', code: `<div class="card">
  <h2>Static title</h2>
  <p :class="cls">{{ msg }}</p>
</div>` },
      { type: 'code', lang: 'js', code: `// Roughly what the compiler emits (simplified)
import { createElementVNode as _el, toDisplayString as _s,
         normalizeClass as _nc, openBlock as _open, createElementBlock as _block } from 'vue'

export function render(_ctx, _cache) {
  return (_open(), _block('div', { class: 'card' }, [
    _cache[0] || (_cache[0] = _el('h2', null, 'Static title', -1 /* CACHED */)),
    _el('p', { class: _nc(_ctx.cls) }, _s(_ctx.msg), 3 /* TEXT | CLASS */)
  ]))
}` },
      { type: 'list', items: [
        '**Static caching / hoisting**: static subtrees are created once and reused, so they are never diffed again.',
        '**Patch flags**: a bitmask on each dynamic node (`TEXT=1`, `CLASS=2`, `STYLE=4`, `PROPS=8`…) tells the runtime *exactly* what can change, so it compares only that.',
        '**Block tree**: a block collects its dynamic descendants into a flat `dynamicChildren` array. On update Vue walks only that array, skipping static structure regardless of depth. Structural directives (`v-if`, `v-for`) start new blocks because they change the shape.',
        '**Cached event handlers**: inline handlers are cached so child components don\'t see a "new" function prop on every render.',
        '**Keyed children diff**: for keyed lists Vue syncs the head and tail, then uses the **longest increasing subsequence** to move the fewest DOM nodes.'
      ] },
      { type: 'deep', title: 'Under the hood: Vapor Mode', blocks: [
        { type: 'p', text: '**Vapor Mode** is an alternative compilation strategy (opt-in, introduced in the Vue 3.6 line) that compiles templates directly to fine-grained DOM operations **without a virtual DOM**, similar to Solid/Svelte. Components opt in per file (`<script setup vapor>`), and it targets lower memory and faster updates. It currently supports a subset of features (Composition API + `<script setup>`), so treat it as an optimisation for hot paths rather than a migration target.' }
      ] },
      { type: 'staff', text: 'Practical consequences: (1) **Templates beat hand-written render functions/JSX for performance** because JSX can\'t be statically analysed as well, so reserve render functions for truly dynamic structures. (2) Keys must be **stable and unique**; index keys on reorderable lists cause wrong state reuse (input values, component state). (3) Spreading big objects with `v-bind="obj"` produces `FULL_PROPS` diffs.' }
    ],
    quiz: [
      { q: 'What does a patch flag tell the runtime?', options: ['Which component to mount', 'Which parts of a node (text, class, props…) can change, so only those are compared', 'The priority of the update', 'Whether to SSR the node'], answer: 1, explain: 'Patch flags let the diff skip comparing things that are known to be static.' },
      { q: 'What is the benefit of the block tree\'s `dynamicChildren`?', options: ['Smaller bundles', 'Updates walk a flat list of dynamic nodes instead of the whole tree', 'It enables SSR', 'It sorts children alphabetically'], answer: 1, explain: 'Static structure is skipped entirely, regardless of nesting depth.' },
      { q: 'Why do `v-if` and `v-for` create new blocks?', options: ['For styling', 'They can change the tree structure, so a flat dynamic list would be invalid', 'They are slower', 'They require keys'], answer: 1, explain: 'A block assumes a stable structure. Structural directives break that assumption.' },
      { q: 'Which algorithm does Vue use to minimise DOM moves in keyed list diffing?', options: ['Binary search', 'Longest increasing subsequence', 'Dijkstra', 'Levenshtein distance'], answer: 1, explain: 'Nodes in the LIS stay put; only the others move.' },
      { q: 'Why can index-as-key be a bug in a reorderable list of inputs?', options: ['Indices are slow', 'Vue reuses DOM/component state by position, so state sticks to the wrong item after reorder', 'Keys must be strings', 'It disables patch flags'], answer: 1, explain: 'Keys define identity. Index keys make identity follow position rather than data.' },
      { q: 'What is Vapor Mode?', options: ['A CSS framework', 'A compilation mode that emits direct DOM operations without a virtual DOM', 'A dev-only debug mode', 'Vue\'s SSR streaming engine'], answer: 1, explain: 'Vapor compiles to fine-grained DOM updates, removing VDOM overhead for opted-in components.' }
    ]
  },
  {
    id: 'vue-advanced-components',
    level: 'advanced',
    title: 'Advanced component patterns',
    minutes: 13,
    background: [
      { type: 'h', text: 'Generic, typed components' },
      { type: 'code', lang: 'vue', code: `<!-- DataTable.vue -->
<script setup lang="ts" generic="T extends { id: string | number }">
defineProps<{ rows: T[]; columns: (keyof T)[] }>()
const emit = defineEmits<{ select: [row: T] }>()
defineSlots<{
  cell(props: { row: T; column: keyof T }): any
  empty(): any
}>()
</script>

<template>
  <table v-if="rows.length">
    <tr v-for="row in rows" :key="row.id" @click="emit('select', row)">
      <td v-for="c in columns" :key="String(c)">
        <slot name="cell" :row="row" :column="c">{{ row[c] }}</slot>
      </td>
    </tr>
  </table>
  <slot v-else name="empty" />
</template>` },
      { type: 'h', text: 'Compound components with typed injection' },
      { type: 'code', lang: 'ts', code: `// tabs/context.ts
import type { InjectionKey, Ref } from 'vue'
export interface TabsContext { active: Ref<string>; select(id: string): void }
export const TabsKey: InjectionKey<TabsContext> = Symbol('Tabs')

// Tabs.vue:  provide(TabsKey, { active, select })
// Tab.vue:
const ctx = inject(TabsKey)
if (!ctx) throw new Error('<Tab> must be used inside <Tabs>')` },
      { type: 'h', text: 'Attribute fallthrough & exposing APIs' },
      { type: 'code', lang: 'vue', code: `<script setup>
defineOptions({ inheritAttrs: false })   // don't put attrs on the root
const attrs = useAttrs()
const input = ref()
defineExpose({ focus: () => input.value.focus() })  // parent: childRef.value.focus()
</script>
<template>
  <label class="field">
    <span><slot /></span>
    <input ref="input" v-bind="attrs" />   <!-- attrs go to the input instead -->
  </label>
</template>` },
      { type: 'list', items: [
        '**Headless / renderless components** own behaviour and state and delegate all markup to scoped slots (Reka UI and Headless UI work this way). Today a **composable** is often simpler, so reach for a renderless component when the consumer needs to compose markup declaratively.',
        '`<script setup>` components are **closed by default**: parents can only access what `defineExpose` exposes through a template ref.',
        'Reactive props destructure (Vue 3.5+): `const { size = "md" } = defineProps()` stays reactive. The compiler rewrites access to `props.size`. To watch it, pass a getter: `watch(() => size, ...)`.',
        'Render functions (`h()`) / JSX are right for highly dynamic structures (e.g. rendering a schema tree), but they lose compiler optimisations.'
      ] },
      { type: 'staff', text: 'Design-system API guidelines worth enforcing: prefer **slots over configuration props** for content, keep **`v-model` contracts consistent** (`modelValue` + named models like `v-model:open`), forward attrs to the *semantic* element (input, button), expose minimal imperative APIs (`focus`, `open`), and make every component accessible by default (labels, roles, keyboard support).' }
    ],
    quiz: [
      { q: 'What does `generic="T"` on `<script setup>` enable?', options: ['Runtime type checking', 'Type parameters for the component, so props/slots/emits are typed relative to T', 'Generic CSS', 'Dynamic imports'], answer: 1, explain: 'Generic components let consumers get inference, e.g. `select` emits the row type they passed.' },
      { q: 'Why use an `InjectionKey<T>` symbol instead of a string key?', options: ['Strings are slower', 'It gives type safety and avoids key collisions', 'Strings are not allowed', 'It enables SSR'], answer: 1, explain: 'A typed Symbol key makes `inject()` return the correct type and cannot clash with other providers.' },
      { q: 'A parent has a template ref to a `<script setup>` child. What can it access?', options: ['Everything in setup', 'Only what the child exposes via defineExpose', 'Only props', 'Nothing'], answer: 1, explain: '`<script setup>` components are closed by default.' },
      { q: 'You want `placeholder` and `@blur` passed to `<BaseInput>` to land on the inner `<input>`, not the wrapper `<label>`. What do you do?', options: ['Declare every attribute as a prop', 'Set inheritAttrs: false and v-bind="$attrs" on the input', 'Use provide/inject', 'Use v-html'], answer: 1, explain: 'Disable automatic fallthrough and bind attrs where they belong.' },
      { q: 'In Vue 3.5, how do you watch a destructured prop `size`?', code: `const { size } = defineProps(['size'])`, options: ['watch(size, cb)', 'watch(() => size, cb)', 'watchEffect(size)', 'It cannot be watched'], answer: 1, explain: '`size` compiles to `props.size`. Passing it directly passes a plain value, so wrap it in a getter.' }
    ]
  },
  {
    id: 'vue-builtins',
    level: 'advanced',
    title: 'Built-ins: Suspense, KeepAlive, Teleport & errors',
    minutes: 11,
    background: [
      { type: 'code', lang: 'vue', code: `<script setup>
import { defineAsyncComponent, onErrorCaptured } from 'vue'

const HeavyChart = defineAsyncComponent({
  loader: () => import('./HeavyChart.vue'),
  loadingComponent: Spinner,
  delay: 200,                  // avoid spinner flash
  errorComponent: LoadError,
  timeout: 10000
})

onErrorCaptured((err, instance, info) => {
  report(err, info)
  return false                 // stop propagation to app.config.errorHandler
})
</script>

<template>
  <!-- render outside the component's DOM (modals, toasts) -->
  <Teleport to="body"><Modal v-if="open" /></Teleport>

  <!-- cache inactive views, keep state & scroll -->
  <KeepAlive :include="['Inbox', 'Search']" :max="10">
    <component :is="currentView" />
  </KeepAlive>

  <!-- coordinate async setup() / async components in a subtree -->
  <Suspense>
    <Dashboard />                         <!-- can use top-level await -->
    <template #fallback>Loading…</template>
  </Suspense>
</template>` },
      { type: 'list', items: [
        '`KeepAlive` adds `onActivated` / `onDeactivated` hooks. Pause timers and polling on deactivate, because cached components keep their effects alive.',
        '`Teleport` moves DOM, not logic: the component stays in the same component tree, so props, provide/inject and events behave normally. `defer` (3.5+) lets it target elements rendered later in the same tick. `disabled` keeps the content inline (for example on mobile).',
        '`Suspense` is still marked **experimental** in Vue, though Nuxt relies on it heavily. An `async setup()` (top-level `await` in `<script setup>`) requires a Suspense ancestor.',
        'Error handling layers: `onErrorCaptured` (subtree boundary) → `app.config.errorHandler` (global) → `app.config.warnHandler` (dev). Errors in async callbacks you start yourself (setTimeout) are not captured.'
      ] },
      { type: 'code', lang: 'js', code: `// main.js: global error + observability hook
app.config.errorHandler = (err, instance, info) => {
  Sentry.captureException(err, { extra: { info, component: instance?.$options.name } })
}` },
      { type: 'staff', text: 'Treat **error boundaries as part of the architecture**: wrap independently-failing regions (a dashboard widget, a third-party embed) in boundary components so one failure degrades a panel, not the whole page. Pair that with global reporting that includes component name and lifecycle info.' }
    ],
    quiz: [
      { q: 'A component inside `<KeepAlive>` starts a polling interval. When should it pause?', options: ['onUnmounted', 'onDeactivated', 'onBeforeMount', 'It pauses automatically'], answer: 1, explain: 'Cached components are not unmounted when hidden, so use onDeactivated/onActivated.' },
      { q: 'Does a component inside `<Teleport to="body">` still receive provide() values from its logical parent?', options: ['No, it is moved out of the tree', 'Yes, Teleport moves DOM but keeps the component hierarchy', 'Only props', 'Only in SSR'], answer: 1, explain: 'Teleport affects DOM placement only.' },
      { q: 'What does returning `false` from `onErrorCaptured` do?', options: ['Rethrows the error', 'Stops the error from propagating further up', 'Unmounts the component', 'Retries rendering'], answer: 1, explain: 'Returning false marks the error as handled at this boundary.' },
      { q: 'Why set `delay: 200` on an async component?', options: ['To slow loading down', 'To avoid flashing the loading component when loading is fast', 'Required by Vite', 'To prefetch'], answer: 1, explain: 'The loading component is only shown if loading takes longer than the delay.' },
      { q: 'What does `<script setup>` with a top-level `await` require?', options: ['KeepAlive', 'A Suspense ancestor', 'Teleport', 'Nothing'], answer: 1, explain: 'An async setup makes the component async, which needs Suspense (Nuxt provides one at the root).' }
    ]
  },
  {
    id: 'vue-performance',
    level: 'staff',
    title: 'Performance engineering in Vue',
    minutes: 14,
    background: [
      { type: 'p', text: 'Measure first. Use the **Vue DevTools performance timeline** and the browser **Performance** panel (look for long tasks > 50ms), and set `app.config.performance = true` in dev to get component init/render/patch marks.' },
      { type: 'h', text: 'Page-load performance' },
      { type: 'list', items: [
        '**Code split** by route (`() => import()`), and lazily load heavy, below-the-fold components with `defineAsyncComponent`.',
        '**Tree-shake**: import only what you use (`lodash-es` per function, icon sets per icon). Check with `rollup-plugin-visualizer`.',
        '**SSR/SSG** for content pages improves LCP. **Lazy hydration** (Vue 3.5 `hydrateOnVisible()`, `hydrateOnIdle()`, Nuxt `hydrate-on-visible`) defers JS work for below-the-fold islands.'
      ] },
      { type: 'h', text: 'Update performance' },
      { type: 'code', lang: 'vue', code: `<!-- 1. Props stability: pass primitives, not derived objects -->
<ListItem v-for="item in list" :key="item.id"
          :item="item"
          :active="item.id === activeId" />   <!-- ✅ only 2 items re-render on change -->
<!-- ❌ :active-id="activeId" makes EVERY item re-render when activeId changes -->

<!-- 2. v-memo: skip re-render of a subtree unless deps change -->
<div v-for="row in rows" :key="row.id" v-memo="[row.id === selected]">…</div>

<!-- 3. v-once: render static-after-first content once -->
<footer v-once>{{ legalText }}</footer>` },
      { type: 'list', items: [
        '**Big lists**: virtualize (`vue-virtual-scroller`, TanStack Virtual) so you render only visible rows; 10k DOM nodes is slow no matter how good the diff is.',
        '**Big data**: `shallowRef` + immutable replacement; `markRaw` for large static lookup tables.',
        '**Computed stability**: return primitives or the previous object when unchanged; avoid computed that build new arrays for every consumer.',
        '**Avoid component overhead in hot loops**: hundreds of tiny wrapper components (each with its own instance) cost memory. Inline simple markup where it matters.',
        '**Debounce/throttle** high-frequency inputs (scroll, resize, mousemove), and use `passive` listeners.'
      ] },
      { type: 'table', head: ['Core Web Vital', 'Good', 'Typical Vue culprit'], rows: [
        ['LCP (Largest Contentful Paint)', '≤ 2.5s', 'Client-only rendering, big JS bundle, unoptimised hero image'],
        ['INP (Interaction to Next Paint)', '≤ 200ms', 'Expensive re-renders, hydration of huge trees, sync watchers'],
        ['CLS (Cumulative Layout Shift)', '≤ 0.1', 'Async content without reserved space, late-loading fonts/images']
      ] },
      { type: 'staff', text: 'Make performance **a budget, not a project**: set bundle-size and Web Vitals budgets in CI (e.g. size-limit, Lighthouse CI) and collect **field data** (RUM via the `web-vitals` library) segmented by route and device. Lab tests on a fast laptop routinely hide INP problems that real mid-range Android users experience.' }
    ],
    quiz: [
      { q: 'A list of 500 rows passes `:active-id="activeId"` to every row. What happens when activeId changes?', options: ['Only the two affected rows update', 'All 500 rows re-render because their prop changed', 'Nothing re-renders', 'Vue throws'], answer: 1, explain: 'Every child received a changed prop. Pass a per-row boolean (`:active="item.id === activeId"`) so only two props change.' },
      { q: 'What does `v-memo="[a, b]"` do?', options: ['Caches network requests', 'Skips updating the subtree unless a or b changed', 'Memoises computed values', 'Creates a KeepAlive'], answer: 1, explain: 'v-memo is a micro-optimisation for large v-for lists with selection-style updates.' },
      { q: 'Best fix for rendering a 20,000-row table smoothly?', options: ['v-once on each row', 'Virtual scrolling', 'Deep reactive()', 'More watchers'], answer: 1, explain: 'Virtualization keeps the DOM small regardless of data size.' },
      { q: 'Which Core Web Vital is most affected by expensive re-renders after a click?', options: ['LCP', 'INP', 'CLS', 'TTFB'], answer: 1, explain: 'INP measures latency from interaction to next paint.' },
      { q: 'Why prefer field (RUM) data over lab data for performance decisions?', options: ['It is cheaper', 'It reflects real devices, networks and interactions that lab runs miss', 'Lab data is inaccurate by design', 'Google requires it'], answer: 1, explain: 'Lab data is useful for regression detection, but real users define the experience.' }
    ]
  },
  {
    id: 'vue-ts-testing',
    level: 'advanced',
    title: 'TypeScript & testing strategy',
    minutes: 12,
    background: [
      { type: 'code', lang: 'vue', code: `<script setup lang="ts">
interface Props { title: string; size?: 'sm' | 'md' | 'lg'; items?: string[] }
const { title, size = 'md', items = () => [] } = defineProps<Props>()

const emit = defineEmits<{
  change: [id: number]
  'update:open': [value: boolean]
}>()

const el = useTemplateRef<HTMLInputElement>('el')   // Vue 3.5
</script>` },
      { type: 'list', items: [
        'Type-check `.vue` files with **`vue-tsc --noEmit`** in CI. Plain `tsc` does not understand SFCs, and Vite does not type-check at all.',
        'Editor support comes from **Vue - Official** (Volar).',
        'Type composables with explicit return types for public APIs; use `MaybeRefOrGetter<T>` + `toValue()` to accept refs, getters or plain values.'
      ] },
      { type: 'code', lang: 'ts', code: `// Accept ref | getter | value, the idiomatic composable signature
import { toValue, watchEffect, type MaybeRefOrGetter } from 'vue'
export function useTitle(title: MaybeRefOrGetter<string>) {
  watchEffect(() => { document.title = toValue(title) })
}
useTitle('Static'); useTitle(titleRef); useTitle(() => user.value.name)` },
      { type: 'h', text: 'Testing' },
      { type: 'code', lang: 'ts', code: `// Counter.spec.ts: Vitest + @vue/test-utils
import { mount } from '@vue/test-utils'
import Counter from './Counter.vue'

it('increments', async () => {
  const wrapper = mount(Counter, { props: { start: 1 } })
  await wrapper.get('button').trigger('click')     // await the re-render
  expect(wrapper.text()).toContain('2')
  expect(wrapper.emitted('change')?.[0]).toEqual([2])
})

// composables without a component (no lifecycle hooks used)
it('useCounter', () => {
  const { count, inc } = useCounter()
  inc(); expect(count.value).toBe(1)
})` },
      { type: 'list', items: [
        'Test **behaviour through the public interface** (rendered output, emitted events), not internal refs. Prefer `@testing-library/vue` queries by role/label for accessibility-aligned tests.',
        'Composables that use lifecycle hooks or `inject` need a host component (a small `withSetup` helper).',
        '**E2E** (Playwright/Cypress) for critical user journeys; **component tests in a real browser** (Vitest browser mode) for complex interaction.',
        'Mock at the network boundary (MSW), not deep inside modules.'
      ] },
      { type: 'staff', text: 'A sustainable test portfolio: many fast unit tests for pure logic and composables, a solid layer of component tests for the design system, and a **small, stable** set of E2E tests for revenue-critical flows. Flaky E2E suites destroy trust, so quarantine and fix flakes fast and track the flake rate as a metric.' }
    ],
    quiz: [
      { q: 'Which command type-checks `.vue` files in CI?', options: ['tsc --noEmit', 'vue-tsc --noEmit', 'vite build', 'eslint'], answer: 1, explain: 'vue-tsc wraps tsc with SFC support. Vite only strips types.' },
      { q: 'Why `await wrapper.trigger("click")`?', options: ['trigger is a network call', 'DOM updates are async; awaiting lets Vue flush the re-render (nextTick)', 'It is required by Vitest', 'To slow the test'], answer: 1, explain: 'trigger returns nextTick so assertions see the updated DOM.' },
      { q: 'What is `MaybeRefOrGetter<T>` + `toValue()` for?', options: ['Runtime validation', 'Letting composables accept plain values, refs, or getter functions uniformly', 'SSR hydration', 'Typing emits'], answer: 1, explain: 'It is the idiomatic flexible-input pattern used by VueUse and Vue core.' },
      { q: 'Where is the most robust place to mock HTTP in component/integration tests?', options: ['Inside each component', 'At the network boundary (e.g. MSW)', 'By editing node_modules', 'In the template'], answer: 1, explain: 'Network-level mocks keep the app code unchanged and tests realistic.' }
    ]
  },
  {
    id: 'vue-plugins-directives',
    level: 'advanced',
    title: 'Plugins, custom directives & app config',
    minutes: 9,
    background: [
      { type: 'code', lang: 'ts', code: `// plugins/i18n.ts: an app-level plugin
import type { App, InjectionKey } from 'vue'
export const I18nKey: InjectionKey<(k: string) => string> = Symbol('i18n')

export default {
  install(app: App, options: { messages: Record<string, string> }) {
    const t = (key: string) => options.messages[key] ?? key
    app.provide(I18nKey, t)                 // composable access: inject(I18nKey)
    app.config.globalProperties.$t = t      // template access: {{ $t('hello') }}
    app.directive('autofocus', { mounted: el => el.focus() })
  }
}

// typing $t for templates
declare module 'vue' {
  interface ComponentCustomProperties { $t: (key: string) => string }
}` },
      { type: 'code', lang: 'ts', code: `// A custom directive with lifecycle hooks
export const vClickOutside = {
  mounted(el, binding) {
    el._handler = (e) => { if (!el.contains(e.target)) binding.value(e) }
    document.addEventListener('click', el._handler)
  },
  unmounted(el) { document.removeEventListener('click', el._handler) }
}
// <script setup>: any vXxx variable is usable as v-xxx
// <div v-click-outside="close">…</div>` },
      { type: 'list', items: [
        'Directive hooks: `created`, `beforeMount`, `mounted`, `beforeUpdate`, `updated`, `beforeUnmount`, `unmounted`. They receive `(el, binding, vnode)`; `binding` has `value`, `oldValue`, `arg`, `modifiers`.',
        'Use directives **only for low-level DOM access**. Prefer components/composables for anything with state or markup.',
        'Prefer `provide/inject` + composables over `globalProperties`: they are explicit, typed and testable.',
        '`app.config`: `errorHandler`, `warnHandler`, `performance`, `compilerOptions.isCustomElement` (for Web Components), `idPrefix` (3.5, for `useId()` in SSR).'
      ] },
      { type: 'staff', text: 'Platform teams often ship internal plugins (auth, telemetry, feature flags, i18n). Keep each one **small, typed, and side-effect free at import time**, with all setup in `install()`, so it can be tree-shaken, tested with a fresh app instance, and safely used in SSR where a new app is created per request.' }
    ],
    quiz: [
      { q: 'What must a Vue plugin object provide?', options: ['A render function', 'An install(app, options) method', 'A default export of a component', 'A setup() function'], answer: 1, explain: '`app.use(plugin, opts)` calls `plugin.install(app, opts)`.' },
      { q: 'In `<script setup>`, how is `const vFocus = {...}` used?', options: ['<input v-focus>', '<input :focus>', '<vFocus>', 'It must be registered globally'], answer: 0, explain: 'Locally declared `vXxx` objects are available as `v-xxx` directives.' },
      { q: 'Why prefer provide/inject over `app.config.globalProperties`?', options: ['globalProperties are deprecated', 'Explicit, typed, usable in composables and easier to test', 'Faster rendering', 'Works without an app instance'], answer: 1, explain: 'globalProperties are only conveniently available in templates/Options API and are implicit.' },
      { q: 'Which directive hook should remove a document event listener?', options: ['mounted', 'updated', 'unmounted', 'created'], answer: 2, explain: 'Clean up in unmounted (or beforeUnmount).' }
    ]
  }
]
