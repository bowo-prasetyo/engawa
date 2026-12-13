import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dailyPrompt, drawAnother, hashString, localDateKey, promptText } from '../src/services/prompts.js'

const prompts = JSON.parse(readFileSync('public/data/prompts.json', 'utf8'))

describe('prompts', () => {
  it('gives the same card all day and usually a different one tomorrow', () => {
    const morning = new Date(2026, 11, 13, 7)
    const night = new Date(2026, 11, 13, 23)
    expect(dailyPrompt(prompts, morning)).toBe(dailyPrompt(prompts, night))
    const week = new Set(Array.from({ length: 7 }, (_, d) => dailyPrompt(prompts, new Date(2026, 11, 13 + d)).id))
    expect(week.size).toBeGreaterThan(1)
  })

  it('draws a card different from the current one', () => {
    for (let i = 0; i < 50; i++) expect(drawAnother(prompts, 'wabi-01').id).not.toBe('wabi-01')
    expect(drawAnother([prompts[0]], prompts[0].id)).toBe(prompts[0])
    expect(dailyPrompt([])).toBeNull()
  })

  it('falls back to English text', () => {
    expect(promptText({ text: { en: 'Hello' } }, 'ja')).toBe('Hello')
    expect(promptText(prompts[0], 'ja')).toBe(prompts[0].text.ja)
  })

  it('hashes and formats dates stably', () => {
    expect(hashString('2026-12-13')).toBe(hashString('2026-12-13'))
    expect(localDateKey(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})
