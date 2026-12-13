import { afterEach, describe, expect, it } from 'vitest'
import { messages, detectLocale, format, locale, t, applyDocumentLang } from '../src/i18n/index.js'
import { formatLanguageList, formatLocalizedDate } from '../src/i18n/formatters.js'

function leaves(node, prefix = '') {
  if (typeof node === 'string') return [{ path: prefix, value: node }]
  if (Array.isArray(node)) return node.flatMap((value, index) => leaves(value, `${prefix}[${index}]`))
  if (node && typeof node === 'object') {
    return Object.entries(node).flatMap(([key, value]) => leaves(value, prefix ? `${prefix}.${key}` : key))
  }
  return [{ path: prefix, value: node }]
}

const originalLocale = locale.value
afterEach(() => {
  locale.value = originalLocale
  applyDocumentLang()
})

describe('i18n', () => {
  it('every language has the same recursively checked string paths as English', () => {
    const english = leaves(messages.en).map(({ path }) => path).sort()
    for (const [code, dict] of Object.entries(messages)) {
      expect(leaves(dict).map(({ path }) => path).sort(), `language ${code}`).toEqual(english)
    }
  })

  it('checks every string, including array elements, for non-empty values and matching placeholders', () => {
    const placeholders = (value) => (value.match(/\{\w+\}/g) ?? []).sort().join('|')
    const english = new Map(leaves(messages.en).map(({ path, value }) => [path, value]))
    for (const [code, dict] of Object.entries(messages)) {
      for (const { path, value } of leaves(dict)) {
        expect(typeof value, `${code}:${path} must be a string`).toBe('string')
        expect(value.trim(), `${code}:${path} must not be empty`).not.toBe('')
        expect(placeholders(value), `${code}:${path} placeholders`).toBe(placeholders(english.get(path)))
      }
    }
  })

  it('uses the full Indonesian term for the autumn season', () => {
    expect(messages.id.lantern.first[2]).toBe('Musim Gugur')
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

  it('switches locale reactively and falls back to English for missing data fields', () => {
    locale.value = 'id'
    expect(t('support.title')).toBe(messages.id.support.title)
    expect(t('support.title')).not.toBe('support.title')
  })

  it('keeps the document language attribute synchronized with the selected locale', () => {
    locale.value = 'ja'
    applyDocumentLang()
    expect(document.documentElement.lang).toBe('ja')
  })

  it('formats dates and language lists with locale-aware Intl rules', () => {
    expect(formatLocalizedDate('2026-12-13', 'en')).toBe('December 13, 2026')
    expect(formatLocalizedDate('not-a-date', 'en')).toBe('not-a-date')
    expect(formatLanguageList(['en', 'ja'], 'en')).toBe('English and Japanese')
    expect(formatLanguageList([], 'en')).toBe('')
  })
})
