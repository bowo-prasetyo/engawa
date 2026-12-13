import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { openDB } from 'idb'
import {
  WrongPassphraseError,
  createLock,
  isAcceptablePassphrase,
  isLock,
  normalizePassphrase,
  normalizeSealed,
  openEntry,
  openLock,
  rewrapLock,
  sealEntry,
  KDF_ITERATIONS,
} from '../src/services/crypto.js'
import {
  DB_NAME,
  JournalLockedError,
  addEntry,
  changePassphrase,
  deleteJournal,
  disableLock,
  enableLock,
  getLock,
  importEntries,
  listEntries,
  listSealed,
  openSealedExport,
  unlockJournal,
  updateEntry,
} from '../src/services/storage.js'
import { parseExport, toJson, toLockedJson } from '../src/services/exporter.js'

// Real locks use 600,000 iterations; tests use few so they run quickly.
const FAST = { iterations: 1000 }
const PASS = 'quiet cedar morning'

beforeEach(async () => {
  await deleteJournal()
})

describe('passphrase crypto', () => {
  it('uses a strong default and rejects short passphrases', async () => {
    expect(KDF_ITERATIONS).toBeGreaterThanOrEqual(600_000)
    expect(isAcceptablePassphrase('short')).toBe(false)
    expect(isAcceptablePassphrase('縁側でお茶を飲む')).toBe(true)
    await expect(createLock('short', FAST)).rejects.toThrow()
  })

  it('opens with the right passphrase only', async () => {
    const { lock } = await createLock(PASS, FAST)
    expect(isLock(lock)).toBe(true)
    await expect(openLock(lock, PASS)).resolves.toBeTruthy()
    await expect(openLock(lock, 'quiet cedar mornin')).rejects.toBeInstanceOf(WrongPassphraseError)
  })

  it('treats differently composed but equal text as the same passphrase', async () => {
    const composed = 'が'.repeat(8) // U+304C
    const decomposed = 'が'.repeat(8) // か + combining dakuten
    expect(normalizePassphrase(decomposed)).toBe(composed)
    const { lock } = await createLock(composed, FAST)
    await expect(openLock(lock, decomposed)).resolves.toBeTruthy()
  })

  it('keeps the journal key unexportable', async () => {
    const { key } = await createLock(PASS, FAST)
    expect(key.extractable).toBe(false)
    await expect(globalThis.crypto.subtle.exportKey('raw', key)).rejects.toThrow()
  })

  it('seals entries so the text is unreadable and bound to its id', async () => {
    const { key } = await createLock(PASS, FAST)
    const entry = { id: 'e1', createdAt: 1, updatedAt: 2, text: 'the river was quiet', mood: 'silence', promptId: 'wabi-01' }
    const sealed = await sealEntry(key, entry)
    expect(JSON.stringify(sealed)).not.toContain('river')
    expect(JSON.stringify(sealed)).not.toContain('silence')
    expect(normalizeSealed(sealed)).toEqual(sealed)
    expect(await openEntry(key, sealed)).toEqual(entry)
    // Moving the sealed text to another entry's id fails to authenticate.
    await expect(openEntry(key, { ...sealed, id: 'e2' })).rejects.toThrow()
    // Two seals of the same entry differ (fresh IV each time).
    expect((await sealEntry(key, entry)).data).not.toBe(sealed.data)
  })

  it('re-wraps the same key under a new passphrase', async () => {
    const { lock, key } = await createLock(PASS, FAST)
    const sealed = await sealEntry(key, { id: 'x', createdAt: 1, updatedAt: 1, text: 'kept' })
    const next = await rewrapLock(lock, PASS, 'a new long passphrase')
    await expect(openLock(next, PASS)).rejects.toBeInstanceOf(WrongPassphraseError)
    const reopened = await openLock(next, 'a new long passphrase')
    expect((await openEntry(reopened, sealed)).text).toBe('kept')
    await expect(rewrapLock(lock, 'wrong passphrase!', 'whatever long')).rejects.toBeInstanceOf(WrongPassphraseError)
  })

  it('refuses lock records that would freeze the page or are malformed', async () => {
    const { lock } = await createLock(PASS, FAST)
    expect(isLock({ ...lock, kdf: { ...lock.kdf, iterations: 1e12 } })).toBe(false)
    expect(isLock({ ...lock, kdf: { ...lock.kdf, hash: 'MD5' } })).toBe(false)
    expect(isLock({ ...lock, version: 9 })).toBe(false)
    expect(isLock(null)).toBe(false)
  })
})

