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
  contact: { phone: '0000-000', dial: '0000000', web: 'https://example.org/' },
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
    expect(validateSupport([{ ...verified, contact: { phone: '119 ext. 8', dial: null } }], today).errors.join()).toMatch(/needs contact\.dial/)
    expect(validateSupport([{ ...verified, contact: { phone: '119 ext. 8', dial: '119 ext 8' } }], today).errors.join()).toMatch(/digits only/)
    expect(validateSupport([{ ...verified, last_verified: '2026/12/13' }], today).errors.join()).toMatch(/YYYY-MM-DD/)
    expect(validateSupport([{ ...verified, hours: '24 hours' }], today).errors.join()).toMatch(/hours must be an object/)
    const several = { phones: [{ label: { en: 'Free call' }, phone: '0120-000-000', dial: '0120000000', hours: { en: 'Daily' } }] }
    expect(validateSupport([{ ...verified, contact: several }], today).errors).toEqual([])
    const broken = { phones: [{ label: {}, phone: '0120-000-000', dial: '0120-000-000' }] }
    expect(validateSupport([{ ...verified, contact: broken }], today).errors.join()).toMatch(/phones\[0\]\.dial.*phones\[0\]\.label/)
  })

  it('never shows unverified support entries', () => {
    const list = [verified, { ...verified, id: 'b', verified: false }, { ...verified, id: 'c', country: 'INTL' }]
    expect(verifiedFor(list, 'JP').map((r) => r.id)).toEqual(['jp-example', 'c'])
    expect(verifiedFor(list, 'ID').map((r) => r.id)).toEqual(['c'])
    const shipped = read('support.json')
    expect(verifiedFor(shipped, 'JP').map((r) => r.id)).toEqual(['intl-findahelpline', 'jp-inochi-no-denwa', 'jp-yorisoi-hotline'])
    expect(verifiedFor(shipped, 'ID').map((r) => r.id)).toEqual(['intl-findahelpline', 'id-kemenkes-mental-health'])
  })
})
