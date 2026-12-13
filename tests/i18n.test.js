import { describe, expect, it } from 'vitest'
import { messages, detectLocale, format } from '../src/i18n/index.js'

function shape(node, prefix = '') {
  if (typeof node === 'string') return [`${prefix}:string`]
  if (Array.isArray(node)) return [`${prefix}:array${node.length}`]
  return Object.keys(node).flatMap((key) => shape(node[key], prefix ? `${prefix}.${key}` : key)).sort()
}

describe('i18n', () => {
  it('every language has exactly the same keys as English', () => {
    const english = shape(messages.en)
    for (const [code, dict] of Object.entries(messages)) {
      expect(shape(dict), `language ${code}`).toEqual(english)
    }
  })

  it('keeps the same placeholders in every translation', () => {
    const placeholders = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join()
    const walk = (en, other, path) => {
      if (typeof en === 'string') expect(placeholders(other), path).toBe(placeholders(en))
      else if (!Array.isArray(en)) for (const key of Object.keys(en)) walk(en[key], other[key], `${path}.${key}`)
    }
    for (const [code, dict] of Object.entries(messages)) walk(messages.en, dict, code)
  })

  it('detects a supported locale from browser preferences', () => {
    expect(detectLocale(['ja-JP', 'en-US'])).toBe('ja')
    expect(detectLocale(['fr-FR', 'id-ID'])).toBe('id')
    expect(detectLocale(['fr-FR'])).toBe('en')
    expect(detectLocale([])).toBe('en')
  })

  it('formats placeholders and leaves unknown ones alone', () => {
    expect(format('{n} reflections', { n: 3 })).toBe('3 reflections')
    expect(format('Hello {name}', {})).toBe('Hello {name}')
  })
})
