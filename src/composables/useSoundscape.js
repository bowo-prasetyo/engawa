import { reactive, readonly } from 'vue'
import { Soundscape, LAYERS } from '../services/audio.js'
import { readSetting, writeSetting } from '../services/settings.js'

const DEFAULT_LEVELS = { rain: 0.5, chimes: 0.3, hearth: 0 }

const engine = new Soundscape()
const saved = readSetting('sound', {})
const state = reactive({
  supported: engine.supported,
  playing: false,
  master: typeof saved.master === 'number' ? saved.master : 0.7,
  levels: { ...DEFAULT_LEVELS, ...(saved.levels ?? {}) },
})

engine.setMaster(state.master)
for (const layer of LAYERS) engine.setLevel(layer, state.levels[layer])

function persist() {
  writeSetting('sound', { master: state.master, levels: { ...state.levels } })
}

/** Start sounds. Must be called from a click or key handler. */
async function play({ rainOnly = false } = {}) {
  if (rainOnly && state.levels.rain === 0) setLevel('rain', DEFAULT_LEVELS.rain)
  state.playing = await engine.start()
}

async function stop() {
  state.playing = false
  await engine.stop()
}

function setLevel(layer, value) {
  state.levels[layer] = value
  engine.setLevel(layer, value)
  persist()
}

function setMaster(value) {
  state.master = value
  engine.setMaster(value)
  persist()
}

/** Ring the tea-house bell; silent unless sound is already playing. */
function bell() {
  return state.playing && engine.bell()
}

function pour() {
  return state.playing && engine.pour()
}

export function useSoundscape() {
  return { state: readonly(state), play, stop, setLevel, setMaster, bell, pour, LAYERS }
}
