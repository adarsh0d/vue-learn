// Staff-level track: decisions, trade-offs and leadership around Vue/Nuxt systems.
export default {
  id: 'arch',
  title: 'Frontend Architecture',
  icon: '🏛️',
  color: '#a78bfa',
  blurb: 'Staff-level decisions: rendering, state, scale, performance, quality, security and migrations.',
  lessons: [
    {
      id: 'arch-rendering-decision',
      level: 'staff',
      title: 'Choosing a rendering architecture',
      minutes: 12,
      background: [
        { type: 'p', text: 'A staff engineer\'s job is less "which framework" and more "**which constraints matter most for this product**". Start from requirements, not technology.' },
        { type: 'table', head: ['Requirement', 'Pushes you towards'], rows: [
          ['SEO and link previews matter', 'SSR / SSG / ISR (Nuxt)'],
          ['Content changes rarely, huge traffic', 'SSG + CDN, ISR for long tails'],
          ['Highly personalised, behind login', 'SPA or SSR without shared caching'],
          ['Low-end devices / emerging markets', 'Less JS: SSR + islands + lazy hydration'],
          ['Team has no backend/ops capacity', 'Static hosting or a managed platform; avoid self-run SSR'],
          ['Real-time collaborative app', 'SPA shell + websockets; SSR only for the landing pages'],
          ['Embedding in other sites / micro-frontends', 'Web Components (`defineCustomElement`) or module federation']
        ] },
        { type: 'list', items: [
          '**SSR is an operational commitment**: servers to run, scale, monitor and secure; cold starts; cache invalidation. The SEO/LCP benefit must justify it.',
          '**Hybrid is the norm**: Nuxt `routeRules` let one app mix prerendered marketing, SWR catalogue and SPA dashboard.',
          '**Measure the decision**: define success metrics (LCP p75, conversion, infra cost) *before* migrating so you can evaluate it afterwards.'
        ] },
        { type: 'h', text: 'Write it down: an ADR' },
        { type: 'code', lang: 'text', code: `ADR-012: Rendering strategy for the storefront
Status: Accepted (2026-03-02)
Context: 70% mobile traffic, SEO-dependent acquisition, LCP p75 = 4.1s (SPA).
Decision: Nuxt with routeRules: prerender marketing, SWR(600) for category pages,
          SSR (no shared cache) for PDP with stock, SPA for /account/**.
Consequences: + LCP target 2.2s; + link previews. − Node service to operate (owner: Web Platform),
          − cache invalidation via webhook on catalogue publish. Revisit if infra cost > X/month.
Alternatives: SSG-only (rejected: 400k SKUs, build time); keep SPA + prerender.io (rejected: SEO risk).` },
        { type: 'staff', text: 'Good architecture docs state the **constraints, the options considered, the decision, and its costs**, including who owns the new operational surface. Reviewers should be able to disagree with the reasoning, not just the conclusion.' }
      ],
      quiz: [
        { q: 'An internal admin tool behind SSO, used on desktop. Default rendering choice?', options: ['SSR with ISR', 'SPA (static hosting)', 'SSG for every record', 'Islands'], answer: 1, explain: 'No SEO, logged-in, desktop: SSR\'s operational cost buys little.' },
        { q: 'What is the biggest hidden cost of adopting SSR?', options: ['Larger CSS', 'Operating a production server (scaling, monitoring, caching, security)', 'Slower development builds', 'No TypeScript'], answer: 1, explain: 'SSR moves rendering into a service your team must run.' },
        { q: 'What makes an ADR useful?', options: ['Length', 'Context, options considered, decision and consequences (incl. ownership)', 'Diagrams only', 'Approval signatures'], answer: 1, explain: 'It preserves reasoning so future teams can revisit decisions.' },
        { q: 'A 400k-product catalogue with frequent updates. Which is least suitable alone?', options: ['SWR', 'ISR', 'Full SSG at build time', 'SSR with CDN cache'], answer: 2, explain: 'Build time and staleness make full SSG impractical at that scale.' }
      ]
    },
    {
      id: 'arch-state',
      level: 'staff',
      title: 'State architecture across an app',
      minutes: 11,
      background: [
        { type: 'p', text: 'Most front-end complexity is state complexity. Classify every piece of state by **owner**, **lifetime** and **sharing**, then pick the simplest home.' },
        { type: 'table', head: ['Category', 'Examples', 'Home'], rows: [
          ['Server cache', 'Products, orders, user profile', 'useAsyncData / Pinia Colada / TanStack Query'],
          ['URL state', 'Filters, sort, pagination, selected tab', 'Route params & query'],
          ['Global client', 'Session, cart, feature flags, theme', 'Pinia'],
          ['Local UI', 'Dropdown open, hover, input focus', 'Component `ref`'],
          ['Form', 'Draft values, validation, dirty flags', 'Local state + form lib (VeeValidate, FormKit)'],
          ['Persistent client', 'Preferences, recent searches', 'localStorage/IndexedDB via composable']
        ] },
        { type: 'list', items: [
          '**Derive, don\'t duplicate**: if it can be computed from other state, make it a `computed`. Duplicated state drifts.',
          '**Single writer**: each piece of state should have one clear owner that mutates it; others request changes via actions/events.',
          '**Make impossible states impossible**: prefer a status union (`"idle" | "loading" | "success" | "error"`) over independent booleans `isLoading`, `isError`, `hasData`.',
          '**Keep URL as state** for anything a user would bookmark, share or expect Back to restore.'
        ] },
        { type: 'code', lang: 'ts', code: `// ❌ 3 booleans = 8 combinations, most invalid
const isLoading = ref(false), isError = ref(false), data = ref(null)

// ✅ discriminated union
type State<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: Error }` },
        { type: 'staff', text: 'When reviewing a feature design, ask for its **state diagram**. Bugs hide in the transitions nobody drew: what happens on refetch while editing, on logout mid-request, on navigating back after a failed save.' }
      ],
      quiz: [
        { q: 'Where should "selected sort order on the product list" live if users share links?', options: ['Pinia', 'URL query', 'Component ref', 'Cookie'], answer: 1, explain: 'Shareable and Back-button friendly.' },
        { q: 'Why prefer a status union over separate isLoading/isError booleans?', options: ['Smaller bundles', 'It makes invalid combinations unrepresentable', 'It is faster', 'Vue requires it'], answer: 1, explain: 'Booleans allow states like loading AND error simultaneously.' },
        { q: '`fullName` is stored in state and updated whenever first/last name change. Better approach?', options: ['A watcher', 'A computed derived from first and last name', 'Two stores', 'localStorage'], answer: 1, explain: 'Derived values should be computed, not synchronised.' }
      ]
    },
    {
      id: 'arch-scale-codebase',
      level: 'staff',
      title: 'Scaling codebases & teams',
      minutes: 12,
      background: [
        { type: 'p', text: 'Past ~10 engineers on one front-end, the main problems are **coupling** and **ownership**, not syntax. Structure the code around business domains and make boundaries enforceable.' },
        { type: 'code', lang: 'text', code: `src/
  app/            # bootstrapping: router, plugins, providers
  shared/         # design system, utils, API client: NO business logic
  features/
    cart/         # public API: index.ts exports components/composables
      components/  composables/  store.ts  api.ts  index.ts
    checkout/     # may import from cart's index.ts, never its internals
    catalog/
  pages/          # thin: compose features, no business logic` },
        { type: 'list', items: [
          '**Dependency direction**: pages → features → shared. Never shared → features. Enforce with `eslint-plugin-boundaries` or `import/no-restricted-paths`.',
          '**Public APIs per feature** (`index.ts`). Internals can change without breaking other teams.',
          '**Monorepo** (pnpm workspaces + Turborepo/Nx) once you have several apps or shared packages: atomic changes across packages, shared tooling, affected-only CI.',
          '**Design system as a package** with its own versioning, Storybook/Histoire docs, visual regression and accessibility tests.',
          '**CODEOWNERS** map directories to teams, which makes ownership explicit in reviews.',
          '**Micro-frontends** solve *organisational* problems (independent deploys for many teams) at a real cost in performance, consistency and complexity. They are rarely the first answer.'
        ] },
        { type: 'staff', text: 'Conway\'s Law cuts both ways: your architecture will mirror your org chart. If two teams constantly block each other in one folder, fix the **boundary** (ownership + public API) before reaching for a new framework or micro-frontends.' }
      ],
      quiz: [
        { q: 'Which import direction should be forbidden?', options: ['pages → features', 'features → shared', 'shared → features', 'app → shared'], answer: 2, explain: 'Shared code must not depend on business features, or it stops being shared.' },
        { q: 'What problem do micro-frontends primarily solve?', options: ['Runtime performance', 'Independent deployment/ownership for many teams', 'SEO', 'Type safety'], answer: 1, explain: 'They are an organisational scaling tool with technical costs.' },
        { q: 'How do you enforce feature boundaries automatically?', options: ['Code review only', 'Lint rules for import paths (e.g. eslint-plugin-boundaries)', 'Comments', 'Separate git repos always'], answer: 1, explain: 'Automated rules scale better than reviewer memory.' },
        { q: 'What is Conway\'s Law?', options: ['Bundles double every year', 'System designs mirror the communication structure of the organisation', 'Tests should be 70% unit', 'Every abstraction leaks'], answer: 1, explain: 'Org structure and architecture shape each other.' }
      ]
    },
    {
      id: 'arch-perf-budget',
      level: 'staff',
      title: 'Performance as a product requirement',
      minutes: 11,
      background: [
        { type: 'list', items: [
          '**Budgets**: e.g. "≤ 170 KB compressed JS on the critical path for mobile routes, LCP p75 ≤ 2.5s, INP p75 ≤ 200ms". Encode them in CI (size-limit, Lighthouse CI, bundle analysis diffs on PRs).',
          '**Field over lab**: collect RUM with `web-vitals`, segment by route, device class, country and release.',
          '**Attribution**: INP attribution tells you *which* interaction and script were slow; LCP attribution tells you which element and phase (TTFB, resource load, render delay).',
          '**Third parties** (tag managers, chat widgets, A/B tools) are often the largest cost. Govern them like dependencies, with an owner and a budget.'
        ] },
        { type: 'code', lang: 'ts', code: `// plugins/vitals.client.ts: ship field data with route + release context
import { onLCP, onINP, onCLS } from 'web-vitals/attribution'
export default defineNuxtPlugin(() => {
  const route = useRoute(); const release = useRuntimeConfig().public.release
  const send = (m) => navigator.sendBeacon('/api/vitals', JSON.stringify({
    name: m.name, value: m.value, rating: m.rating, route: route.name, release,
    target: m.attribution?.interactionTarget ?? m.attribution?.element
  }))
  onLCP(send); onINP(send); onCLS(send)
})` },
        { type: 'staff', text: 'Tie performance to business metrics (conversion, bounce, retention) with experiments or before/after analysis. "LCP improved 800ms and checkout conversion rose 3%" gets roadmap time; "Lighthouse went from 72 to 91" usually doesn\'t.' }
      ],
      quiz: [
        { q: 'Why segment RUM data by device class?', options: ['Privacy', 'Averages hide slow experiences on low-end devices', 'Required by law', 'To reduce data'], answer: 1, explain: 'p75 on mid-range Android often differs dramatically from desktop.' },
        { q: 'What does INP attribution help identify?', options: ['DNS time', 'Which interaction/element and script caused slow responsiveness', 'Image formats', 'Cache hits'], answer: 1, explain: 'Attribution points to the slow interaction target and phases.' },
        { q: 'How do you prevent bundle-size regressions?', options: ['Ask nicely', 'Size budgets enforced in CI on every PR', 'Minify twice', 'Use more CDNs'], answer: 1, explain: 'Automated budgets catch regressions when they are cheap to fix.' }
      ]
    },
    {
      id: 'arch-quality',
      level: 'staff',
      title: 'Quality strategy: testing, releases & observability',
      minutes: 11,
      background: [
        { type: 'table', head: ['Layer', 'Tooling', 'Catches'], rows: [
          ['Static', 'TypeScript (vue-tsc), ESLint, Prettier', 'Type errors, unsafe patterns, style drift'],
          ['Unit', 'Vitest', 'Logic in composables, stores, utils'],
          ['Component', 'Vitest + Test Utils / Testing Library, browser mode', 'Rendering, interaction, accessibility'],
          ['Visual', 'Chromatic, Playwright screenshots', 'Unintended UI changes in the design system'],
          ['Contract', 'OpenAPI-generated types, Pact', 'Front/back API drift'],
          ['E2E', 'Playwright', 'Critical journeys across the real stack'],
          ['Production', 'Sentry, RUM, synthetic checks, feature-flag metrics', 'What actually breaks for users']
        ] },
        { type: 'list', items: [
          '**Generate API types** from OpenAPI (`openapi-typescript`) so backend changes break the build, not production.',
          '**Feature flags** decouple deploy from release: dark-launch, percentage rollouts, kill switches. Remove stale flags as tech debt.',
          '**Preview deployments** per PR make design/product review part of CI.',
          '**Source maps** uploaded privately to your error tracker, never served publicly if code is sensitive.'
        ] },
        { type: 'staff', text: 'Track **DORA-style metrics** for the front-end (deploy frequency, lead time, change failure rate, time to restore). They show whether quality investments actually make the team faster, which is the argument leadership responds to.' }
      ],
      quiz: [
        { q: 'What best prevents silent API contract drift between backend and frontend?', options: ['More E2E tests', 'Types generated from the API schema (OpenAPI) checked in CI', 'Manual QA', 'Logging'], answer: 1, explain: 'Schema-driven types turn drift into compile errors.' },
        { q: 'What does a feature flag decouple?', options: ['CSS from JS', 'Deploying code from releasing it to users', 'Frontend from backend', 'Tests from builds'], answer: 1, explain: 'Ship dark, release gradually, kill quickly.' },
        { q: 'Which layer is best for catching unintended UI changes in a design system?', options: ['Unit tests', 'Visual regression tests', 'Type checking', 'Load tests'], answer: 1, explain: 'Screenshot diffs catch visual regressions that assertions miss.' }
      ]
    },
    {
      id: 'arch-security',
      level: 'staff',
      title: 'Front-end security for Vue/Nuxt systems',
      minutes: 12,
      background: [
        { type: 'list', items: [
          '**XSS**: Vue escapes interpolations by default. Risk comes from `v-html`, `innerHTML`, `:href="userUrl"` with `javascript:` URLs, and **server-side state injection**. Sanitise HTML with DOMPurify; validate URL protocols.',
          '**Template injection**: never compile user-provided strings as Vue templates (runtime compiler + user content = code execution).',
          '**CSP**: a strict Content Security Policy (nonce/hash-based scripts) limits the blast radius of XSS. Nuxt supports nonces via `nuxt-security`.',
          '**Secrets**: anything in the client bundle or `runtimeConfig.public` is public. Audit built JS for keys in CI (secret scanning).',
          '**SSR cross-request leaks**: module-level state on the server; caches serving personalised HTML.',
          '**Supply chain**: lockfiles, `npm audit`/Dependabot/Renovate, pinned CDN versions with SRI hashes, and minimal third-party scripts.',
          '**AuthZ on the server**: client guards are UX. Every API checks permissions.'
        ] },
        { type: 'code', lang: 'vue', code: `<script setup>
import DOMPurify from 'dompurify'
const safeHtml = computed(() => DOMPurify.sanitize(props.comment))
const safeHref = computed(() => {
  try { const u = new URL(props.link, location.origin)
        return ['http:', 'https:', 'mailto:'].includes(u.protocol) ? u.href : '#' }
  catch { return '#' }
})
</script>
<template>
  <div v-html="safeHtml" />
  <a :href="safeHref" rel="noopener noreferrer">link</a>
</template>` },
        { type: 'staff', text: 'Run a lightweight **threat model** for every new surface (new SSR route, embed, file upload, OAuth flow): what is trusted, where data crosses boundaries, and what the worst case is. Pair with the security team early; retrofitting CSP or auth boundaries into a mature app is expensive.' }
      ],
      quiz: [
        { q: 'Which is an XSS risk even though Vue escapes `{{ }}`?', options: ['{{ user.name }}', '<a :href="user.website"> with a javascript: URL', ':class binding', 'v-if'], answer: 1, explain: 'Attribute bindings don\'t validate URL protocols. Allow-list http/https.' },
        { q: 'Why is compiling user-provided strings as Vue templates dangerous?', options: ['It is slow', 'Template expressions execute JavaScript, so it becomes code injection', 'Breaks SSR only', 'Templates can\'t be compiled at runtime'], answer: 1, explain: 'Template expressions run JavaScript.' },
        { q: 'What does a nonce-based CSP achieve?', options: ['Faster scripts', 'Only scripts with the per-response nonce can execute, which limits XSS impact', 'Hides source code', 'Encrypts cookies'], answer: 1, explain: 'Injected scripts lack the nonce and are blocked.' },
        { q: 'You load Vue from a CDN in production. What reduces supply-chain risk?', options: ['Use @latest', 'Pin exact versions with Subresource Integrity (SRI) hashes, or self-host', 'Load it twice', 'Use HTTP'], answer: 1, explain: 'SRI ensures the file matches the expected hash.' }
      ]
    },
    {
      id: 'arch-migrations',
      level: 'staff',
      title: 'Migrations & technical leadership',
      minutes: 12,
      background: [
        { type: 'p', text: 'Large migrations (Vue 2 → 3, Vuex → Pinia, Nuxt 2 → 3/4, Options → Composition API) fail when they are big-bang. They succeed when they are **incremental, measurable and reversible**.' },
        { type: 'list', items: [
          '**Vue 2 → 3**: Vue 2 reached end of life on 31 Dec 2023. Use the **migration build** (`@vue/compat`) to run Vue 3 with Vue 2 behaviour and per-feature deprecation warnings, then fix warnings feature by feature. Watch out for breaking dependencies (UI libraries are usually the bottleneck), filters removal, `$listeners` merged into `$attrs`, `v-model` changes, and the event bus pattern (`$on`) being removed.',
          '**Vuex → Pinia**: both can coexist. Migrate one module at a time into a store with the same id/shape, update its consumers, then delete the module.',
          '**Options → Composition API**: not required. Migrate when touching code, prioritising components that need logic reuse. Mixed codebases are fine.',
          '**Strangler fig** for apps: route new pages to the new stack (reverse proxy or Nuxt layer) while the old one shrinks.'
        ] },
        { type: 'table', head: ['Phase', 'Exit criteria'], rows: [
          ['Discovery', 'Inventory of deps/patterns, risk list, effort estimate, success metrics'],
          ['Enablement', 'Tooling, codemods, lint rules preventing new legacy code, docs/examples'],
          ['Incremental migration', 'Per-feature progress dashboard; regressions caught by tests and RUM'],
          ['Cleanup', 'Compat layers removed, legacy lint rules deleted, retro written']
        ] },
        { type: 'staff', text: 'Your leverage as a staff engineer is **making the right thing the easy thing**: codemods, lint rules that block new legacy patterns, golden-path templates, office hours, and a visible progress dashboard. Then secure explicit roadmap capacity, because migrations done "in spare time" stall at 80%.' }
      ],
      quiz: [
        { q: 'What is `@vue/compat`?', options: ['A Vue 2 polyfill', 'A Vue 3 build that emulates Vue 2 behaviour with deprecation warnings', 'A testing library', 'A Nuxt module'], answer: 1, explain: 'The migration build lets you upgrade incrementally.' },
        { q: 'Can Vuex and Pinia run in the same app during migration?', options: ['No', 'Yes, migrate module by module', 'Only in Nuxt', 'Only with SSR disabled'], answer: 1, explain: 'They are independent libraries.' },
        { q: 'What is the "strangler fig" pattern?', options: ['Deleting code in one release', 'Gradually routing functionality to the new system until the old one can be removed', 'Forking the framework', 'Rewriting tests first'], answer: 1, explain: 'Incremental replacement around the edges of the legacy system.' },
        { q: 'Which tactic best stops a migration from going backwards?', options: ['A wiki page', 'Lint rules that block new usage of legacy patterns', 'Weekly reminders', 'Freezing all features'], answer: 1, explain: 'Automated guardrails stop the legacy surface from growing.' }
      ]
    }
  ]
}
