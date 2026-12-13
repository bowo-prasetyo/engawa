import { ref, shallowRef } from 'vue'
import { loadPrompts, dailyPrompt, drawAnother } from '../services/prompts.js'

const prompts = shallowRef([])
const current = ref(null)
const failed = ref(false)
let loading = null

export function usePrompts() {
  async function ensureLoaded() {
    loading ??= loadPrompts()
      .then((list) => {
        prompts.value = list
        current.value ??= dailyPrompt(list)
      })
      .catch(() => {
        failed.value = true
        loading = null
      })
    return loading
  }
  function another() {
    current.value = drawAnother(prompts.value, current.value?.id)
  }
  function byId(id) {
    return prompts.value.find((p) => p.id === id) ?? null
  }
  return { prompts, current, failed, ensureLoaded, another, byId }
}
