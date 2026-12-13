// Procedural soundscape with the Web Audio API (design §3.6).
// Everything is synthesized in the browser: no audio files are downloaded.
// An AudioContext may only start after a user gesture, so start() must be
// called from a click or key handler.

export const LAYERS = ['rain', 'chimes', 'hearth']

// Pentatonic notes (D major pentatonic, octave 6) for the wind chimes.
export const CHIME_NOTES = [1174.66, 1318.51, 1479.98, 1760.0, 1975.53, 2349.32]

const LAYER_GAIN = { rain: 0.55, chimes: 0.16, hearth: 0.5 }
const FADE_SECONDS = 4

/** Mix the tail of a buffer into its head so it loops without a click. */
export function crossfadeLoop(data, fadeSamples) {
  const length = data.length - fadeSamples
  const out = new Float32Array(length)
  out.set(data.subarray(0, length))
  for (let i = 0; i < fadeSamples; i++) {
    const w = i / fadeSamples
    out[i] = data[i] * w + data[length + i] * (1 - w)
  }
  return out
}

function normalize(data, peak = 0.8) {
  let max = 0
  for (let i = 0; i < data.length; i++) max = Math.max(max, Math.abs(data[i]))
  if (max > 0) for (let i = 0; i < data.length; i++) data[i] *= peak / max
  return data
}

/** Soft rain: pink-ish noise with sparse droplet ticks. */
export function synthRain(length, sampleRate, random = Math.random) {
  const data = new Float32Array(length)
  // Paul Kellet's economy pink-noise filter.
  let b0 = 0, b1 = 0, b2 = 0
  for (let i = 0; i < length; i++) {
    const white = random() * 2 - 1
    b0 = 0.99765 * b0 + white * 0.099046
    b1 = 0.963 * b1 + white * 0.2965164
    b2 = 0.57 * b2 + white * 1.0526913
    data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.05
  }
  // Droplets on the eaves: short, decaying noise bursts, about 7 per second.
  const drops = Math.floor((length / sampleRate) * 7)
  for (let d = 0; d < drops; d++) {
    const start = Math.floor(random() * length)
    const decay = sampleRate * (0.002 + random() * 0.006)
    const amp = 0.05 + random() * 0.25
    const span = Math.min(length - start, Math.floor(decay * 6))
    for (let i = 0; i < span; i++) data[start + i] += (random() * 2 - 1) * amp * Math.exp(-i / decay)
  }
  return normalize(data)
}

/** A low hearth: brown-noise rumble with occasional crackles. */
export function synthHearth(length, sampleRate, random = Math.random) {
  const data = new Float32Array(length)
  let last = 0
  for (let i = 0; i < length; i++) {
    last = (last + 0.02 * (random() * 2 - 1)) / 1.02
    data[i] = last * 3.5
  }
  const crackles = Math.floor((length / sampleRate) * 3)
  for (let c = 0; c < crackles; c++) {
    const start = Math.floor(random() * length)
    const decay = sampleRate * (0.0008 + random() * 0.003)
    const amp = 0.2 + random() * 0.6
    const span = Math.min(length - start, Math.floor(decay * 6))
    for (let i = 0; i < span; i++) data[start + i] += (random() * 2 - 1) * amp * Math.exp(-i / decay)
  }
  return normalize(data, 0.7)
}

// A singing bowl for the Shared Hours bells: G3 with inharmonic partials,
// each slightly detuned so the tone beats slowly as it fades.
export const BOWL_PARTIALS = [
  { ratio: 1, amp: 1, decay: 9, detune: 0.6 },
  { ratio: 2.71, amp: 0.45, decay: 6, detune: 1.1 },
  { ratio: 5.1, amp: 0.18, decay: 3.5, detune: 1.7 },
  { ratio: 8.2, amp: 0.06, decay: 1.8, detune: 2.3 },
]
export const BOWL_FREQUENCY = 196

/** Seconds until the next chime, between 4 and 14. */
export function nextChimeDelay(random = Math.random) {
  return 4 + random() * 10
}

export class Soundscape {
  constructor() {
    this.ctx = null
    this.master = null
    this.layers = {}
    this.levels = { rain: 0, chimes: 0, hearth: 0 }
    this.masterLevel = 0.7
    this.chimeTimer = null
  }

  get supported() {
    return typeof globalThis.AudioContext === 'function' || typeof globalThis.webkitAudioContext === 'function'
  }

  get running() {
    return this.ctx?.state === 'running'
  }

  /** Create or resume the audio graph. Call from a user gesture. */
  async start() {
    if (!this.supported) return false
    if (!this.ctx) this.#build()
    if (this.ctx.state !== 'running') await this.ctx.resume()
    const now = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setValueAtTime(this.master.gain.value, now)
    this.master.gain.linearRampToValueAtTime(this.masterLevel, now + FADE_SECONDS)
    this.#scheduleChimes()
    return true
  }

  /** Fade out, then suspend the context to save battery. */
  async stop() {
    if (!this.ctx) return
    clearTimeout(this.chimeTimer)
    this.chimeTimer = null
    const now = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setValueAtTime(this.master.gain.value, now)
    this.master.gain.linearRampToValueAtTime(0, now + 1.5)
    await new Promise((resolve) => setTimeout(resolve, 1600))
    if (this.ctx.state === 'running') await this.ctx.suspend()
  }

