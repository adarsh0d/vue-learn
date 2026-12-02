// Entry point. This app is itself built with Vue 3 + Pinia,
// so reading its source is part of the lesson.
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.js'
import { persistPlugin } from './stores/persist.js'

const pinia = createPinia()
pinia.use(persistPlugin) // a tiny Pinia plugin that saves stores to localStorage

createApp(App).use(pinia).mount('#app')
