// Private journal storage in IndexedDB. Nothing here ever leaves the device.
import { openDB, deleteDB } from 'idb'

export const DB_NAME = 'engawa'
const DB_VERSION = 1
const ENTRIES = 'entries'
export const MAX_TEXT_LENGTH = 50_000

let dbPromise = null

function db() {
  dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(database) {
      const store = database.createObjectStore(ENTRIES, { keyPath: 'id' })
      store.createIndex('createdAt', 'createdAt')
    },
  })
  return dbPromise
}

function newId() {
  return globalThis.crypto.randomUUID()
}

/** Validate and normalize an entry; returns null when it is not usable. */
export function normalizeEntry(raw) {
  if (raw == null || typeof raw !== 'object') return null
  const { id, createdAt, updatedAt, text } = raw
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) return null
  if (typeof text !== 'string' || text.trim() === '' || text.length > MAX_TEXT_LENGTH) return null
  if (!Number.isFinite(createdAt) || !Number.isFinite(updatedAt ?? createdAt)) return null
  const shortString = (v) => (typeof v === 'string' && v.length <= 100 ? v : null)
  return {
    id,
    createdAt,
    updatedAt: updatedAt ?? createdAt,
    mood: shortString(raw.mood),
    promptId: shortString(raw.promptId),
    text,
    encrypted: false,
  }
}

export async function listEntries() {
  const all = await (await db()).getAllFromIndex(ENTRIES, 'createdAt')
  return all.reverse()
}

export async function addEntry({ text, mood = null, promptId = null }, now = Date.now()) {
  const entry = normalizeEntry({ id: newId(), createdAt: now, updatedAt: now, text, mood, promptId })
  if (!entry) throw new Error('Entry text is empty or too long')
  await (await db()).put(ENTRIES, entry)
  return entry
}

export async function updateEntry(id, text, now = Date.now()) {
  const database = await db()
  const existing = await database.get(ENTRIES, id)
  if (!existing) throw new Error('Entry not found')
  const entry = normalizeEntry({ ...existing, text, updatedAt: now })
  if (!entry) throw new Error('Entry text is empty or too long')
  await database.put(ENTRIES, entry)
  return entry
}

export async function removeEntry(id) {
  await (await db()).delete(ENTRIES, id)
}

/**
 * Merge entries from an export. New ids are added; existing ids are replaced
 * only when the imported copy is newer. Returns counts.
 */
export async function importEntries(rawEntries) {
  const database = await db()
  const tx = database.transaction(ENTRIES, 'readwrite')
  let added = 0
  let updated = 0
  for (const raw of rawEntries) {
    const entry = normalizeEntry(raw)
    if (!entry) continue
    const existing = await tx.store.get(entry.id)
    if (!existing) {
      await tx.store.put(entry)
      added++
    } else if (entry.updatedAt > existing.updatedAt) {
      await tx.store.put(entry)
      updated++
    }
  }
  await tx.done
  return { added, updated }
}

/** Delete the whole journal database. */
export async function deleteJournal() {
  if (dbPromise) {
    ;(await dbPromise).close()
    dbPromise = null
  }
  await deleteDB(DB_NAME)
}

/**
 * Ask the browser not to evict our data under storage pressure.
 * Returns true, false, or null when the API is unavailable.
 */
export async function requestPersistence() {
  const storage = globalThis.navigator?.storage
  if (!storage?.persist) return null
  try {
    if (await storage.persisted()) return true
    return await storage.persist()
  } catch {
    return null
  }
}
