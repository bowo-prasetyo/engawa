import { reactive, readonly } from 'vue'
import { changePassphrase, disableLock, enableLock, getLock, unlockJournal } from '../services/storage.js'

/** Minutes a hidden tab stays unlocked before the journal locks itself. */
export const AUTO_LOCK_MINUTES = 10

// The journal key lives only in this module's memory: never in storage, and
// gone when the tab closes, the page reloads or the journal locks.
let key = null
let hiddenTimer = null
let hiddenAt = null

const state = reactive({
  // 'unknown' until checked, then 'none' (no passphrase), 'locked' or 'unlocked'
  status: 'unknown',
})

async function refresh() {
  const lock = await getLock()
  if (!lock) key = null
  state.status = !lock ? 'none' : key ? 'unlocked' : 'locked'
}

async function unlock(passphrase) {
  key = await unlockJournal(passphrase)
  state.status = 'unlocked'
}

function lockNow() {
  key = null
  if (state.status === 'unlocked') state.status = 'locked'
}

async function enable(passphrase) {
  key = await enableLock(passphrase)
  state.status = 'unlocked'
}

async function disable(passphrase) {
  await disableLock(passphrase)
  key = null
  state.status = 'none'
}

async function change(oldPassphrase, newPassphrase) {
  await changePassphrase(oldPassphrase, newPassphrase)
}

/** After "Delete everything". */
function reset() {
  key = null
  state.status = 'none'
}

if (typeof document !== 'undefined') {
  const limit = AUTO_LOCK_MINUTES * 60_000
  document.addEventListener('visibilitychange', () => {
    clearTimeout(hiddenTimer)
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now()
      if (key) hiddenTimer = setTimeout(lockNow, limit)
    } else {
      // Timers in background tabs can be delayed, so check the clock as well.
      if (hiddenAt !== null && Date.now() - hiddenAt >= limit) lockNow()
      hiddenAt = null
    }
  })
}

export function useJournalLock() {
  return { state: readonly(state), refresh, unlock, lockNow, enable, disable, change, reset, currentKey: () => key, AUTO_LOCK_MINUTES }
}
