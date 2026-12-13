import { describe, expect, it } from 'vitest'
import { crossfadeLoop, synthRain, synthHearth, nextChimeDelay } from '../src/services/audio.js'

describe('procedural audio', () => {
  it('produces bounded, non-silent buffers', () => {
    for (const synth of [synthRain, synthHearth]) {
      const data = synth(48000, 48000)
      const peak = data.reduce((max, v) => Math.max(max, Math.abs(v)), 0)
      expect(peak).toBeGreaterThan(0.1)
      expect(peak).toBeLessThanOrEqual(0.8 + 1e-6)
      expect(data.every(Number.isFinite)).toBe(true)
    }
  })

  it('crossfades the tail into the head so the loop is seamless', () => {
    const data = Float32Array.from({ length: 110 }, (_, i) => i)
    const out = crossfadeLoop(data, 10)
    expect(out).toHaveLength(100)
    // At the loop point, sample 0 continues where sample 99 left off.
    expect(out[0]).toBeCloseTo(data[100])
    expect(out[99]).toBe(99)
  })

  it('spaces chimes between 4 and 14 seconds', () => {
    expect(nextChimeDelay(() => 0)).toBe(4)
    expect(nextChimeDelay(() => 0.999)).toBeLessThan(14)
  })
})
