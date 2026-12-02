// A minimal Pinia plugin: any store with `persist: true` in its options
// is restored from localStorage on creation and saved on every change.
export function persistPlugin({ store, options }) {
  if (!options.persist) return
  const key = `vuelearn:${store.$id}`
  try {
    const saved = localStorage.getItem(key)
    if (saved) store.$patch(JSON.parse(saved))
  } catch (e) {
    console.warn('Could not restore store', store.$id, e)
  }
  store.$subscribe((_mutation, state) => {
    localStorage.setItem(key, JSON.stringify(state))
  }, { detached: true })
}
