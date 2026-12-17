// "Delete everything Engawa stores on this device" (design §3.2).
//
// Tsugite, Ishizue, Tsumugi and Shikii live on the same origin (bowo-prasetyo.github.io) and
// share IndexedDB, localStorage, sessionStorage and Cache Storage with
// Engawa. So this removes only what is Engawa's: the "engawa" database and
// keys prefixed "engawa:". Never localStorage.clear() or sessionStorage.clear(),
// never another app's database or cache, never Clear-Site-Data.
// tests/isolation.test.js checks that every neighbor's data survives.
import { deleteJournal } from './storage.js'
import { PREFIX } from './settings.js'

/** Remove the keys that start with Engawa's prefix; returns how many. */
export function clearPrefixedKeys(storage) {
  if (!storage) return 0
  const keys = []
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (key?.startsWith(PREFIX)) keys.push(key)
  }
  for (const key of keys) storage.removeItem(key)
  return keys.length
}

function clearStore(get) {
  try {
    clearPrefixedKeys(get())
    return true
  } catch {
    return false // storage can throw when blocked by privacy settings
  }
}

export async function clearAllEngawaData({
  local = () => globalThis.localStorage,
  session = () => globalThis.sessionStorage,
} = {}) {
  await deleteJournal()
  const localCleared = clearStore(local)
  const sessionCleared = clearStore(session)
  return { storageBlocked: !localCleared || !sessionCleared }
}