  setMaster(value) {
    this.masterLevel = clamp(value)
    if (this.running) this.master.gain.setTargetAtTime(this.masterLevel, this.ctx.currentTime, 0.4)
  }

  setLevel(layer, value) {
    this.levels[layer] = clamp(value)
    const node = this.layers[layer]
    if (node) node.gain.setTargetAtTime(this.levels[layer] ** 2 * LAYER_GAIN[layer], this.ctx.currentTime, 0.6)
    if (layer === 'chimes') this.#scheduleChimes()
  }

  /** Ring the singing bowl once. Plays only while the soundscape is running. */
  bell() {
    if (!this.running) return false
    const { ctx } = this
    const when = ctx.currentTime + 0.05
    const out = ctx.createGain()
    out.gain.value = 0.32
    out.connect(this.master)
    for (const { ratio, amp, decay, detune } of BOWL_PARTIALS) {
      for (const sign of [-1, 1]) {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.frequency.value = BOWL_FREQUENCY * ratio + (sign * detune) / 2
        gain.gain.setValueAtTime(0, when)
        gain.gain.linearRampToValueAtTime(amp / 2, when + 0.01)
        gain.gain.exponentialRampToValueAtTime(0.0001, when + decay)
        osc.connect(gain).connect(out)
        osc.start(when)
        osc.stop(when + decay + 0.1)
      }
    }
    return true
  }

  /** The sound of tea being poured: filtered noise that rises and settles. */
  pour() {
    if (!this.running) return false
    const { ctx } = this
    const when = ctx.currentTime + 0.02
    const seconds = 2.4
    const frames = Math.floor(ctx.sampleRate * seconds)
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 3
    filter.frequency.setValueAtTime(500, when)
    filter.frequency.exponentialRampToValueAtTime(1400, when + seconds)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, when)
    gain.gain.linearRampToValueAtTime(0.25, when + 0.3)
    gain.gain.setValueAtTime(0.25, when + seconds - 0.6)
    gain.gain.linearRampToValueAtTime(0, when + seconds)
    source.connect(filter).connect(gain).connect(this.master)
    source.start(when)
    return true
  }

  #build() {
    const Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext
    this.ctx = new Ctx()
    this.master = this.ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(this.ctx.destination)

    for (const layer of LAYERS) {
      const gain = this.ctx.createGain()
      gain.gain.value = this.levels[layer] ** 2 * LAYER_GAIN[layer]
      gain.connect(this.master)
      this.layers[layer] = gain
    }

    this.#loop('rain', synthRain, [7.3, 11.1], { type: 'lowpass', frequency: 3200 })
    this.#loop('hearth', synthHearth, [9.7], { type: 'lowpass', frequency: 900 })
  }

  /** Start looping stereo noise sources for a layer. */
  #loop(layer, synth, lengths, filterSpec) {
    const { ctx } = this
    const filter = ctx.createBiquadFilter()
    filter.type = filterSpec.type
    filter.frequency.value = filterSpec.frequency
    filter.connect(this.layers[layer])
    const fade = Math.floor(ctx.sampleRate * 0.5)
    for (const seconds of lengths) {
      const frames = Math.floor(ctx.sampleRate * seconds)
      const buffer = ctx.createBuffer(2, frames, ctx.sampleRate)
      for (let ch = 0; ch < 2; ch++) {
        buffer.copyToChannel(crossfadeLoop(synth(frames + fade, ctx.sampleRate), fade), ch)
      }
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.connect(filter)
      source.start()
    }
  }

  #scheduleChimes() {
    clearTimeout(this.chimeTimer)
    this.chimeTimer = null
    if (!this.running || this.levels.chimes <= 0) return
    this.chimeTimer = setTimeout(() => {
      this.#gust()
      this.#scheduleChimes()
    }, nextChimeDelay() * 1000)
  }

  /** A breath of wind: one to three chimes close together. */
  #gust() {
    const count = 1 + Math.floor(Math.random() * 3)
    for (let i = 0; i < count; i++) {
      const note = CHIME_NOTES[Math.floor(Math.random() * CHIME_NOTES.length)]
      this.#strike(note, this.ctx.currentTime + i * (0.15 + Math.random() * 0.35))
    }
  }

  #strike(frequency, when) {
    const { ctx } = this
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null
    if (pan) {
      pan.pan.value = Math.random() * 1.2 - 0.6
      pan.connect(this.layers.chimes)
    }
    // Bell-like inharmonic partials, each fading at its own pace.
    const partials = [
      [1, 1, 3.5],
      [2.76, 0.35, 1.6],
      [5.4, 0.15, 0.8],
    ]
    for (const [ratio, amp, decay] of partials) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = frequency * ratio
      gain.gain.setValueAtTime(0, when)
      gain.gain.linearRampToValueAtTime(amp * (0.6 + Math.random() * 0.4), when + 0.005)
      gain.gain.exponentialRampToValueAtTime(0.0001, when + decay)
      osc.connect(gain).connect(pan ?? this.layers.chimes)
      osc.start(when)
      osc.stop(when + decay + 0.05)
    }
  }
}

function clamp(value) {
  return Math.min(1, Math.max(0, Number(value) || 0))
}
