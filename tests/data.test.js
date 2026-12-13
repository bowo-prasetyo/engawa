import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { validatePrompts, validateSupport } from '../scripts/validate-data.js'
import { verifiedFor } from '../src/services/support.js'

const read = (name) => JSON.parse(readFileSync(`public/data/${name}`, 'utf8'))

const verified = {
  id: 'jp-example',
  country: 'JP',
  languages: ['ja'],
  name: { en: 'Example' },
  contact: { phone: '0000', web: 'https://example.org/' },
  source: 'https://example.org/official',
  last_verified: '2026-12-01',
  verified: true,
}

describe('data validation', () => {
  it('accepts the shipped data files', () => {
    expect(validatePrompts(read('prompts.json'))).toEqual([])
    expect(validateSupport(read('support.json')).errors).toEqual([])
  })

  it('requires every prompt language and unique ids', () => {
    const errors = validatePrompts([
      { id: 'a', theme: 't', text: { en: 'x', ja: 'y' } },
      { id: 'a', theme: 't', text: { en: 'x', ja: 'y', id: 'z' } },
    ])
    expect(errors.join('\n')).toMatch(/text\.id is required/)
    expect(errors.join('\n')).toMatch(/duplicate id/)
  })

  it('holds verified support entries to a high bar', () => {
    const today = new Date('2026-12-13')
    expect(validateSupport([verified], today).errors).toEqual([])
    expect(validateSupport([{ ...verified, source: null }], today).errors.join()).toMatch(/source/)
    expect(validateSupport([{ ...verified, last_verified: '2025-01-01' }], today).errors.join()).toMatch(/re-check/)
    expect(validateSupport([{ ...verified, contact: { phone: null, web: null } }], today).errors.join()).toMatch(/phone number or website/)
  })

  it('never shows unverified support entries', () => {
    const list = [verified, { ...verified, id: 'b', verified: false }, { ...verified, id: 'c', country: 'INTL' }]
    expect(verifiedFor(list, 'JP').map((r) => r.id)).toEqual(['jp-example', 'c'])
    expect(verifiedFor(list, 'ID').map((r) => r.id)).toEqual(['c'])
    expect(verifiedFor(read('support.json'), 'ALL')).toEqual([])
  })
})
