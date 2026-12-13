<script setup>
import { ref } from 'vue'
import { useI18n } from '../i18n/index.js'
import { useSoundscape } from '../composables/useSoundscape.js'

const { t } = useI18n()
const { state, play, stop, setLevel, setMaster, LAYERS } = useSoundscape()
const open = ref(false)

function toggle() {
  if (state.playing) stop()
  else play()
}
</script>

<template>
  <aside class="soundscape" :aria-label="t('sound.title')">
    <Transition name="fade">
      <div v-if="open" id="soundscape-panel" class="panel controls">
        <h2 class="title">{{ t('sound.title') }}</h2>
        <p v-if="!state.supported" class="muted small">{{ t('sound.unsupported') }}</p>
        <template v-else>
          <button type="button" class="primary play" @click="toggle" :aria-pressed="state.playing">
            {{ state.playing ? t('sound.close') : t('sound.start') }}
          </button>
          <label v-for="layer in LAYERS" :key="layer" class="slider">
            <span>{{ t(`sound.${layer}`) }}</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              :value="state.levels[layer]"
              :aria-valuetext="state.levels[layer] === 0 ? t('sound.off') : `${Math.round(state.levels[layer] * 100)}%`"
              @input="setLevel(layer, Number($event.target.value))"
            />
          </label>
          <label class="slider">
            <span>{{ t('sound.master') }}</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              :value="state.master"
              @input="setMaster(Number($event.target.value))"
            />
          </label>
        </template>
      </div>
    </Transition>
    <button
      type="button"
      class="toggle"
      :class="{ playing: state.playing }"
      :aria-expanded="open"
      aria-controls="soundscape-panel"
      @click="open = !open"
    >
      <span class="dot" aria-hidden="true"></span>
      {{ open ? t('sound.close') : t('sound.open') }}
    </button>
  </aside>
</template>

<style scoped>
.soundscape {
  position: fixed;
  right: 1rem;
  bottom: 1rem;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.75rem;
  z-index: 5;
}
.controls {
  width: min(20rem, calc(100vw - 2rem));
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.12);
}
.title { font-size: 1rem; margin-bottom: 0.5rem; }
.play { margin-bottom: 0.75rem; }
.slider {
  display: block;
  font-size: 0.9rem;
  margin-top: 0.5rem;
}
.toggle { box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08); }
.dot {
  width: 0.6rem;
  height: 0.6rem;
  border-radius: 50%;
  background: var(--line);
}
.playing .dot {
  background: var(--lantern);
  animation: breathe 4s var(--ease) infinite;
}
</style>
