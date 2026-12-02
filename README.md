# VueLearn: Vue, Pinia & Nuxt, from foundations to staff level

An interactive course: background reading, live demos, and a quiz at every step.

- **4 tracks**: Vue 3 → Pinia → Nuxt → Frontend Architecture
- **53 lessons, 211 questions**, in three levels:
  - **Foundations**: core concepts and APIs
  - **Advanced**: internals, patterns and tooling (scheduler, escape hatches, typed components, Nitro, plugins, testing…)
  - **Staff**: architecture and trade-offs (reactivity internals, compiler/renderer, performance engineering, SSR safety, store architecture, rendering strategy, caching, security, migrations, ADRs)
- Lessons include "Under the hood" deep dives, "Pitfall" and "Staff lens" callouts, comparison tables, and code-reading quiz questions.
- Score **70%** to unlock the next lesson. The first lesson of each level is always open, so experienced engineers can jump straight to Advanced or Staff.
- **Exams** per track: full-track or per-level, 12 random questions each.
- Progress is saved in `localStorage`.

## Run locally

```sh
./start.sh          # http://localhost:5173
```

You only need Python 3 and an internet connection (Vue and Pinia load from a CDN). There is no build step and no `npm install`.

## Host it for free

The app is a static site with hash-based routing, so any static host works with **no build command**.

### Option A: GitHub Pages (recommended; workflow included)

1. Create an empty **public** repo on GitHub, e.g. `vue-learn`.
2. Push this folder:
   ```sh
   git init -b main
   git add .
   git commit -m "VueLearn"
   git remote add origin https://github.com/<you>/vue-learn.git
   git push -u origin main
   ```
3. In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. The included workflow (`.github/workflows/deploy.yml`) deploys on every push to `main`.
   Your URL: `https://<you>.github.io/vue-learn/`

### Option B: Netlify Drop (no git)

Go to https://app.netlify.com/drop and drag this folder onto the page. You get a `*.netlify.app` URL in seconds.

### Option C: Cloudflare Pages / Vercel

Import the repo, set **framework preset: None**, **build command: empty**, **output directory: `/`** (root).

## Project layout

```
index.html                   import map (vue, pinia) + mount point
src/main.js                  createApp + Pinia + persist plugin
src/App.js                   layout, sidebar grouped by level
src/router.js                tiny hash router
src/stores/progress.js       Pinia options store (state, getters, actions)
src/stores/persist.js        Pinia plugin → localStorage
src/components/              Home, LessonView, Quiz, ExamView, Blocks (recursive), Demos
src/content/                 lessons + quizzes
  vue.js, pinia.js, nuxt.js              Foundations
  vue-advanced.js, pinia-advanced.js,
  nuxt-advanced.js                       Advanced & Staff
  architecture.js                        Frontend Architecture track (Staff)
  index.js                               assembles tracks, defines levels
.github/workflows/deploy.yml GitHub Pages deployment
```

## Adding a lesson

Add an object to a lesson array in `src/content/*.js`:

```js
{
  id: 'vue-teleport', level: 'advanced', title: 'Teleport', minutes: 6,
  background: [
    { type: 'p', text: 'Supports `code`, **bold** and *italic*' },
    { type: 'h', text: 'Sub-heading' },
    { type: 'code', lang: 'vue', code: '...' },
    { type: 'list', items: ['...'] },
    { type: 'table', head: ['A', 'B'], rows: [['1', '2']] },
    { type: 'tip' | 'warn' | 'staff', text: '...' },
    { type: 'deep', title: 'Under the hood', blocks: [ /* nested blocks */ ] }
  ],
  demo: 'counter',   // optional key from src/components/Demos.js
  quiz: [ { q: '...', code: 'optional snippet', options: ['a', 'b', 'c'], answer: 0, explain: '...' } ]
}
```
