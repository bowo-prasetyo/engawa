// Per-visit state that lives only in this tab: the lantern and today's mood.
import { ref } from 'vue'
import { loadLantern, relightLantern } from '../services/lantern.js'

export const MOODS = ['heavy', 'grateful', 'silence', 'conversation']
const MOOD_KEY = 'engawa:mood'

function readMood() {
  try {
    const value = globalThis.sessionStorage?.getItem(MOOD_KEY)
    return MOODS.includes(value) ? value : null
  } catch {
    return null
  }
}

const lantern = ref(loadLantern())
const mood = ref(readMood())

export function useSession() {
  function setMood(next) {
    mood.value = MOODS.includes(next) ? next : null
    try {
      if (mood.value) sessionStorage.setItem(MOOD_KEY, mood.value)
      else sessionStorage.removeItem(MOOD_KEY)
    } catch {
      // not essential
    }
  }
  function relight() {
    lantern.value = relightLantern()
  }
  return { lantern, mood, setMood, relight, MOODS }
}
