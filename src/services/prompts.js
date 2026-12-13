// Wisdom cards from /data/prompts.json (design §7.3).
import { dataUrl } from '../i18n/pages.js'
let cache = null

export async function loadPrompts(fetcher = globalThis.fetch) {
  if (cache) return cache
  const response = await fetcher(dataUrl('prompts.json'))
  if (!response.ok) throw new Error(`Could not load prompts (${response.status})`)
  cache = await response.json()
  return cache
}

export function resetPromptCache() {
  cache = null
}

/** Stable string hash (FNV-1a), used to pick the same card all day. */
export function hashString(value) {
  let hash = 0x811c9dc5
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

export function localDateKey(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** The same card for everyone on the same local date. */
export function dailyPrompt(prompts, date = new Date()) {
  if (!prompts.length) return null
  return prompts[hashString(localDateKey(date)) % prompts.length]
}

/** A different card from the current one, chosen at random. */
export function drawAnother(prompts, currentId, random = Math.random) {
  const others = prompts.filter((p) => p.id !== currentId)
  if (!others.length) return prompts[0] ?? null
  return others[Math.floor(random() * others.length)]
}

export function promptText(prompt, locale) {
  return prompt?.text?.[locale] || prompt?.text?.en || ''
}
