// Tsugite's Engawa bridge reads Engawa's journal (docs/TSUGITE_CONTRACT.md).
// If a test here fails, a change touches something Tsugite relies on:
// update Tsugite's bridge and both contract pages together (§4).
import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { openDB, deleteDB } from 'idb'
import { DB_NAME, addEntry, deleteJournal, enableLock } from '../src/services/storage.js'
import { clearSettings, writeSetting } from '../src/services/settings.js'
import { clearAllEngawaData } from '../src/services/clear.js'
import { EXPORT_FORMAT, EXPORT_VERSION, LOCKED_EXPORT_VERSION, toJson, toLockedJson } from '../src/services/exporter.js'

const FAST = { iterations: 1000 } // as in lock.test.js

async function rawEntries() {
  const db = await openDB(DB_NAME) // no version, as Tsugite opens it
  const store = db.transaction('entries').store
  const result = { keyPath: store.keyPath, records: await store.getAll() }
  db.close()
  return result
}

beforeEach(async () => {
  await deleteJournal()
  await deleteDB('tsugite')
  localStorage.clear() // test setup only: the app itself never does this
})

describe('what Tsugite reads from the database (§2.1)', () => {
  it('is the "engawa" database with an "entries" store keyed by id', async () => {
    expect(DB_NAME).toBe('engawa')
    await addEntry({ text: 'Persimmons on the wall' }, 1000)
    expect((await rawEntries()).keyPath).toBe('id')
  })

  it('stores a plain reflection with id, createdAt, text and encrypted: false', async () => {
    const entry = await addEntry({ text: 'Persimmons on the wall', mood: 'grateful' }, 1000)
    const [record] = (await rawEntries()).records
    expect(record).toMatchObject({ id: entry.id, createdAt: 1000, text: 'Persimmons on the wall', encrypted: false })
    expect(typeof record.id).toBe('string')
    expect(record.id.length).toBeLessThanOrEqual(100)
  })

  it('marks a sealed reflection with encrypted: true and keeps its text out of reach', async () => {
    await addEntry({ text: 'A private thought' }, 1000)
    await enableLock('a long enough passphrase', FAST)
    const [record] = (await rawEntries()).records
    expect(record.encrypted).toBe(true)
    expect(record.text).toBeUndefined()
    expect(JSON.stringify(record)).not.toContain('A private thought')
  })
})

describe('what Tsugite reads from export files (§2.2)', () => {
  it('a plain copy is format engawa-journal, version 1, with plain reflections', async () => {
    expect([EXPORT_FORMAT, EXPORT_VERSION, LOCKED_EXPORT_VERSION]).toEqual(['engawa-journal', 1, 2])
    const entry = await addEntry({ text: 'Steam from the noodle stall' }, 2000)
    const data = JSON.parse(toJson([entry]))
    expect(data).toMatchObject({ format: 'engawa-journal', version: 1 })
    expect(data.entries[0]).toMatchObject({ id: entry.id, createdAt: 2000, text: 'Steam from the noodle stall' })
  })

  it('a locked copy is version 2', () => {
    expect(JSON.parse(toLockedJson({}, [])).version).toBe(2)
  })
})

describe('Engawa leaves Tsugite’s data alone (§3)', () => {
  it('deleting everything removes Engawa’s data and keeps Tsugite’s', async () => {
    const tsugite = await openDB('tsugite', 1, { upgrade: (db) => db.createObjectStore('fragments', { keyPath: 'id' }) })
    await tsugite.put('fragments', { id: 'f1', text: 'A Tsugite scrap' })
    tsugite.close()
    localStorage.setItem('tsugite:climate', '"tropical"')
    await addEntry({ text: 'An Engawa reflection' })
    writeSetting('theme', 'night')

    // "Delete everything Engawa stores on this device" (JournalView).
    await clearAllEngawaData()

    expect(localStorage.getItem('engawa:theme')).toBeNull()
    expect(localStorage.getItem('tsugite:climate')).toBe('"tropical"')
    const after = await openDB('tsugite', 1)
    expect(await after.getAll('fragments')).toEqual([{ id: 'f1', text: 'A Tsugite scrap' }])
    after.close()
  })

  it('never clears storage wholesale', async () => {
    const { readFileSync, readdirSync } = await import('node:fs')
    const files = readdirSync('src', { recursive: true }).filter((f) => /\.(js|vue)$/.test(f))
    for (const file of files) {
      const code = readFileSync(`src/${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
      expect(code, file).not.toMatch(/localStorage\.clear\(|sessionStorage\.clear\(|Clear-Site-Data|caches\.delete\(|indexedDB\.deleteDatabase\(/)
    }
  })
})
