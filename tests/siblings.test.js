// Links to Engawa's siblings on the About page: plain links, in the
// visitor's language where the sibling has a page for it.
import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import AboutView from '../src/views/AboutView.vue'
import { instrumentsUrl, siblingUrl } from '../src/services/siblings.js'
import { locale } from '../src/i18n/index.js'

afterEach(() => {
  locale.value = 'en'
})

describe('sibling links', () => {
  it('point to each app on the shared site, in a language page where there is one', () => {
    expect(siblingUrl('tsugite')).toBe('https://bowo-prasetyo.github.io/tsugite/')
    expect(siblingUrl('tsugite', 'ja')).toBe('https://bowo-prasetyo.github.io/tsugite/ja/')
    expect(siblingUrl('tsugite', 'id')).toBe('https://bowo-prasetyo.github.io/tsugite/id/')
    expect(siblingUrl('tsugite', 'fr')).toBe('https://bowo-prasetyo.github.io/tsugite/')
    expect(siblingUrl('ishizue', 'ja')).toBe('https://bowo-prasetyo.github.io/ishizue/ja/')
    expect(siblingUrl('tsumugi', 'ja')).toBe('https://bowo-prasetyo.github.io/tsumugi/ja/')
    expect(siblingUrl('tsumugi', 'en')).toBe('https://bowo-prasetyo.github.io/tsumugi/')
    expect(siblingUrl('shikii', 'id')).toBe('https://bowo-prasetyo.github.io/shikii/id/')
    expect(siblingUrl('shikii', 'en')).toBe('https://bowo-prasetyo.github.io/shikii/')
  })

  it.each([
    ['en', ''],
    ['ja', 'ja/'],
    ['id', 'id/'],
  ])('About names all four siblings with a link each (%s)', (lang, page) => {
    locale.value = lang
    const w = mount(AboutView)
    const links = w.findAll('.siblings a')
    expect(links.map((a) => a.attributes('href'))).toEqual([
      `https://bowo-prasetyo.github.io/tsugite/${page}`,
      `https://bowo-prasetyo.github.io/ishizue/${page}`,
      `https://bowo-prasetyo.github.io/tsumugi/${page}`,
      `https://bowo-prasetyo.github.io/shikii/${page}`,
    ])
    for (const a of links) expect(a.attributes('target')).toBeUndefined()
    expect(w.text()).toContain(lang === 'ja' ? '継手' : 'Tsugite')
    expect(w.text()).toContain('紡ぎ')
    expect(w.text()).toContain('敷居')
  })

  it('link to Instruments in the visitor language, with no parameters', () => {
    expect(instrumentsUrl()).toBe('https://bowo-prasetyo.github.io/projects/')
    expect(instrumentsUrl('en')).toBe('https://bowo-prasetyo.github.io/projects/')
    expect(instrumentsUrl('id')).toBe('https://bowo-prasetyo.github.io/projects/id/')
    expect(instrumentsUrl('ja')).toBe('https://bowo-prasetyo.github.io/projects/ja/')
    expect(instrumentsUrl('fr')).toBe('https://bowo-prasetyo.github.io/projects/')
  })
})
