import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { messages } from '../src/i18n/index.js'

const glyphs = JSON.parse(readFileSync('src/assets/fonts/glyphs.json', 'utf8'))
const available = new Set([...glyphs.covered, ...glyphs.missingFromFont])

function strings(node) {
  if (typeof node === 'string') return [node]
  return Object.values(node).flatMap(strings)
}

describe('self-hosted font subset', () => {
  it('covers every character in the UI strings, wisdom cards, helpline names, lit hours and places', () => {
    const prompts = JSON.parse(readFileSync('public/data/prompts.json', 'utf8'))
    const support = JSON.parse(readFileSync('public/data/support.json', 'utf8'))
    const hours = JSON.parse(readFileSync('public/data/hours.json', 'utf8'))
    const commons = JSON.parse(readFileSync('public/data/commons.json', 'utf8'))
    const text = [
      ...strings(messages),
      ...prompts.flatMap((p) => Object.values(p.text)),
      ...support.flatMap((s) => Object.values(s.name)),
      ...hours.flatMap((h) => [
        ...Object.values(h.label),
        ...Object.values(h.place),
        ...(h.references ?? []).flatMap((r) => Object.values(r.name)),
      ]),
      ...commons.flatMap((c) => Object.values(c.name)),
    ].join('')
    const missing = [...new Set(text)].filter((c) => !/\s/.test(c) && !available.has(c))
    expect(missing.join(''), 'Run `npm run fonts` to rebuild the font subset').toBe('')
  })

  it('ships the font license', () => {
    expect(readdirSync('src/assets/fonts')).toContain('OFL.txt')
  })
})