describe('locked journal', () => {
  it('seals existing entries, then reads and writes only with the key', async () => {
    await addEntry({ text: 'before the lock', mood: 'grateful' }, 1000)
    const key = await enableLock(PASS, FAST)

    const stored = await listSealed()
    expect(stored).toHaveLength(1)
    expect(JSON.stringify(stored)).not.toContain('before the lock')
    expect(JSON.stringify(stored)).not.toContain('grateful')

    await expect(listEntries()).rejects.toBeInstanceOf(JournalLockedError)
    await expect(addEntry({ text: 'no key' })).rejects.toBeInstanceOf(JournalLockedError)

    const added = await addEntry({ text: 'after the lock' }, 2000, key)
    await updateEntry(added.id, 'after the lock, revised', 3000, key)
    expect((await listEntries(key)).map((e) => e.text)).toEqual(['after the lock, revised', 'before the lock'])
    expect(JSON.stringify(await listSealed())).not.toContain('revised')
  })

  it('unlocks, changes and removes the passphrase', async () => {
    await addEntry({ text: 'one' }, 1000)
    await enableLock(PASS, FAST)
    await expect(unlockJournal('not the passphrase')).rejects.toBeInstanceOf(WrongPassphraseError)

    await changePassphrase(PASS, 'evening rain on the eaves')
    await expect(unlockJournal(PASS)).rejects.toBeInstanceOf(WrongPassphraseError)
    const key = await unlockJournal('evening rain on the eaves')
    expect((await listEntries(key))[0].text).toBe('one')

    await expect(disableLock(PASS)).rejects.toBeInstanceOf(WrongPassphraseError)
    await disableLock('evening rain on the eaves')
    expect(await getLock()).toBeNull()
    expect(await listSealed()).toEqual([])
    expect((await listEntries()).map((e) => e.text)).toEqual(['one'])
  })

  it('seals imported entries when locked', async () => {
    const key = await enableLock(PASS, FAST)
    await expect(importEntries([{ id: 'p', createdAt: 1, updatedAt: 1, text: 'imported' }])).rejects.toBeInstanceOf(JournalLockedError)
    const result = await importEntries([{ id: 'p', createdAt: 1, updatedAt: 1, text: 'imported' }], key)
    expect(result).toEqual({ added: 1, updated: 0 })
    expect(JSON.stringify(await listSealed())).not.toContain('imported')
    expect((await listEntries(key))[0].text).toBe('imported')
  })

  it('exports a locked copy that opens only with its passphrase', async () => {
    await addEntry({ text: 'travel with me', mood: 'silence' }, 1000)
    await enableLock(PASS, FAST)
    const file = toLockedJson(await getLock(), await listSealed())
    expect(file).not.toContain('travel with me')

    const parsed = parseExport(file)
    expect(parsed.lock).toBeTruthy()
    await expect(openSealedExport(parsed.lock, parsed.entries, 'wrong one here')).rejects.toBeInstanceOf(WrongPassphraseError)
    const opened = await openSealedExport(parsed.lock, parsed.entries, PASS)
    expect(opened.map((e) => e.text)).toEqual(['travel with me'])

    // Bring it into a fresh device without a passphrase.
    await deleteJournal()
    await importEntries(opened)
    expect((await listEntries())[0]).toMatchObject({ text: 'travel with me', mood: 'silence' })
  })

  it('rejects a locked export with a tampered lock', () => {
    const bad = JSON.stringify({ format: 'engawa-journal', version: 2, lock: { version: 1 }, entries: [] })
    expect(() => parseExport(bad)).toThrow()
    expect(parseExport(toJson([])).lock).toBeNull()
  })

  it('upgrades a journal created before the lock existed', async () => {
    await deleteJournal()
    const old = await openDB(DB_NAME, 1, {
      upgrade(database) {
        database.createObjectStore('entries', { keyPath: 'id' }).createIndex('createdAt', 'createdAt')
      },
    })
    await old.put('entries', { id: 'old', createdAt: 5, updatedAt: 5, text: 'from version 1', mood: null, promptId: null, encrypted: false })
    old.close()
    expect((await listEntries())[0].text).toBe('from version 1')
    expect(await getLock()).toBeNull()
  })
})
