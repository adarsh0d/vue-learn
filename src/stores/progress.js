// Options-style Pinia store that tracks learning progress.
import { defineStore } from 'pinia'
import { tracks } from '../content/index.js'

export const PASS_RATIO = 0.7

const trackById = (id) => tracks.find(t => t.id === id)
const lessonsInScope = (track, scope) =>
  scope === 'all' ? track.lessons : track.lessons.filter(l => l.level === scope)

export const useProgressStore = defineStore('progress', {
  state: () => ({
    scores: {},      // { [lessonId]: bestRatio (0..1) }
    exams: {},       // { ['trackId:scope']: bestRatio }
    unlockAll: false // lets you skip the gating
  }),

  getters: {
    isPassed: (state) => (lessonId) => (state.scores[lessonId] ?? 0) >= PASS_RATIO,

    // The first lesson of every level is open, so experienced engineers can jump
    // straight to Advanced or Staff. Within a level, lessons unlock in order.
    isUnlocked() {
      return (trackId, index) => {
        if (this.unlockAll || index === 0) return true
        const lessons = trackById(trackId).lessons
        if (lessons[index].level !== lessons[index - 1].level) return true
        return this.isPassed(lessons[index - 1].id)
      }
    },

    scopeProgress() {
      return (trackId, scope = 'all') => {
        const lessons = lessonsInScope(trackById(trackId), scope)
        const done = lessons.filter(l => this.isPassed(l.id)).length
        return { done, total: lessons.length, pct: lessons.length ? Math.round((done / lessons.length) * 100) : 0 }
      }
    },

    trackProgress() {
      return (trackId) => this.scopeProgress(trackId, 'all')
    },

    examUnlocked() {
      return (trackId, scope = 'all') => {
        if (this.unlockAll) return true
        const p = this.scopeProgress(trackId, scope)
        return p.done === p.total
      }
    },

    examPassed: (state) => (trackId, scope = 'all') => (state.exams[trackId + ':' + scope] ?? 0) >= PASS_RATIO,

    anyExamPassed() {
      return (trackId) => ['all', 'foundations', 'advanced', 'staff'].some(s => this.examPassed(trackId, s))
    },

    overall() {
      const all = tracks.flatMap(t => t.lessons)
      const done = all.filter(l => this.isPassed(l.id)).length
      return Math.round((done / all.length) * 100)
    }
  },

  actions: {
    recordLesson(lessonId, ratio) {
      this.scores[lessonId] = Math.max(this.scores[lessonId] ?? 0, ratio)
    },
    recordExam(trackId, scope, ratio) {
      const key = trackId + ':' + scope
      this.exams[key] = Math.max(this.exams[key] ?? 0, ratio)
    },
    reset() {
      this.$reset()
    }
  },

  persist: true // read by our custom plugin in persist.js
})
