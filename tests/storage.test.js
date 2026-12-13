import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  addEntry,
  updateEntry,
  removeEntry,
  listEntries,
  importEntries,
  deleteJournal,
  normalizeEntry,
  MAX_TEXT_LENGTH,
} from '../src/services/storage.js'

beforeEach(async () => {
  await deleteJournal()
})

describe('journal storage', () => {
  it('adds, lists newest first, updates and removes entries', async () => {
    const first = await addEntry({ text: 'first', mood: 'grateful' }, 1000)
    const second = await addEntry({ text: 'second', promptId: 'wabi-01' }, 2000)
    expect((await listEntries()).map((e) => e.text)).toEqual(['second', 'first'])

    const edited = await updateEntry(first.id, 'first, revised', 3000)
    expect(edited).toMatchObject({ text: 'first, revised', createdAt: 1000, updatedAt: 3000, mood: 'grateful' })

    await removeEntry(second.id)
    expect((await listEntries()).map((e) => e.id)).toEqual([first.id])
  })

  it('refuses empty or oversized text', async () => {
    await expect(addEntry({ text: '   ' })).rejects.toThrow()
    await expect(addEntry({ text: 'x'.repeat(MAX_TEXT_LENGTH + 1) })).rejects.toThrow()
  })

  it('imports new entries, keeps newer local copies and skips junk', async () => {
    const local = await addEntry({ text: 'local' }, 1000)
    await updateEntry(local.id, 'local, newer', 5000)

    const result = await importEntries([
      { id: local.id, createdAt: 1000, updatedAt: 2000, text: 'older copy' },
      { id: 'imported-1', createdAt: 3000, updatedAt: 3000, text: 'from export' },
      { id: 'bad', createdAt: 'yesterday', text: 'no' },
      { text: 'no id' },
      null,
    ])
    expect(result).toEqual({ added: 1, updated: 0 })
    const texts = (await listEntries()).map((e) => e.text)
    expect(texts).toEqual(['from export', 'local, newer'])

    const again = await importEntries([{ id: local.id, createdAt: 1000, updatedAt: 9000, text: 'newest' }])
    expect(again).toEqual({ added: 0, updated: 1 })
  })

  it('normalizes unexpected fields away', () => {
    const entry = normalizeEntry({ id: 'a', createdAt: 1, text: 'hi', mood: 42, extra: '<script>' })
    expect(entry).toEqual({ id: 'a', createdAt: 1, updatedAt: 1, mood: null, promptId: null, text: 'hi', encrypted: false })
  })

  it('deletes everything', async () => {
    await addEntry({ text: 'gone soon' })
    await deleteJournal()
    expect(await listEntries()).toEqual([])
  })
})
