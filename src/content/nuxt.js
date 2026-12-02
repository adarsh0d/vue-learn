export default {
  id: 'nuxt',
  title: 'Nuxt',
  icon: '⛰️',
  color: '#00dc82',
  blurb: 'The full-stack Vue framework: routing, SSR, data fetching and server APIs.',
  lessons: [
    {
      id: 'nuxt-intro',
      title: 'What is Nuxt?',
      minutes: 5,
      background: [
        { type: 'p', text: '**Nuxt** is a full-stack framework built on Vue. It adds conventions and tooling so you don\'t wire up routing, server rendering, data fetching, SEO and a backend yourself.' },
        { type: 'list', items: [
          '**Server-Side Rendering (SSR)**: HTML is rendered on the server, which gives faster first paint and better SEO. Vue then **hydrates** it in the browser.',
          '**File-based routing**: files in `pages/` become routes.',
          '**Auto-imports**: components, composables and Vue APIs (`ref`, `computed`) are available without import statements.',
          '**Nitro server engine**: write API endpoints in `server/` and deploy almost anywhere (Node, serverless, edge).',
          '**Modules ecosystem**: `@pinia/nuxt`, `@nuxt/image`, `@nuxt/content`, `@nuxtjs/tailwindcss`…'
        ] },
        { type: 'code', lang: 'bash', code: `npm create nuxt@latest my-app
cd my-app
npm run dev      # http://localhost:3000` },
        { type: 'code', lang: 'text', code: `my-app/
├─ app.vue            # root component
├─ nuxt.config.ts     # configuration
├─ pages/             # file-based routes
├─ components/        # auto-imported components
├─ composables/       # auto-imported composables
├─ layouts/           # page layouts
├─ middleware/        # route middleware
├─ server/api/        # backend endpoints (Nitro)
└─ public/            # static files` },
        { type: 'tip', text: 'Nuxt 4 moves app code into an `app/` directory by default (`app/pages`, `app/components`…). The concepts are the same.' }
      ],
      quiz: [
        { q: 'What is "hydration" in SSR?', options: ['Compressing HTML', 'Vue attaching reactivity and event listeners to server-rendered HTML in the browser', 'Fetching data on the server', 'Caching API responses'], answer: 1, explain: 'The browser receives static HTML, then Vue "hydrates" it to make it interactive.' },
        { q: 'What powers Nuxt\'s server and API routes?', options: ['Express', 'Nitro', 'Fastify', 'Deno'], answer: 1, explain: 'Nitro is Nuxt\'s server engine, built on h3.' },
        { q: 'In Nuxt, do you need to `import { ref } from "vue"`?', options: ['Yes, always', 'No, Vue APIs are auto-imported', 'Only in pages', 'Only in server routes'], answer: 1, explain: 'Nuxt auto-imports Vue APIs, components and composables.' }
      ]
    },
    {
      id: 'nuxt-routing',
      title: 'File-based routing',
      minutes: 6,
      background: [
        { type: 'p', text: 'Every `.vue` file in `pages/` becomes a route. Square brackets create **dynamic** segments.' },
        { type: 'code', lang: 'text', code: `pages/
├─ index.vue              →  /
├─ about.vue              →  /about
├─ blog/
│  ├─ index.vue           →  /blog
│  └─ [slug].vue          →  /blog/:slug
├─ users/[id]/settings.vue → /users/:id/settings
└─ [...all].vue           →  catch-all (404 page)` },
        { type: 'code', lang: 'vue', code: `<!-- app.vue -->
<template>
  <NuxtLayout>
    <NuxtPage />   <!-- renders the current page -->
  </NuxtLayout>
</template>

<!-- pages/blog/[slug].vue -->
<script setup>
const route = useRoute()          // auto-imported
console.log(route.params.slug)
</script>

<template>
  <NuxtLink to="/blog">← Back to blog</NuxtLink>
</template>` },
        { type: 'list', items: [
          '`<NuxtPage>` is Nuxt\'s `<RouterView>`; `<NuxtLink>` is a smarter `<RouterLink>` that **prefetches** linked pages and handles external links.',
          'Programmatic navigation: `await navigateTo("/login")`, which also works on the server (it issues a redirect).',
          '`definePageMeta({ layout: "admin", middleware: "auth" })` configures a page.'
        ] }
      ],
      quiz: [
        { q: 'Which file creates the route `/products/:id`?', options: ['pages/products/id.vue', 'pages/products/[id].vue', 'pages/products/:id.vue', 'routes/products.js'], answer: 1, explain: 'Square brackets mark dynamic route params.' },
        { q: 'What is `<NuxtPage>`?', options: ['A layout', 'Where the current route\'s page component is rendered', 'A link component', 'An SEO tag'], answer: 1, explain: '`<NuxtPage>` wraps Vue Router\'s `<RouterView>`.' },
        { q: 'What extra feature does `<NuxtLink>` add over a plain `<a>`?', options: ['Bold styling', 'Client-side navigation and prefetching', 'Server-only rendering', 'Nothing'], answer: 1, explain: 'NuxtLink navigates client-side and prefetches pages when links are visible.' },
        { q: 'How do you redirect programmatically in Nuxt?', options: ['window.location = "/x"', 'navigateTo("/x")', 'redirect("/x")', 'useRedirect("/x")'], answer: 1, explain: '`navigateTo()` works on both client and server.' }
      ]
    },
    {
      id: 'nuxt-layouts',
      title: 'Layouts, components & auto-imports',
      minutes: 5,
      background: [
        { type: 'p', text: '**Layouts** wrap pages with shared UI such as headers, sidebars and footers. `layouts/default.vue` is used automatically.' },
        { type: 'code', lang: 'vue', code: `<!-- layouts/default.vue -->
<template>
  <div>
    <AppHeader />     <!-- components/AppHeader.vue, auto-imported -->
    <main><slot /></main>
  </div>
</template>

<!-- pages/admin.vue: choose a different layout -->
<script setup>
definePageMeta({ layout: 'admin' })
</script>` },
        { type: 'list', items: [
          'Components in `components/` are auto-imported. Nested folders become prefixes: `components/base/Button.vue` → `<BaseButton>`.',
          'Prefix with `Lazy` to lazy-load: `<LazyHeavyChart v-if="show" />`.',
          'Wrap browser-only widgets in `<ClientOnly>` to skip them during SSR.',
          'Files in `composables/` and `utils/` are auto-imported too.'
        ] }
      ],
      quiz: [
        { q: 'Which layout applies when a page specifies none?', options: ['layouts/main.vue', 'layouts/default.vue', 'app.vue', 'No layout'], answer: 1, explain: '`default.vue` is used unless a page sets another layout.' },
        { q: '`components/form/Input.vue` is used in templates as…', options: ['<Input>', '<FormInput>', '<form-input-vue>', 'It must be imported'], answer: 1, explain: 'Directory names become component name prefixes.' },
        { q: 'How do you render a component only in the browser?', options: ['<NoSSR>', '<ClientOnly>', 'v-client', '<BrowserOnly>'], answer: 1, explain: '`<ClientOnly>` skips server rendering of its children.' }
      ]
    },
    {
      id: 'nuxt-data',
      title: 'Data fetching',
      minutes: 7,
      background: [
        { type: 'p', text: 'With SSR, data should be fetched **once on the server**, sent with the HTML, and **reused** during hydration instead of being fetched again in the browser. Nuxt\'s composables handle that for you.' },
        { type: 'code', lang: 'vue', code: `<script setup>
// useFetch: SSR-friendly fetch with caching & dedupe
const { data: posts, status, error, refresh } = await useFetch('/api/posts', {
  query: { page: 1 },
  pick: ['id', 'title']   // only send needed fields to the client
})

// useAsyncData: for any async function (SDKs, multiple calls)
const route = useRoute()
const { data: user } = await useAsyncData('user-' + route.params.id,
  () => $fetch('/api/users/' + route.params.id)
)
</script>

<template>
  <p v-if="status === 'pending'">Loading…</p>
  <p v-else-if="error">{{ error.message }}</p>
  <ul v-else><li v-for="p in posts" :key="p.id">{{ p.title }}</li></ul>
</template>` },
        { type: 'list', items: [
          '`useFetch(url)` ≈ `useAsyncData(key, () => $fetch(url))`.',
          '`$fetch` is a plain fetch helper (ofetch). Use it in **event handlers** (e.g. form submit), not for initial page data, or the data will be fetched twice (server + client).',
          'Options: `lazy: true` (don\'t block navigation), `server: false` (client only), `watch: [ref]` (refetch on change).',
          'Reactive URLs or query params automatically trigger refetches.'
        ] }
      ],
      quiz: [
        { q: 'Why use `useFetch` instead of plain `$fetch` in `<script setup>` for page data?', options: ['It is shorter', 'It avoids double-fetching by transferring server data to the client during hydration', '$fetch does not work in Nuxt', 'useFetch is faster on the network'], answer: 1, explain: 'useFetch/useAsyncData serialize the SSR result into the payload so the client reuses it.' },
        { q: 'Where is `$fetch` the right choice?', options: ['Initial page data', 'User-triggered actions like submitting a form', 'Layouts', 'Never'], answer: 1, explain: 'Event-driven requests don\'t need SSR deduplication.' },
        { q: 'What does `lazy: true` do in useFetch?', options: ['Caches forever', 'Doesn\'t block navigation; you handle the pending state', 'Fetches only on the server', 'Delays the request 1s'], answer: 1, explain: 'Lazy fetching lets the page render immediately while data loads.' },
        { q: 'What is the first argument of `useAsyncData`?', options: ['The URL', 'A unique key for caching/deduping', 'Options object', 'HTTP method'], answer: 1, explain: 'The key identifies the data in the payload and cache.' }
      ]
    },
    {
      id: 'nuxt-server',
      title: 'Server routes (API)',
      minutes: 6,
      background: [
        { type: 'p', text: 'Files in `server/api/` become API endpoints served by **Nitro**. This lets you build your backend in the same project.' },
        { type: 'code', lang: 'ts', code: `// server/api/hello.ts       →  GET /api/hello
export default defineEventHandler(() => {
  return { message: 'Hello from Nitro' }  // auto JSON
})

// server/api/users/[id].get.ts  →  GET /api/users/:id
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const user = await db.users.find(id)
  if (!user) throw createError({ statusCode: 404, statusMessage: 'Not found' })
  return user
})

// server/api/users.post.ts  →  POST /api/users
export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const q = getQuery(event)   // ?foo=bar
  return await db.users.create(body)
})` },
        { type: 'list', items: [
          'Method suffixes: `.get.ts`, `.post.ts`, `.put.ts`, `.delete.ts`.',
          'Helpers from **h3**: `readBody`, `getQuery`, `getRouterParam`, `setCookie`, `createError`.',
          '`server/middleware/` runs on every request; `server/utils/` is auto-imported on the server.',
          'Calling your own API with `useFetch("/api/...")` during SSR skips the HTTP round-trip and calls the handler directly.',
          'Server code never ships to the browser, so it is safe for secrets and DB access.'
        ] }
      ],
      quiz: [
        { q: 'Which file handles `POST /api/login`?', options: ['server/api/login.post.ts', 'pages/api/login.vue', 'api/login.js', 'server/login.ts'], answer: 0, explain: 'Method suffixes like `.post.ts` restrict the handler to that HTTP method.' },
        { q: 'How do you read a JSON request body in a handler?', options: ['event.body', 'await readBody(event)', 'req.json()', 'useBody()'], answer: 1, explain: '`readBody` from h3 parses the request body.' },
        { q: 'How do you return a 404 from a server route?', options: ['return 404', 'throw createError({ statusCode: 404 })', 'event.status(404)', 'navigateTo(404)'], answer: 1, explain: '`createError` produces a proper HTTP error response.' }
      ]
    },
    {
      id: 'nuxt-state',
      title: 'State, Pinia, middleware & config',
      minutes: 7,
      background: [
        { type: 'p', text: '**Shared state in SSR is tricky**: a module-level `ref()` on the server is shared by *all users\' requests*, which leaks data between users. Nuxt gives you SSR-safe options.' },
        { type: 'code', lang: 'ts', code: `// composables/useCounter.ts: SSR-safe shared state
export const useCounter = () => useState('counter', () => 0)

// Pinia in Nuxt
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@pinia/nuxt'],
  runtimeConfig: {
    apiSecret: '',                   // server-only (NUXT_API_SECRET)
    public: { apiBase: '/api' }      // exposed to client (NUXT_PUBLIC_API_BASE)
  }
})

// any component: stores in stores/ are auto-imported
const cart = useCartStore()
const config = useRuntimeConfig()` },
        { type: 'code', lang: 'ts', code: `// middleware/auth.ts: route middleware
export default defineNuxtRouteMiddleware((to, from) => {
  const user = useUserStore()
  if (!user.isLoggedIn) return navigateTo('/login')
})

// pages/dashboard.vue
definePageMeta({ middleware: 'auth' })
// name a file auth.global.ts to run it on every route` },
        { type: 'list', items: [
          '`useState(key, init)` is SSR-safe, shared, reactive state that is serialized to the client.',
          '`@pinia/nuxt` creates a fresh Pinia per request and hydrates it on the client automatically.',
          '`runtimeConfig` values can be overridden by `NUXT_*` environment variables at runtime.',
          'Plugins in `plugins/` run at app startup (e.g. register a library, provide helpers).'
        ] }
      ],
      quiz: [
        { q: 'Why is `const count = ref(0)` at module level dangerous in an SSR composable?', options: ['It is slower', 'It is shared across all requests on the server, leaking state between users', 'refs don\'t work in Nuxt', 'It causes hydration to skip'], answer: 1, explain: 'Server modules are singletons. Use `useState` or Pinia for per-request state.' },
        { q: 'Which runtimeConfig key is accessible in the browser?', options: ['runtimeConfig.apiSecret', 'runtimeConfig.public.apiBase', 'Both', 'Neither'], answer: 1, explain: 'Only keys under `public` are exposed to the client.' },
        { q: 'How do you make route middleware run on every route?', options: ['Name it *.global.ts', 'Add it to app.vue', 'Use server/middleware', 'Set global: true in nuxt.config'], answer: 0, explain: 'The `.global` suffix registers it for all routes.' },
        { q: 'Which module integrates Pinia into Nuxt?', options: ['nuxt-pinia-store', '@pinia/nuxt', '@nuxt/state', 'pinia/ssr'], answer: 1, explain: '`@pinia/nuxt` is the official integration.' }
      ]
    },
    {
      id: 'nuxt-render',
      title: 'Rendering modes, SEO & deploy',
      minutes: 6,
      background: [
        { type: 'p', text: 'Nuxt can render **per route** in different ways: universal SSR (default), client-only SPA, static pre-rendering (SSG), or cached SSR (ISR/SWR).' },
        { type: 'code', lang: 'ts', code: `// nuxt.config.ts: hybrid rendering
export default defineNuxtConfig({
  routeRules: {
    '/':           { prerender: true },     // static HTML at build time
    '/blog/**':    { isr: 3600 },           // regenerate at most hourly
    '/dashboard/**': { ssr: false },        // SPA, client-rendered
    '/api/**':     { cors: true }
  }
})` },
        { type: 'code', lang: 'vue', code: `<script setup>
// SEO & head management
useSeoMeta({
  title: 'My Product',
  description: 'The best product ever',
  ogImage: '/og.png'
})
useHead({ htmlAttrs: { lang: 'en' } })
</script>` },
        { type: 'list', items: [
          '`nuxt build` produces a server build (`.output/`); run with `node .output/server/index.mjs`.',
          '`nuxt generate` pre-renders the whole site to static files.',
          'Nitro **presets** target Vercel, Netlify, Cloudflare, AWS Lambda, Node and more, often detected automatically.',
          '**Hydration mismatch** warnings occur when server and client render different HTML (e.g. using `Date.now()` or `window` during render).'
        ] }
      ],
      quiz: [
        { q: 'Which routeRule makes a route a client-only SPA?', options: ['{ prerender: true }', '{ ssr: false }', '{ isr: 60 }', '{ spa: true }'], answer: 1, explain: '`ssr: false` disables server rendering for those routes.' },
        { q: 'Which command pre-renders an entire site as static files?', options: ['nuxt build', 'nuxt generate', 'nuxt static', 'nuxt export'], answer: 1, explain: '`nuxt generate` produces a fully static output.' },
        { q: 'What commonly causes a hydration mismatch?', options: ['Using useFetch', 'Rendering values that differ between server and client, like Math.random()', 'Using Pinia', 'Using NuxtLink'], answer: 1, explain: 'Server and client HTML must match. Non-deterministic values break that.' },
        { q: 'Which composable sets meta tags for SEO in a type-safe way?', options: ['useMeta', 'useSeoMeta', 'defineSeo', 'useTitle'], answer: 1, explain: '`useSeoMeta` sets title, description, Open Graph tags and more.' }
      ]
    }
  ]
}
