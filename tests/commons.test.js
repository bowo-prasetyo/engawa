import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { KINDS, countriesIn, freshness, monthsSince, placesFor } from '../src/services/commons.js'
import en from '../src/i18n/en.js'
import ja from '../src/i18n/ja.js'
import id from '../src/i18n/id.js'
import { validateCommons } from '../scripts/validate-data.js'

// Fictional places for tests only; real entries come from people who know them.
const place = (over = {}) => ({
  id: 'jp-test-garden',
  name: { en: 'Test Community Garden', ja: 'テスト菜園' },
  kind: 'garden',
  city: { en: 'Tokyo', ja: '東京' },
  country: 'JP',
  url: 'https://example.org/garden',
  description: { en: 'Volunteer mornings; newcomers welcome.' },
  non_commercial: true,
  serves_children: false,
  last_verified: '2026-12-01',
  ...over,
})
const today = new Date(2026, 11, 13)

describe('commons freshness', () => {
  it('counts whole months', () => {
    expect(monthsSince('2026-12-01', today)).toBe(0)
    expect(monthsSince('2025-12-13', today)).toBe(12)
    expect(monthsSince('2025-12-14', today)).toBe(11)
  })

  it('marks entries stale after 12 months and hides them after 18', () => {
    expect(freshness(place(), today)).toBe('fresh')
    expect(freshness(place({ last_verified: '2025-12-14' }), today)).toBe('fresh')
    expect(freshness(place({ last_verified: '2025-12-13' }), today)).toBe('stale')
    expect(freshness(place({ last_verified: '2025-06-14' }), today)).toBe('stale')
    expect(freshness(place({ last_verified: '2025-06-13' }), today)).toBe('expired')
  })

  it('filters by country and kind, hides expired and commercial entries, freshest first', () => {
    const list = [
      place({ id: 'a', last_verified: '2026-01-01' }),
      place({ id: 'b', kind: 'library', last_verified: '2026-11-01' }),
      place({ id: 'c', country: 'ID', city: { en: 'Bandung' } }),
      place({ id: 'old', last_verified: '2024-01-01' }),
      place({ id: 'shop', non_commercial: false }),
    ]
    expect(placesFor(list, { today }).map((p) => p.id)).toEqual(['c', 'b', 'a'])
    expect(placesFor(list, { country: 'JP', today }).map((p) => p.id)).toEqual(['b', 'a'])
    expect(placesFor(list, { country: 'JP', kind: 'garden', today }).map((p) => p.id)).toEqual(['a'])
    expect(countriesIn(list, today)).toEqual(['ID', 'JP'])
  })
})

describe('commons.json validation', () => {
  it('accepts the shipped data and a good entry', () => {
    expect(validateCommons(JSON.parse(readFileSync('public/data/commons.json', 'utf8')), today).errors).toEqual([])
    expect(validateCommons([place()], today)).toEqual({ errors: [], warnings: [] })
  })

  it('refuses personal contact details and unknown fields', () => {
    const errors = validateCommons(
      [
        place({ id: 'a', address: '1-2-3 Somewhere' }),
        place({ id: 'b', description: { en: 'Ask Hana at hana@example.org' } }),
        place({ id: 'c', description: { en: 'Call 090-1234-5678 to join' } }),
      ],
      today,
    ).errors.join('\n')
    expect(errors).toMatch(/\(a\): "address" is not allowed/)
    expect(errors).toMatch(/\(b\): remove e-mail addresses/)
    expect(errors).toMatch(/\(c\): remove e-mail addresses and phone numbers/)
  })

  it('enforces the child-safety and non-commercial rules', () => {
    const errors = validateCommons(
      [
        place({ id: 'kids', kind: 'diner', serves_children: true, schedule: { en: 'Saturdays 12:00' } }),
        place({ id: 'cafe', non_commercial: false }),
        place({ id: 'unsure', serves_children: undefined }),
      ],
      today,
    ).errors.join('\n')
    expect(errors).toMatch(/\(kids\): places that mainly serve children must not show a schedule/)
    expect(errors).toMatch(/\(cafe\): only non-commercial places/)
    expect(errors).toMatch(/\(unsure\): serves_children must be true or false/)
  })

  it('checks required fields, kinds, links and dates', () => {
    const errors = validateCommons(
      [
        place({ id: 'a', kind: 'bar' }),
        place({ id: 'b', url: 'http://example.org' }),
        place({ id: 'c', last_verified: '2027-01-01' }),
        place({ id: 'd', name: { ja: '名前だけ' } }),
        place({ id: 'a' }),
      ],
      today,
    ).errors.join('\n')
    expect(errors).toMatch(/\(a\): kind must be one of/)
    expect(errors).toMatch(/\(b\): url must be the organizer's public https page/)
    expect(errors).toMatch(/\(c\): last_verified is in the future/)
    expect(errors).toMatch(/\(d\): name.en is required/)
    expect(errors).toMatch(/duplicate id "a"/)
  })

  it('warns about entries that need re-checking', () => {
    const { errors, warnings } = validateCommons([place({ id: 's', last_verified: '2025-11-01' }), place({ id: 'x', last_verified: '2025-01-01' })], today)
    expect(errors).toEqual([])
    expect(warnings.join('\n')).toMatch(/\(s\).*may be out of date/)
    expect(warnings.join('\n')).toMatch(/\(x\).*hidden in the app/)
  })

  it('names every kind of place in every language, faith communities included', () => {
    expect(KINDS).toContain('faith')
    for (const [locale, dict] of Object.entries({ en, ja, id })) {
      for (const kind of KINDS) expect(dict.commons.kinds[kind], `${locale}: ${kind}`).toBeTruthy()
    }
  })
})
