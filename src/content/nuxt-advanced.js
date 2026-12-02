export default [
  {
    id: 'nuxt-lifecycle',
    level: 'advanced',
    title: 'The Nuxt lifecycle, plugins & hooks',
    minutes: 12,
    background: [
      { type: 'p', text: 'Understanding the order of operations explains most "why is this undefined?" bugs in Nuxt.' },
      { type: 'table', head: ['#', 'Server (per request)', 'Client (on load)'], rows: [
        ['1', 'Nitro server plugins (once at startup) and server middleware', 'Download HTML + payload, then JS'],
        ['2', 'Create Vue app + `nuxtApp`', 'Create Vue app + `nuxtApp`, hydrate payload'],
        ['3', 'Run Nuxt plugins (`plugins/`, in order)', 'Run Nuxt plugins'],
        ['4', 'Route middleware (global → named/inline)', 'Route middleware (on client-side navigation)'],
        ['5', 'Render app; `useAsyncData`/`useFetch` resolve during render (Suspense)', 'Hydrate: reuse payload data, attach listeners'],
        ['6', 'Serialise state into the payload; send HTML', '`app:mounted`, then client-only work (`onMounted`, `<ClientOnly>`)']
      ] },
      { type: 'code', lang: 'ts', code: `// plugins/01.api.ts: numeric prefix controls order (or use enforce/dependsOn)
export default defineNuxtPlugin({
  name: 'api',
  enforce: 'pre',                 // 'pre' | 'default' | 'post'
  parallel: true,                 // don't block other plugins
  async setup(nuxtApp) {
    const config = useRuntimeConfig()
    const api = $fetch.create({
      baseURL: config.public.apiBase,
      onResponseError({ response }) {
        if (response.status === 401) nuxtApp.runWithContext(() => navigateTo('/login'))
      }
    })
    return { provide: { api } }   // → useNuxtApp().$api
  },
  hooks: {
    'page:finish'() { /* analytics page view */ },
    'vue:error'(err) { /* report */ }
  }
})
// plugins/analytics.client.ts → browser only;   *.server.ts → server only` },
      { type: 'warn', text: '**The Nuxt context gotcha**: composables like `useNuxtApp()`, `useRuntimeConfig()` and `useState()` only work synchronously inside setup, plugins, middleware or route rules. After an `await` in a plugin or middleware the context may be lost. Use `nuxtApp.runWithContext(() => ...)`. In `<script setup>`, the Nuxt compiler transform restores context after `await` for you.' },
      { type: 'list', items: [
        'Build-time hooks (in `nuxt.config` / modules): `modules:done`, `pages:extend`, `build:before`.',
        'Runtime app hooks: `app:created`, `app:beforeMount`, `page:start`, `page:finish`, `app:error`.',
        'Nitro runtime hooks (server plugins): `request`, `beforeResponse`, `afterResponse`, `error`, `render:html`.'
      ] },
      { type: 'staff', text: 'Plugin cost is paid on **every request and every page load**. Audit plugins regularly: make them `parallel`, mark browser-only SDKs `.client`, lazy-load heavy libraries on first use, and never `await` network calls in a plugin unless the whole app genuinely depends on the result.' }
    ],
    quiz: [
      { q: 'How do you make a Nuxt plugin run only in the browser?', options: ['plugins/x.browser.ts', 'plugins/x.client.ts', 'ssr: false in the plugin', 'Wrap it in onMounted'], answer: 1, explain: '`.client` / `.server` suffixes restrict where plugins run.' },
      { q: 'What does `return { provide: { api } }` in a plugin give you?', options: ['A global variable window.api', 'useNuxtApp().$api (and $api in templates), typed', 'A server route', 'A Pinia store'], answer: 1, explain: 'Provided helpers are exposed with a `$` prefix.' },
      { q: 'Why might `useRuntimeConfig()` fail after an `await` inside a route middleware?', options: ['Runtime config is async', 'The Nuxt instance context can be lost after await outside script setup', 'Middleware cannot use composables', 'It only works on the client'], answer: 1, explain: 'Use nuxtApp.runWithContext or call composables before awaiting.' },
      { q: 'Which runs first on a server request?', options: ['Page component setup', 'Route middleware', 'Nuxt plugins', 'onMounted'], answer: 2, explain: 'Plugins → middleware → render.' },
      { q: 'What does `parallel: true` on a plugin do?', options: ['Runs it on both server and client', 'Lets subsequent plugins start without waiting for its async setup', 'Runs it in a worker', 'Retries on failure'], answer: 1, explain: 'Parallel plugins don\'t block the plugin chain.' }
    ]
  },
  {
    id: 'nuxt-data-deep',
    level: 'staff',
    title: 'Data fetching deep dive: keys, payload & caching',
    minutes: 14,
    background: [
      { type: 'p', text: '`useAsyncData` is the primitive; `useFetch` is `useAsyncData` + `$fetch` with an auto-generated key derived from URL and options. On the server the result is stored in `nuxtApp.payload.data[key]` and serialised into the HTML; on hydration the client reads it back instead of refetching.' },
      { type: 'code', lang: 'ts', code: `const page = ref(1)
const { data, status, error, refresh, clear } = await useAsyncData(
  'products',                                   // explicit, stable key
  () => $fetch('/api/products', { query: { page: page.value } }),
  {
    watch: [page],                              // refetch when page changes
    transform: (res) => res.items.map(toCard), // shrink before it enters the payload
    default: () => [],                          // avoid undefined checks
    lazy: true,                                 // don't block navigation
    dedupe: 'cancel',                           // cancel in-flight on new request ('defer' waits)
    getCachedData(key, nuxtApp, ctx) {          // SPA-navigation cache
      // ctx.cause: 'initial' | 'refresh:manual' | 'refresh:hook' | 'watch'
      if (ctx.cause === 'refresh:manual') return  // force fresh data on explicit refresh
      return nuxtApp.payload.data[key] ?? nuxtApp.static.data[key]
    }
  }
)

// elsewhere: refetch or drop cached data globally by key
await refreshNuxtData('products')
clearNuxtData('products')` },
      { type: 'list', items: [
        '**Nuxt 4 defaults**: `data` and `error` are `undefined` (not `null`) until resolved, `data` is a **`shallowRef`** (set `deep: true` if you mutate nested data), and calls sharing a key **share the same refs** across components.',
        '**Key collisions**: two different requests with the same key overwrite each other\'s data. Include every input in the key (e.g. `"product-" + id`), or rely on useFetch\'s auto-key.',
        '**Payload size** affects every SSR page: the payload is inlined in HTML and parsed before hydration. Use `pick`/`transform` aggressively; never ship a 2MB API response to render 10 cards.',
        '**Cookies during SSR**: `useFetch("/api/...")` forwards request headers/cookies to internal API calls for you. A bare `$fetch` on the server does not, so use `useRequestFetch()` or `useRequestHeaders(["cookie"])`.',
        '**Parallel requests**: `await Promise.all([...])` inside one `useAsyncData`, or several non-awaited `lazy` calls, avoid request waterfalls.'
      ] },
      { type: 'code', lang: 'ts', code: `// Waterfall ❌: 2 sequential round trips
const { data: user } = await useFetch('/api/me')
const { data: orders } = await useFetch('/api/orders')

// Parallel ✅
const [{ data: user }, { data: orders }] = await Promise.all([
  useFetch('/api/me'), useFetch('/api/orders')
])` },
      { type: 'staff', text: 'At scale, establish **conventions**: key naming (`domain:resource:id`), a typed API layer (`$api` plugin or OpenAPI-generated client), a policy for `lazy` vs blocking per route type (blocking for SEO-critical content, lazy for dashboards), and payload budgets checked in CI. Most Nuxt performance incidents trace back to oversized payloads and request waterfalls.' }
    ],
    quiz: [
      { q: 'What happens to `useAsyncData` results produced during SSR?', options: ['They are discarded', 'They are serialised into the payload and reused during hydration', 'They are cached in Redis', 'They are re-fetched on the client'], answer: 1, explain: 'payload.data[key] is transferred, avoiding a double fetch.' },
      { q: 'Two components call useAsyncData("user", …) with different fetchers. Risk?', options: ['None', 'They share/overwrite the same cached data under one key', 'Nuxt merges results', 'Build error'], answer: 1, explain: 'Keys identify data. Different data needs different keys.' },
      { q: 'In Nuxt 4, what type is `data` by default?', options: ['reactive()', 'shallowRef', 'ref with deep tracking', 'A plain object'], answer: 1, explain: 'Nuxt 4 uses shallowRef by default for performance. Opt into `deep: true`.' },
      { q: 'Your SSR page calls an internal API that needs the user\'s session cookie via bare `$fetch`. What happens?', options: ['Cookies are forwarded automatically', 'The cookie is not forwarded, so the API sees an anonymous request', 'It throws', 'It uses localStorage'], answer: 1, explain: 'Use useFetch, useRequestFetch, or forward headers explicitly.' },
      { q: 'Why use `transform`/`pick`?', options: ['To validate types', 'To reduce payload size sent to the client', 'To enable caching', 'To retry requests'], answer: 1, explain: 'Only the transformed result is serialised into the HTML payload.' },
      { q: 'What does this code cause?', code: `const { data: a } = await useFetch('/api/a')
const { data: b } = await useFetch('/api/b')`, options: ['Parallel fetches', 'A request waterfall: b waits for a', 'A key collision', 'Hydration mismatch'], answer: 1, explain: 'Sequential awaits serialise independent requests. Use Promise.all.' }
    ]
  },
  {
    id: 'nuxt-nitro-deep',
    level: 'staff',
    title: 'Nitro deep dive: storage, caching & deployment',
    minutes: 13,
    background: [
      { type: 'p', text: '**Nitro** is Nuxt\'s server toolkit. It is built on **h3** (HTTP framework) and **unstorage** (a KV abstraction), and compiles your server into a portable output for a chosen **preset** (Node, Vercel, Netlify, Cloudflare Workers, Deno, Bun, AWS Lambda…).' },
      { type: 'code', lang: 'ts', code: `// nuxt.config.ts
export default defineNuxtConfig({
  nitro: {
    storage: { cache: { driver: 'redis', url: process.env.REDIS_URL } },
    devStorage: { cache: { driver: 'fs', base: './.cache' } }
  }
})

// server/api/rates.get.ts: cached handler (stale-while-revalidate)
export default defineCachedEventHandler(async () => {
  return await $fetch('https://api.example.com/rates')
}, { maxAge: 60, swr: true, getKey: (event) => getQuery(event).currency as string })

// server/utils/github.ts: cache any function (auto-imported on server)
export const getRepo = defineCachedFunction(async (name: string) => {
  return $fetch('https://api.github.com/repos/' + name)
}, { maxAge: 3600, name: 'repo', getKey: (name) => name })

// raw KV access
const kv = useStorage('cache')
await kv.setItem('flags', { beta: true })` },
      { type: 'code', lang: 'ts', code: `// server/plugins/log.ts: Nitro runtime plugin
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('request', (event) => { event.context.start = Date.now() })
  nitroApp.hooks.hook('afterResponse', (event) => {
    console.log(event.path, Date.now() - event.context.start, 'ms')
  })
})

// server/middleware/auth.ts: runs on EVERY request (keep it cheap!)
export default defineEventHandler(async (event) => {
  event.context.user = await getUserFromSession(event)   // don't return → continue
})` },
      { type: 'list', items: [
        '**Edge presets** (Cloudflare Workers, Vercel Edge) run on V8 isolates: there is no full Node API, there are CPU-time limits and bundle size limits, and no long-lived TCP connections. Use HTTP-based DB drivers and avoid `fs`.',
        '**Serverless cold starts**: keep server bundles small, lazy-import heavy libs inside handlers.',
        '**Validation**: `readValidatedBody(event, schema.parse)` / `getValidatedQuery` with Zod or Valibot at every API boundary.',
        '**Tasks** (`defineTask` + `scheduledTasks` in the nitro config, still experimental) handle cron-style jobs where the platform supports them.'
      ] },
      { type: 'staff', text: 'Decide early whether Nitro is your **BFF (backend-for-frontend)** or just a thin proxy. A BFF that aggregates and shapes downstream APIs is excellent for payload size and security (tokens stay server-side), but it is now a production service: it needs owners, SLOs, rate limiting, observability and load testing like any other backend.' }
    ],
    quiz: [
      { q: 'What is unstorage used for in Nitro?', options: ['CSS bundling', 'A driver-based KV abstraction (memory, fs, Redis, Cloudflare KV…) behind useStorage()', 'Image storage only', 'Client localStorage'], answer: 1, explain: 'Swap drivers per environment without changing code.' },
      { q: 'What does `swr: true` on a cached handler do?', options: ['Disables caching', 'Serves stale cached data while revalidating in the background', 'Streams the response', 'Forces SSR'], answer: 1, explain: 'Stale-while-revalidate keeps responses fast after expiry.' },
      { q: 'Why might a Node DB driver fail on Cloudflare Workers?', options: ['Workers don\'t support JavaScript', 'Edge runtimes lack full Node APIs/TCP sockets', 'Nitro forbids DBs', 'Too many env vars'], answer: 1, explain: 'Use HTTP/edge-compatible drivers on edge presets.' },
      { q: 'Server middleware in `server/middleware/` runs…', options: ['Only for /api routes', 'On every request, including page renders', 'Only on the client', 'Only at build'], answer: 1, explain: 'Keep it cheap and fast.' },
      { q: 'Where should request body validation happen?', options: ['Only on the client', 'At every server API boundary (e.g. readValidatedBody + Zod)', 'In the database only', 'Nowhere'], answer: 1, explain: 'Never trust client input. Validate on the server.' }
    ]
  },
  {
    id: 'nuxt-rendering-scale',
    level: 'staff',
    title: 'Rendering at scale: hybrid, islands & lazy hydration',
    minutes: 13,
    background: [
      { type: 'table', head: ['Strategy', 'HTML produced', 'Freshness', 'Cost / trade-off'], rows: [
        ['SSR (default)', 'Per request', 'Always fresh', 'Server CPU per request; TTFB depends on data'],
        ['SSG / prerender', 'At build', 'Stale until rebuild', 'Cheapest, CDN-only; build time grows with pages'],
        ['ISR (`isr: N`)', 'On first request, cached at CDN', 'Refreshed every N s', 'Platform support needed (Vercel/Netlify)'],
        ['SWR (`swr: N`)', 'Cached in Nitro/CDN', 'Stale served, revalidated in background', 'Works on any server; cache keyed by URL'],
        ['SPA (`ssr: false`)', 'Empty shell', 'Client fetches', 'No SEO, slower LCP; fine behind login'],
        ['Islands / server components', 'Server-only HTML fragments', 'Per request', 'Zero client JS for that part']
      ] },
      { type: 'warn', text: 'Caching a **personalised** page with SWR/ISR at the CDN leaks one user\'s HTML to others. Cache only anonymous pages, and render user-specific bits client-side or vary the cache key safely.' },
      { type: 'code', lang: 'vue', code: `<!-- Server components: components/Markdown.server.vue renders on the server only.
     Its dependencies (e.g. a 200kb markdown parser) never ship to the browser. -->
<Markdown :source="post.body" />

<!-- Lazy hydration (Nuxt 3.16+): server-render now, hydrate later -->
<LazyCommentSection hydrate-on-visible />
<LazyChatWidget hydrate-on-interaction="mouseover" />
<LazyNewsletter hydrate-on-idle />
<LazyFooterLinks hydrate-never />          <!-- static HTML forever -->` },
      { type: 'list', items: [
        '**Hydration is the hidden cost of SSR**: the browser re-executes component code for the whole tree to make it interactive. Big pages can have great LCP but terrible INP.',
        '**Hydration mismatches** (server HTML ≠ client render) cause warnings, flicker and, in the worst case, Vue discarding DOM. Typical causes: `Date.now()`, `Math.random()`, locale/timezone formatting, reading `window`/`localStorage` during render, invalid HTML nesting (`<div>` inside `<p>`).',
        'Fixes: compute such values in `onMounted`, use `<ClientOnly>`, `useId()` for stable ids, and format dates with an explicit timezone.',
        '**Streaming / early hints** and `<NuxtLink>` prefetching improve perceived speed; measure TTFB and LCP separately.'
      ] },
      { type: 'staff', text: 'Choose rendering **per route type**, not per app: marketing pages (prerender), catalogue/content (SWR/ISR), product detail with stock (SSR + short cache), account area (SPA or SSR without cache). Document this matrix in `routeRules` so it is reviewable, and include cache-control headers in your contract with the CDN team.' }
    ],
    quiz: [
      { q: 'Which strategy ships no client JS for a component?', options: ['SSR', 'Lazy hydration', 'Server components / islands', 'SPA'], answer: 2, explain: 'Server components render HTML only. Their code never reaches the browser.' },
      { q: 'What is the risk of `swr: 60` on `/account/**`?', options: ['Slower pages', 'Serving one user\'s personalised HTML to other users', 'Build failure', 'None'], answer: 1, explain: 'Shared caches must not store personalised responses.' },
      { q: 'Which is a classic hydration mismatch cause?', options: ['Using computed', 'Rendering new Date().toLocaleTimeString() during render', 'Using NuxtLink', 'Using Pinia'], answer: 1, explain: 'Server and client produce different strings at different times/timezones.' },
      { q: 'A page has great LCP but poor INP after SSR. Likely cause?', options: ['Slow images', 'Expensive hydration of a large component tree', 'DNS', 'CSS size'], answer: 1, explain: 'Hydration blocks the main thread. Use lazy hydration, islands, and smaller trees.' },
      { q: 'What does `<LazyX hydrate-never />` produce?', options: ['Nothing rendered', 'Server-rendered static HTML that never becomes interactive', 'A client-only component', 'An error'], answer: 1, explain: 'Useful for purely presentational content.' }
    ]
  },
  {
    id: 'nuxt-auth-security',
    level: 'advanced',
    title: 'Auth & security in Nuxt',
    minutes: 12,
    background: [
      { type: 'code', lang: 'ts', code: `// server/api/login.post.ts: issue an httpOnly session cookie
export default defineEventHandler(async (event) => {
  const { email, password } = await readValidatedBody(event, LoginSchema.parse)
  const user = await verify(email, password)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Invalid credentials' })
  const token = await createSession(user.id)
  setCookie(event, 'session', token, {
    httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7
  })
  return { id: user.id, name: user.name }
})` },
      { type: 'code', lang: 'ts', code: `// middleware/auth.global.ts: UX-level guard (NOT security)
export default defineNuxtRouteMiddleware((to) => {
  const { loggedIn } = useUserSession()          // e.g. nuxt-auth-utils
  if (to.meta.requiresAuth && !loggedIn.value) {
    return navigateTo('/login?redirect=' + encodeURIComponent(to.fullPath))
  }
})

// server/api/admin/users.get.ts: REAL enforcement on the server
export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event)
  if (user.role !== 'admin') throw createError({ statusCode: 403 })
  return db.users.list()
})` },
      { type: 'list', items: [
        '**Route middleware is not security**: the client bundle and API are public. Always authorise on the server, in every API handler.',
        'Prefer **httpOnly, Secure, SameSite cookies** over tokens in localStorage (which any XSS can steal).',
        '`useCookie()` reads/writes cookies isomorphically (SSR + client), but httpOnly cookies are unreadable from client JS by design.',
        '**CSRF**: SameSite=Lax blocks most cross-site POSTs; for higher assurance add CSRF tokens (e.g. via `nuxt-security` or `nuxt-csurf`).',
        '**Secrets**: `runtimeConfig.public.*` is sent to every browser. Never put API keys there.',
        '**Open redirects**: validate `redirect` query params (same-origin, relative paths only) before `navigateTo`.',
        '**Headers**: the `nuxt-security` module adds CSP, HSTS, X-Frame-Options and rate limiting.'
      ] },
      { type: 'staff', text: 'Threat-model the SSR boundary explicitly: the Nuxt server holds user cookies and calls internal services on their behalf, which makes it a **confused-deputy risk**. Forward only the headers you need, scope service credentials per downstream, and log authz decisions server-side.' }
    ],
    quiz: [
      { q: 'Is a route middleware redirect enough to protect admin data?', options: ['Yes', 'No, the API must enforce authorisation on the server', 'Only with SSR', 'Only with Pinia'], answer: 1, explain: 'Client-side checks are UX only. Attackers can call APIs directly.' },
      { q: 'Why prefer httpOnly cookies over localStorage for session tokens?', options: ['Faster', 'JavaScript (including injected XSS) cannot read httpOnly cookies', 'More storage', 'Easier CORS'], answer: 1, explain: 'It limits token theft via XSS.' },
      { q: 'Where is it safe to put a third-party secret API key?', options: ['runtimeConfig.public', 'runtimeConfig (private, server-only)', 'app.config.ts', 'A Pinia store'], answer: 1, explain: 'Only non-public runtimeConfig stays on the server.' },
      { q: 'What should you validate before `navigateTo(route.query.redirect)`?', options: ['Nothing', 'That it is a relative same-origin path (prevent open redirect)', 'Its length only', 'That it is uppercase'], answer: 1, explain: 'Unvalidated redirects enable phishing.' }
    ]
  },
  {
    id: 'nuxt-modules-layers',
    level: 'staff',
    title: 'Modules, layers & multi-app architecture',
    minutes: 12,
    background: [
      { type: 'p', text: '**Modules** extend Nuxt at build time. **Layers** let one Nuxt project `extend` another, inheriting its components, composables, pages, server routes and config. Together they are Nuxt\'s answer to sharing code across many apps.' },
      { type: 'code', lang: 'ts', code: `// modules/feature-flags/index.ts: a local module
import { defineNuxtModule, createResolver, addImports, addServerHandler, addPlugin } from '@nuxt/kit'

export default defineNuxtModule<{ endpoint: string }>({
  meta: { name: 'feature-flags', configKey: 'featureFlags' },
  defaults: { endpoint: '/api/_flags' },
  setup(options, nuxt) {
    const { resolve } = createResolver(import.meta.url)
    nuxt.options.runtimeConfig.public.featureFlags = { endpoint: options.endpoint }
    addPlugin(resolve('./runtime/plugin'))
    addImports({ name: 'useFlag', from: resolve('./runtime/useFlag') })
    addServerHandler({ route: options.endpoint, handler: resolve('./runtime/server/flags') })
    nuxt.hook('pages:extend', (pages) => { /* add or modify routes */ })
  }
})` },
      { type: 'code', lang: 'ts', code: `// apps/shop/nuxt.config.ts: layers
export default defineNuxtConfig({
  extends: [
    '../../layers/base',          // design system, auth, i18n, error pages
    '../../layers/analytics',
    // 'github:acme/nuxt-base-layer#v2' : remote layers are possible too
  ]
})
// Later layers / the app override earlier ones (same-named files win in the app)` },
      { type: 'table', head: ['Config', 'Set when', 'Use for'], rows: [
        ['`runtimeConfig`', 'Runtime, via `NUXT_*` env vars', 'Secrets, URLs that differ per environment'],
        ['`app.config.ts`', 'Build time (reactive at runtime)', 'Theme tokens, public feature defaults; mergeable across layers'],
        ['`nuxt.config.ts`', 'Build time', 'Modules, build, routeRules, nitro']
      ] },
      { type: 'list', items: [
        'In a **monorepo** (pnpm workspaces + Turborepo/Nx), layers are workspace packages. Version them and test them in isolation with a playground app.',
        'Prefer **layers for app-shaped sharing** (pages, layouts, components) and **modules for build/integration behaviour** (adding plugins, server handlers, transforms).',
        'Watch for **override surprises**: a same-named component in the app silently replaces the layer\'s. Use prefixes (`<BaseButton>`) in shared layers.'
      ] },
      { type: 'staff', text: 'Layers make it easy to share, and easy to **couple** too much. Define what a base layer guarantees (public components, composables, config keys), treat everything else as private, and use semver + changelogs. A platform team owning the base layer with clear contribution rules scales better than every app team editing it.' }
    ],
    quiz: [
      { q: 'What is the main difference between a Nuxt module and a layer?', options: ['There is none', 'Modules hook into the build via @nuxt/kit; layers are extendable Nuxt projects sharing app files', 'Layers are runtime-only', 'Modules can\'t add components'], answer: 1, explain: 'Modules = build-time integration code; layers = inheritable app structure.' },
      { q: 'Which config is right for a theme colour shared across layers and readable at runtime?', options: ['runtimeConfig', 'app.config.ts', '.env', 'nitro.storage'], answer: 1, explain: 'app.config is build-time, public, reactive and mergeable across layers.' },
      { q: 'How do you override a runtimeConfig value in production without rebuilding?', options: ['Edit nuxt.config and rebuild', 'Set the matching NUXT_* environment variable', 'Use app.config', 'You can\'t'], answer: 1, explain: 'runtimeConfig keys are overridable by NUXT_ prefixed env vars at runtime.' },
      { q: 'Which @nuxt/kit utility registers an auto-imported composable from a module?', options: ['addComponent', 'addImports', 'addPlugin', 'addLayout'], answer: 1, explain: 'addImports registers auto-imports.' }
    ]
  },
  {
    id: 'nuxt-errors-testing',
    level: 'advanced',
    title: 'Errors, testing & observability',
    minutes: 11,
    background: [
      { type: 'code', lang: 'vue', code: `<!-- error.vue (project root / app/): full-page errors, outside layouts -->
<script setup lang="ts">
import type { NuxtError } from '#app'
const props = defineProps<{ error: NuxtError }>()
const handleError = () => clearError({ redirect: '/' })
</script>
<template>
  <h1>{{ error.statusCode }}</h1>
  <p>{{ error.statusCode === 404 ? 'Page not found' : 'Something went wrong' }}</p>
  <button @click="handleError">Go home</button>
</template>

<!-- Partial failure: contain errors inside a region -->
<NuxtErrorBoundary @error="report">
  <RecommendationsWidget />
  <template #error="{ error, clearError }">
    <p>Recommendations unavailable.</p>
    <button @click="clearError">Retry</button>
  </template>
</NuxtErrorBoundary>` },
      { type: 'list', items: [
        '`throw createError({ statusCode: 404, fatal: true })` in a page shows `error.vue` (fatal is implied during SSR).',
        '`showError()` triggers the error page from anywhere; `clearError()` dismisses it.',
        'Server errors from `createError` in API handlers propagate the status code to `useFetch`\'s `error`.',
        'Never render `error.stack` or raw messages in production. They can leak internals.'
      ] },
      { type: 'code', lang: 'ts', code: `// vitest.config.ts
import { defineVitestConfig } from '@nuxt/test-utils/config'
export default defineVitestConfig({ test: { environment: 'nuxt' } })

// components/Profile.nuxt.spec.ts
import { mountSuspended, mockNuxtImport, registerEndpoint } from '@nuxt/test-utils/runtime'

registerEndpoint('/api/me', () => ({ name: 'Ada' }))   // mock an API route
mockNuxtImport('useRuntimeConfig', () => () => ({ public: { apiBase: '/api' } }))

it('renders the user', async () => {
  const wrapper = await mountSuspended(Profile)        // full Nuxt context, async setup
  expect(wrapper.text()).toContain('Ada')
})` },
      { type: 'list', items: [
        '**E2E**: `@nuxt/test-utils/e2e` (`setup`, `$fetch`, `createPage`) builds and serves the app for Playwright tests.',
        '**Observability**: the `@sentry/nuxt` module covers both client and Nitro errors and performance. Add the `web-vitals` library for real-user metrics per route.',
        'Correlate front-end and back-end: propagate a request id from Nitro (`event.context`) into logs and error reports.'
      ] },
      { type: 'staff', text: 'Define **error budgets per surface**: a broken recommendations widget should degrade gracefully (boundary + fallback), while a broken checkout should page someone. Map routes and components to owners and severity so alerts reach the right team.' }
    ],
    quiz: [
      { q: 'Which component contains an error to one region instead of the full error page?', options: ['<ClientOnly>', '<NuxtErrorBoundary>', '<Suspense>', '<NuxtLayout>'], answer: 1, explain: 'NuxtErrorBoundary renders a fallback slot for errors in its subtree.' },
      { q: 'What does `mountSuspended` provide over a plain `mount`?', options: ['Faster tests', 'A Nuxt runtime context plus support for async setup', 'Screenshots', 'E2E browser'], answer: 1, explain: 'It mounts inside the Nuxt environment with Suspense.' },
      { q: 'How do you mock `/api/me` in a Nuxt unit test?', options: ['Edit server/api', 'registerEndpoint("/api/me", handler)', 'Use localStorage', 'Set NODE_ENV=test'], answer: 1, explain: 'registerEndpoint intercepts the route in the test environment.' },
      { q: 'How do you dismiss the error page and go home?', options: ['location.reload()', 'clearError({ redirect: "/" })', 'navigateTo("/") only', 'throw again'], answer: 1, explain: 'clearError resets error state and optionally redirects.' }
    ]
  },
  {
    id: 'nuxt-4-migration',
    level: 'advanced',
    title: 'Nuxt 4 and upgrading safely',
    minutes: 9,
    background: [
      { type: 'p', text: 'Nuxt 4 (released mid-2025) is an evolution of Nuxt 3, with no rewrite. Most changes improve defaults and performance. Knowing them matters when you read docs or code written for Nuxt 3.' },
      { type: 'list', items: [
        '**New directory structure**: app code moves to `app/` (`app/pages`, `app/components`, `app/app.vue`). `server/`, `public/`, `shared/` and `layers/` stay at the root. This makes file watching faster and separates client/server code clearly.',
        '**`shared/` folder**: code auto-imported in **both** the Vue app and Nitro (types, validation schemas, utils).',
        '**Data fetching**: shallowRef `data`, `undefined` defaults, shared refs per key, and `getCachedData` receives a `ctx` with the refresh cause.',
        '**TypeScript**: separate TS projects for app, server and shared code give more accurate types (e.g. no `window` in server code).',
        'Component names are normalised consistently, which affects `<KeepAlive include>` and devtools.'
      ] },
      { type: 'code', lang: 'bash', code: `npx nuxi upgrade              # bump to latest
npx codemod@latest nuxt/4/migration-recipe   # automated codemods
# Nuxt 3 projects could opt in early with: future: { compatibilityVersion: 4 }` },
      { type: 'staff', text: 'Upgrade playbook: (1) pin and upgrade modules first, (2) enable compatibility flags behind a branch, (3) run codemods, (4) diff key pages with visual regression and payload-size checks, (5) roll out progressively (canary percentage), (6) remove compatibility shims. Keep **framework upgrades separate** from feature work so regressions are attributable.' }
    ],
    quiz: [
      { q: 'In Nuxt 4\'s default structure, where do pages live?', options: ['pages/', 'app/pages/', 'src/pages/', 'server/pages/'], answer: 1, explain: 'App code moved into app/.' },
      { q: 'What is the `shared/` directory for?', options: ['Static assets', 'Code usable in both the Vue app and the Nitro server', 'Layer configs', 'Test fixtures'], answer: 1, explain: 'shared/utils and shared/types are auto-imported on both sides.' },
      { q: 'Why keep framework upgrades separate from feature work?', options: ['Git requires it', 'So regressions can be attributed and rolled back cleanly', 'It is faster to type', 'CI cannot handle both'], answer: 1, explain: 'Mixed changes make bisecting and rollback hard.' }
    ]
  }
]
