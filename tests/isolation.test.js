// Engawa, Tsugite, Ishizue, Tsumugi and Shikii share an origin (bowo-prasetyo.github.io),
// and with it IndexedDB, localStorage, sessionStorage and Cache Storage. Deleting
// everything Engawa stores must leave all four neighbors' data intact.
import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDB, deleteDB } from 'idb'
import { addEntry, deleteJournal, listEntries } from '../src/services/storage.js'
import { writeSetting } from '../src/services/settings.js'
import { clearAllEngawaData } from '../src/services/clear.js'

const TSUGITE_FRAGMENT = { schemaVersion: 1, id: 'f1', createdAt: 1, updatedAt: 1, kind: 'scrap', text: 'A Tsugite scrap' }
const TSUMUGI_THREAD = { schemaVersion: 1, id: 't1', createdAt: 1, updatedAt: 1, waymarkId: null, inwardNote: 'I was rushing.', outwardStep: 'I listened.', reflection: '', locale: 'en' }
const SHIKII_NOTE = { schemaVersion: 1, id: 'n1', createdAt: 1, updatedAt: 1, kind: 'observation', thresholdId: null, context: 'Shoes by the step.', takeaway: '', locale: 'en' }
const ISHIZUE_STONE = { schemaVersion: 1, id: 's1', createdAt: 1, updatedAt: 1, text: 'My breath does not have to rush.', pinned: true, locale: 'en' }

async function seedNeighbors() {
  const tsugite = await openDB('tsugite', 1, {
    upgrade(db) {
      for (const store of ['fragments', 'bindings', 'works']) db.createObjectStore(store, { keyPath: 'id' })
    },
  })
  await tsugite.put('fragments', TSUGITE_FRAGMENT)
  tsugite.close()
  const ishizue = await openDB('ishizue', 1, {
    upgrade(db) {
      db.createObjectStore('stones', { keyPath: 'id' }).createIndex('createdAt', 'createdAt')
    },
  })
  await ishizue.put('stones', ISHIZUE_STONE)
  ishizue.close()
  // Tsumugi
  const tsumugi = await openDB('tsumugi', 1, {
    upgrade(database) {
      database.createObjectStore('threads', { keyPath: 'id' }).createIndex('createdAt', 'createdAt')
      database.createObjectStore('compass', { keyPath: 'id' }).createIndex('createdAt', 'createdAt')
    },
  })
  await tsumugi.put('threads', TSUMUGI_THREAD)
  tsumugi.close()
  localStorage.setItem('tsumugi:focusMood', '"neighborly"')
  localStorage.setItem('tsumugi:logLock', '{"salt":"c2FsdA==","hash":"aGFzaA==","iterations":1000}')
  // Shikii
  const shikii = await openDB('shikii', 1, {
    upgrade(database) {
      database.createObjectStore('notes', { keyPath: 'id' }).createIndex('createdAt', 'createdAt')
      database.createObjectStore('postures', { keyPath: 'id' }).createIndex('createdAt', 'createdAt')
    },
  })
  await shikii.put('notes', SHIKII_NOTE)
  shikii.close()
  localStorage.setItem('shikii:situation', '"repair"')
  localStorage.setItem('shikii:notesLock', '{"salt":"c2FsdA==","hash":"aGFzaA==","iterations":1000}')
  localStorage.setItem('tsugite:climate', '"tropical"')
  localStorage.setItem('ishizue:cadence', '"box"')
  localStorage.setItem('unrelated', 'keep me')
  sessionStorage.setItem('tsugite:draft', 'half a thought')
  sessionStorage.setItem('ishizue:visit', '1')
  sessionStorage.setItem('tsumugi:visit', '1')
  sessionStorage.setItem('shikii:visit', '1')
}

beforeEach(async () => {
  await deleteJournal()
  await deleteDB('tsugite')
  await deleteDB('ishizue')
  await deleteDB('tsumugi')
  await deleteDB('shikii')
  // Test setup only: the app itself never clears storage wholesale.
  localStorage.clear()
  sessionStorage.clear()
})
afterEach(deleteJournal)

describe('delete everything Engawa stores', () => {
  it('removes Engawa’s journal and keys, and nothing of Tsugite’s, Ishizue’s, Tsumugi’s or Shikii’s', async () => {
    await seedNeighbors()
    await addEntry({ text: 'An Engawa reflection' })
    writeSetting('theme', 'night')
    sessionStorage.setItem('engawa:lantern', '{"hue":30}')
    sessionStorage.setItem('engawa:mood', 'silence')

    expect(await clearAllEngawaData()).toEqual({ storageBlocked: false })

    // Engawa is gone...
    expect(await listEntries()).toEqual([])
    expect(Object.keys(localStorage).filter((k) => k.startsWith('engawa:'))).toEqual([])
    expect(Object.keys(sessionStorage).filter((k) => k.startsWith('engawa:'))).toEqual([])

    // ...Tsugite is untouched...
    const tsugite = await openDB('tsugite', 1)
    expect(await tsugite.getAll('fragments')).toEqual([TSUGITE_FRAGMENT])
    tsugite.close()
    expect(localStorage.getItem('tsugite:climate')).toBe('"tropical"')
    expect(sessionStorage.getItem('tsugite:draft')).toBe('half a thought')

    // ...and so is Ishizue...
    const ishizue = await openDB('ishizue', 1)
    expect(await ishizue.getAll('stones')).toEqual([ISHIZUE_STONE])
    ishizue.close()
    expect(localStorage.getItem('ishizue:cadence')).toBe('"box"')
    expect(sessionStorage.getItem('ishizue:visit')).toBe('1')

    // ...and Tsumugi...
    const tsumugi = await openDB('tsumugi', 1)
    expect(await tsumugi.getAll('threads')).toEqual([TSUMUGI_THREAD])
    tsumugi.close()
    expect(localStorage.getItem('tsumugi:focusMood')).toBe('"neighborly"')
    expect(localStorage.getItem('tsumugi:logLock')).toContain('"iterations":1000')
    expect(sessionStorage.getItem('tsumugi:visit')).toBe('1')

    // ...and Shikii.
    const shikii = await openDB('shikii', 1)
    expect(await shikii.getAll('notes')).toEqual([SHIKII_NOTE])
    shikii.close()
    expect(localStorage.getItem('shikii:situation')).toBe('"repair"')
    expect(localStorage.getItem('shikii:notesLock')).toContain('"iterations":1000')
    expect(sessionStorage.getItem('shikii:visit')).toBe('1')

    expect(localStorage.getItem('unrelated')).toBe('keep me')
  })

  it('still deletes the journal when the browser blocks storage', async () => {
    await addEntry({ text: 'Still here?' })
    const blocked = () => {
      throw new Error('SecurityError')
    }
    expect(await clearAllEngawaData({ local: blocked, session: blocked })).toEqual({ storageBlocked: true })
    expect(await listEntries()).toEqual([])
  })

  it('never clears storage wholesale, touches caches or deletes a database by hand', async () => {
    const { readFileSync, readdirSync } = await import('node:fs')
    const files = readdirSync('src', { recursive: true }).filter((f) => /\.(js|vue)$/.test(f))
    for (const file of files) {
      // Comments may name these calls to warn against them; code may not.
      const code = readFileSync(`src/${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
      expect(code, file).not.toMatch(/localStorage\.clear\(|sessionStorage\.clear\(|Clear-Site-Data|caches\.delete\(|indexedDB\.deleteDatabase\(/)
    }
  })
})
