// Private journal storage in IndexedDB. Nothing here ever leaves the device.
//
// With a passphrase lock (Phase 3), entries are stored sealed (see crypto.js)
// and the lock record lives in the `meta` store. Functions that read or write
// entry contents take the unlocked journal key; without it they refuse.
import { openDB, deleteDB } from 'idb'
import { createLock, normalizeSealed, openEntry, openLock, rewrapLock, sealEntry } from './crypto.js'

// Tsugite, which shares this origin, reads DB_NAME, the `entries` store and
// each record's id, createdAt, text and encrypted (docs/TSUGITE_CONTRACT.md).
// Changing them needs a matching change in Tsugite; tests/tsugite-contract.test.js checks them.
export const DB_NAME = 'engawa'
const DB_VERSION = 2
const ENTRIES = 'entries'
const META = 'meta'
const LOCK_ID = 'lock'
export const MAX_TEXT_LENGTH = 50_000

let dbPromise = null

function db() {
  dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(database, oldVersion) {
      if (oldVersion < 1) {
        const store = database.createObjectStore(ENTRIES, { keyPath: 'id' })
        store.createIndex('createdAt', 'createdAt')
      }
      if (oldVersion < 2) database.createObjectStore(META, { keyPath: 'id' })
    },
  })
  return dbPromise
}

export class JournalLockedError extends Error {
  constructor() {
    super('The journal is locked')
    this.name = 'JournalLockedError'
  }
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

/** Raw records, newest first: plain entries, or sealed ones when locked. */
async function records() {
  const all = await (await db()).getAllFromIndex(ENTRIES, 'createdAt')
  return all.reverse()
}

/** Seal an entry when a key is given; otherwise keep it plain. */
function prepare(entry, key) {
  return key ? sealEntry(key, entry) : entry
}

/** All entries, newest first, decrypted with the key when the journal is locked. */
export async function listEntries(key = null) {
  const out = []
  for (const record of await records()) {
    if (record.encrypted) {
      if (!key) throw new JournalLockedError()
      const entry = normalizeEntry(await openEntry(key, record))
      if (entry) out.push(entry)
    } else {
      out.push(record)
    }
  }
  return out
}

/** Sealed records exactly as stored, for a locked export. */
export async function listSealed() {
  return (await records()).filter((r) => r.encrypted)
}

export async function countEntries() {
  return (await db()).count(ENTRIES)
}

export async function addEntry({ text, mood = null, promptId = null }, now = Date.now(), key = null) {
  const entry = normalizeEntry({ id: newId(), createdAt: now, updatedAt: now, text, mood, promptId })
  if (!entry) throw new Error('Entry text is empty or too long')
  if (!key && (await getLock())) throw new JournalLockedError()
  await (await db()).put(ENTRIES, await prepare(entry, key))
  return entry
}

export async function updateEntry(id, text, now = Date.now(), key = null) {
  const database = await db()
  const record = await database.get(ENTRIES, id)
  if (!record) throw new Error('Entry not found')
  if (record.encrypted && !key) throw new JournalLockedError()
  const existing = record.encrypted ? await openEntry(key, record) : record
  const entry = normalizeEntry({ ...existing, text, updatedAt: now })
  if (!entry) throw new Error('Entry text is empty or too long')
  await database.put(ENTRIES, await prepare(entry, key))
  return entry
}

export async function removeEntry(id) {
  await (await db()).delete(ENTRIES, id)
}

/**
 * Merge plain entries from an export. New ids are added; existing ids are
 * replaced only when the imported copy is newer. When the journal is locked,
 * pass the key and imported entries are sealed before they are stored.
 * Returns counts.
 */
export async function importEntries(rawEntries, key = null) {
  if (!key && (await getLock())) throw new JournalLockedError()
  const entries = rawEntries.map(normalizeEntry).filter(Boolean)
  // Encrypt before the transaction: it would close while waiting on WebCrypto.
  const prepared = await Promise.all(entries.map((e) => prepare(e, key)))
  const database = await db()
  const tx = database.transaction(ENTRIES, 'readwrite')
  let added = 0
  let updated = 0
  for (const record of prepared) {
    const existing = await tx.store.get(record.id)
    if (!existing) {
      await tx.store.put(record)
      added++
    } else if (record.updatedAt > existing.updatedAt) {
      await tx.store.put(record)
      updated++
    }
  }
  await tx.done
  return { added, updated }
}

// ---------------------------------------------------------------------------
// Passphrase lock

/** The stored lock record, or null when the journal has no passphrase. */
export async function getLock() {
  const record = await (await db()).get(META, LOCK_ID)
  return record?.lock ?? null
}

/** Write the lock record and replace every entry, all in one transaction. */
async function replaceAll(lock, records) {
  const tx = (await db()).transaction([ENTRIES, META], 'readwrite')
  const entries = tx.objectStore(ENTRIES)
  const meta = tx.objectStore(META)
  const writes = records.map((r) => entries.put(r))
  writes.push(lock ? meta.put({ id: LOCK_ID, lock }) : meta.delete(LOCK_ID))
  await Promise.all([...writes, tx.done])
}

/** Set a passphrase: create a key and seal every entry. Returns the unlocked key. */
export async function enableLock(passphrase, options) {
  if (await getLock()) throw new Error('The journal already has a passphrase')
  const plain = await listEntries()
  const { lock, key } = await createLock(passphrase, options)
  const sealed = await Promise.all(plain.map((e) => sealEntry(key, e)))
  await replaceAll(lock, sealed)
  return key
}

/** Open the stored lock. Throws WrongPassphraseError. */
export async function unlockJournal(passphrase) {
  const lock = await getLock()
  if (!lock) throw new Error('The journal has no passphrase')
  return openLock(lock, passphrase)
}

/** Remove the passphrase: check it, then store every entry as plain text again. */
export async function disableLock(passphrase) {
  const key = await unlockJournal(passphrase)
  const plain = await listEntries(key)
  await replaceAll(null, plain)
}

/** Change the passphrase. Entries stay as they are; only the key's wrapping changes. */
export async function changePassphrase(oldPassphrase, newPassphrase) {
  const lock = await getLock()
  if (!lock) throw new Error('The journal has no passphrase')
  const next = await rewrapLock(lock, oldPassphrase, newPassphrase)
  await (await db()).put(META, { id: LOCK_ID, lock: next })
}

/** Decrypt sealed entries from a locked export with that file's passphrase. */
export async function openSealedExport(lock, sealedEntries, passphrase) {
  const key = await openLock(lock, passphrase)
  const out = []
  for (const raw of sealedEntries) {
    const sealed = normalizeSealed(raw)
    if (!sealed) continue
    try {
      out.push(await openEntry(key, sealed))
    } catch {
      // an altered or foreign record: skip it
    }
  }
  return out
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
