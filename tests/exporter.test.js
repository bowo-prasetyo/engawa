import { describe, expect, it } from 'vitest'
import { toJson, toMarkdown, parseExport, exportFileName } from '../src/services/exporter.js'

const entries = [
  { id: 'a', createdAt: Date.UTC(2026, 11, 1, 9), updatedAt: Date.UTC(2026, 11, 1, 9), text: 'Rain all day.\n', mood: 'silence', promptId: 'wabi-01' },
]

describe('export and import', () => {
  it('round-trips through JSON', () => {
    expect(parseExport(toJson(entries))).toEqual({ entries, lock: null })
  })

  it('rejects files that are not Engawa exports', () => {
    expect(() => parseExport('{"entries": []}')).toThrow()
    expect(() => parseExport('not json')).toThrow()
    expect(() => parseExport(JSON.stringify({ format: 'engawa-journal', version: 99, entries: [] }))).toThrow()
  })

  it('writes readable Markdown with mood and card', () => {
    const md = toMarkdown(entries, { title: 'Journal', promptText: () => 'A card', moodText: () => 'Silence' })
    expect(md).toContain('# Journal')
    expect(md).toContain('*Silence*')
    expect(md).toContain('> A card')
    expect(md).toContain('Rain all day.')
  })

  it('names files by local date', () => {
    expect(exportFileName('md', new Date(2026, 11, 3))).toBe('engawa-journal-2026-12-03.md')
  })
})
