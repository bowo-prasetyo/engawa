import { describe, expect, it } from 'vitest'
import { createLantern, isLantern, lanternAlias, ALIAS_SIZE } from '../src/services/lantern.js'
import { messages } from '../src/i18n/index.js'

describe('lantern', () => {
  it('creates valid warm lanterns', () => {
    for (let i = 0; i < 200; i++) {
      const lantern = createLantern()
      expect(isLantern(lantern)).toBe(true)
      expect(lantern.hue).toBeGreaterThanOrEqual(15)
      expect(lantern.hue).toBeLessThanOrEqual(50)
    }
  })

  it('rejects malformed lanterns', () => {
    expect(isLantern(null)).toBe(false)
    expect(isLantern({ hue: 20, first: ALIAS_SIZE, second: 0 })).toBe(false)
    expect(isLantern({ hue: '20', first: 0, second: 0 })).toBe(false)
  })

  it('formats aliases in each language’s word order', () => {
    const lantern = { hue: 30, first: 0, second: 0 }
    expect(lanternAlias(lantern, messages.en.lantern)).toBe('Evening Rain')
    expect(lanternAlias(lantern, messages.ja.lantern)).toBe('夕べの雨')
    expect(lanternAlias(lantern, messages.id.lantern)).toBe('Hujan Senja')
  })

  it('has a full word list in every language', () => {
    for (const dict of Object.values(messages)) {
      expect(dict.lantern.first).toHaveLength(ALIAS_SIZE)
      expect(dict.lantern.second).toHaveLength(ALIAS_SIZE)
    }
  })
})
