<script setup>
import { computed, ref } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { useI18n, messages } from '../i18n/index.js'
import { useSession } from '../composables/useSession.js'
import { useSoundscape } from '../composables/useSoundscape.js'
import { useLitHours } from '../composables/useLitHours.js'
import { lanternAlias } from '../services/lantern.js'
import LanternMark from '../components/LanternMark.vue'

const { t, locale } = useI18n()
const { lantern, mood, setMood, relight, MOODS } = useSession()
const { play } = useSoundscape()
const { current: litNow, next: litNext, localized, when } = useLitHours({ tick: 30_000 })
const router = useRouter()
const withRain = ref(true)

function partOfDay(hour) {
  if (hour >= 5 && hour < 11) return 'morning'
  if (hour >= 11 && hour < 17) return 'afternoon'
  if (hour >= 17 && hour < 21) return 'evening'
  return 'night'
}

const greeting = computed(() => t(`greeting.${partOfDay(new Date().getHours())}`))
const alias = computed(() => lanternAlias(lantern.value, messages[locale.value].lantern))

function enter(path) {
  // This click is the user gesture that browsers require before audio.
  if (withRain.value) play({ rainOnly: true })
  router.push(path)
}
</script>

<template>
  <div class="page threshold stack">
    <section class="welcome">
      <p class="greeting">{{ greeting }}</p>
      <h1>{{ t('brand.tagline') }}</h1>
    </section>

    <section class="lantern-row" aria-labelledby="lantern-title">
      <LanternMark :hue="lantern.hue" />
      <div>
        <h2 id="lantern-title" class="label">{{ t('lantern.yours') }}</h2>
        <p class="alias">{{ alias }}</p>
        <p class="muted small">{{ t('lantern.note') }}</p>
        <button type="button" class="quiet small relight" @click="relight">{{ t('lantern.another') }}</button>
      </div>
    </section>

    <fieldset class="moods">
      <legend>
        <span class="legend">{{ t('threshold.moodQuestion') }}</span>
        <span class="muted small">{{ t('threshold.moodHint') }}</span>
      </legend>
      <label v-for="name in MOODS" :key="name" class="mood" :class="{ chosen: mood === name }">
        <input type="radio" name="mood" :value="name" :checked="mood === name" @change="setMood(name)" />
        {{ t(`threshold.moods.${name}`) }}
      </label>
      <Transition name="fade" mode="out-in">
        <p v-if="mood" :key="mood" class="reply" aria-live="polite">{{ t(`threshold.moodReply.${mood}`) }}</p>
      </Transition>
    </fieldset>

    <section aria-labelledby="paths-title">
      <h2 id="paths-title">{{ t('threshold.pathsTitle') }}</h2>
      <label class="small rain">
        <input type="checkbox" v-model="withRain" />
        {{ t('threshold.withRain') }}
      </label>
      <div class="paths">
        <div class="path panel open">
          <h3>{{ t('threshold.journal') }}</h3>
          <p class="muted small">{{ t('threshold.journalHint') }}</p>
          <button type="button" class="primary" @click="enter('/journal')">{{ t('threshold.enter') }}</button>
        </div>
        <div class="path panel open" :class="{ lit: litNow }">
          <h3>{{ t('threshold.teahouse') }}</h3>
          <p class="muted small">{{ t('threshold.teahouseHint') }}</p>
          <p class="small when" v-if="litNow">{{ t('threshold.teahouseLit', { label: localized(litNow.hour.label) }) }}</p>
          <p class="small when" v-else-if="litNext">{{ t('threshold.teahouseNext', { when: when(litNext.start) }) }}</p>
          <button type="button" :class="{ primary: litNow }" @click="enter('/teahouse')">{{ t('threshold.enterTeahouse') }}</button>
        </div>
        <div class="path panel open">
          <h3>{{ t('threshold.commons') }}</h3>
          <p class="muted small">{{ t('threshold.commonsHint') }}</p>
          <RouterLink to="/commons" class="button">{{ t('threshold.enterCommons') }}</RouterLink>
        </div>
      </div>
    </section>

    <p class="muted small not-crisis">
      {{ t('threshold.notCrisis') }}
      <RouterLink to="/support">{{ t('nav.support') }}</RouterLink>
    </p>
  </div>
</template>

<style scoped>
.greeting { color: var(--text-muted); font-family: var(--font-serif); }
.lantern-row {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}
.label {
  font-family: var(--font-sans);
  font-size: 0.8rem;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
  margin: 0;
}
.alias {
  font-family: var(--font-serif);
  font-size: 1.5rem;
  margin: 0;
}
.moods {
  border: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 0.6rem;
}
.moods legend { margin-bottom: 0.75rem; padding: 0; }
.legend {
  display: block;
  font-family: var(--font-serif);
  font-size: 1.25rem;
}
.mood {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 0.6rem 1rem;
  cursor: pointer;
  transition: background-color var(--slow) var(--ease), border-color var(--slow) var(--ease);
}
.mood.chosen { background: var(--accent-soft); border-color: var(--accent); }
.mood input { accent-color: var(--accent); }
.relight { padding-left: 0; }
.reply { font-family: var(--font-serif); margin: 0.5rem 0 0; }
.paths {
  display: grid;
  gap: 1rem;
}
.path h3 { margin-bottom: 0.25rem; }
.rain {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  margin-bottom: 1rem;
}
.when { margin: 0 0 1rem; }
.lit { border-color: var(--accent); }
.not-crisis { border-top: 1px solid var(--line); padding-top: 1.5rem; }
</style>
