<script setup>
// The silent tea house (design §3.3). Everything shown here is computed from
// the clock and public data; nothing is sent, and no one else is counted.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from '../i18n/index.js'
import { useLitHours } from '../composables/useLitHours.js'
import { usePrompts } from '../composables/usePrompts.js'
import { useSoundscape } from '../composables/useSoundscape.js'
import { readSetting, writeSetting } from '../services/settings.js'
import { breathAt, bellTimes, eveningCard, occurrences, toIcs, DAY } from '../services/hours.js'
import { drawAnother, promptText } from '../services/prompts.js'
import { downloadFile } from '../services/exporter.js'

const { t, locale } = useI18n()
const { hours, now, current, next, localized, time, when, origin, update } = useLitHours()
const { prompts, current: dailyCard, ensureLoaded } = usePrompts()
const sound = useSoundscape()

// --- Breathing -------------------------------------------------------------
const hearth = ref(null)
const stage = ref(breathAt(Date.now()).stage)
const announce = ref(readSetting('announceBreath', false))
watch(announce, (value) => writeSetting('announceBreath', value))
let frame = 0

function animate() {
  const breath = breathAt(Date.now())
  hearth.value?.style.setProperty('--level', breath.level.toFixed(3))
  if (breath.stage !== stage.value) stage.value = breath.stage
  frame = requestAnimationFrame(animate)
}

const stageText = computed(
  () => ({ in: t('teahouse.breatheIn'), hold: t('teahouse.hold'), out: t('teahouse.breatheOut') })[stage.value],
)

// --- Card of the evening ---------------------------------------------------
const ownCard = ref(null)
const sharedCard = computed(() => eveningCard(prompts.value, current.value))
const card = computed(() => ownCard.value ?? sharedCard.value ?? dailyCard.value)
const cardIsShared = computed(() => !ownCard.value && !!sharedCard.value)
watch(() => current.value?.id, () => (ownCard.value = null))

function another() {
  ownCard.value = drawAnother(prompts.value, card.value?.id)
}

// --- Pouring ---------------------------------------------------------------
const pours = ref(0)
function pour() {
  pours.value++
  sound.pour()
}

// --- Sound and bells -------------------------------------------------------
async function toggleSound() {
  if (sound.state.playing) return sound.stop()
  if (sound.state.levels.hearth === 0) sound.setLevel('hearth', 0.5)
  await sound.play()
}

let bellTimer = null
function scheduleBell() {
  clearTimeout(bellTimer)
  if (!sound.state.playing) return
  const nowMs = Date.now()
  const candidates = [...(current.value ? bellTimes(current.value) : []), ...(next.value ? [next.value.start] : [])]
  const target = candidates.find((ms) => ms > nowMs)
  if (target == null) return
  // Wake at least every 30 s, because timers in background tabs drift.
  bellTimer = setTimeout(() => {
    if (Date.now() >= target - 100) {
      sound.bell()
      update()
    }
    scheduleBell()
  }, Math.min(target - nowMs, 30_000))
}
watch(() => [sound.state.playing, current.value?.id, next.value?.id], scheduleBell)

function onVisible() {
  if (document.visibilityState === 'visible') scheduleBell()
}

// --- Schedule and calendar -------------------------------------------------
const schedule = computed(() =>
  hours.value
    .map((hour) => occurrences(hour, now.value, now.value + 8 * DAY)[0])
    .filter(Boolean)
    .sort((a, b) => a.start - b.start),
)

function addToCalendar(occurrence) {
  const url = `${location.href.split('#')[0]}#/teahouse`
  const label = localized(occurrence.hour.label)
  const ics = toIcs(occurrence, {
    summary: t('teahouse.calendarSummary', { label }),
    description: `${t('teahouse.calendarDescription')} ${url}`,
    url,
  })
  downloadFile(`engawa-${occurrence.hour.id}.ics`, ics, 'text/calendar')
}

onMounted(() => {
  ensureLoaded()
  frame = requestAnimationFrame(animate)
  document.addEventListener('visibilitychange', onVisible)
  scheduleBell()
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  clearTimeout(bellTimer)
  document.removeEventListener('visibilitychange', onVisible)
})
</script>

<template>
  <div class="page stack teahouse" :class="{ lit: current }">
    <section>
      <h1>{{ t('teahouse.title') }}</h1>
      <p class="muted">{{ t('teahouse.intro') }}</p>
    </section>

    <section class="status panel" aria-live="polite">
      <template v-if="current">
        <p class="lead">{{ t('teahouse.litNow', { label: localized(current.hour.label), end: time(current.end) }) }}</p>
        <p class="muted small">{{ origin(current) }}</p>
        <p class="muted small">{{ t('teahouse.together') }}</p>
      </template>
      <template v-else-if="next">
        <p class="lead">{{ t('teahouse.resting', { label: localized(next.hour.label), when: when(next.start) }) }}</p>
        <p class="muted small">{{ origin(next) }}</p>
        <p class="muted small">{{ t('teahouse.restingNote') }}</p>
      </template>
    </section>

    <section class="breath" aria-labelledby="breath-title">
      <h2 id="breath-title" class="visually-hidden">{{ t('teahouse.breathTitle') }}</h2>
      <div class="hearth" ref="hearth" aria-hidden="true">
        <div class="glow"></div>
        <div class="ember"></div>
        <span v-for="n in pours" :key="n" class="ripple" @animationend="n === pours && (pours = 0)"></span>
      </div>
      <p class="stage" aria-hidden="true">{{ stageText }}</p>
      <p v-if="announce" class="visually-hidden" aria-live="assertive">{{ stageText }}</p>
      <p class="muted small">{{ t('teahouse.breathNote') }}</p>
      <label class="small toggle">
        <input type="checkbox" v-model="announce" />
        {{ t('teahouse.announce') }}
      </label>
    </section>

    <div class="actions">
      <button type="button" class="primary" @click="pour">{{ t('teahouse.pour') }}</button>
      <button type="button" v-if="sound.state.supported" @click="toggleSound" :aria-pressed="sound.state.playing">
        {{ sound.state.playing ? t('teahouse.soundOff') : t('teahouse.soundOn') }}
      </button>
    </div>
    <p class="muted small center" aria-live="polite">
      <span v-if="pours">{{ t('teahouse.poured') }}</span>
      <span v-else>{{ t('teahouse.pourHint') }}</span>
    </p>

    <section class="card" v-if="card" aria-labelledby="evening-card">
      <h2 id="evening-card" class="label">{{ cardIsShared ? t('teahouse.eveningCard') : t('teahouse.dailyCard') }}</h2>
      <Transition name="fade" mode="out-in">
        <p :key="card.id" class="text" :lang="card.text[locale] ? locale : 'en'">{{ promptText(card, locale) }}</p>
      </Transition>
      <p v-if="cardIsShared" class="muted small">{{ t('teahouse.eveningNote') }}</p>
      <div class="card-actions">
        <button type="button" class="quiet" @click="another">{{ t('teahouse.another') }}</button>
      </div>
    </section>

    <section aria-labelledby="schedule-title">
      <h2 id="schedule-title">{{ t('teahouse.scheduleTitle') }}</h2>
      <p class="muted small">{{ t('teahouse.scheduleIntro') }} {{ t('teahouse.bellHint') }}</p>
      <ul class="schedule">
        <li v-for="o in schedule" :key="o.hour.id" class="panel" :class="{ now: current && current.hour.id === o.hour.id }">
          <div>
            <h3>{{ localized(o.hour.label) }}</h3>
            <p class="small">{{ t('teahouse.yourTime', { start: time(o.start), end: time(o.end) }) }}</p>
            <p class="muted small">{{ origin(o) }}</p>
          </div>
          <button type="button" class="small" @click="addToCalendar(o)">
            {{ t('teahouse.addCalendar') }}<span class="visually-hidden">: {{ localized(o.hour.label) }}</span>
          </button>
        </li>
      </ul>
      <p class="muted small">{{ t('teahouse.calendarHint') }}</p>
    </section>

    <p class="muted small not-crisis">
      {{ t('threshold.notCrisis') }}
      <RouterLink to="/support">{{ t('nav.support') }}</RouterLink>
    </p>
  </div>
</template>

<style scoped>
.lead { font-family: var(--font-serif); font-size: 1.15rem; margin: 0 0 0.25rem; }
.status p { margin: 0 0 0.25rem; }
.status p:last-child { margin-bottom: 0; }
.breath { text-align: center; }
.hearth {
  --level: 0;
  position: relative;
  width: min(16rem, 70vw);
  aspect-ratio: 1;
  margin: 0 auto;
  display: grid;
  place-items: center;
}
.glow {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: radial-gradient(circle, rgb(var(--andon-rgb) / 0.42) 0%, rgb(var(--andon-rgb) / 0.14) 45%, transparent 70%);
  transform: scale(calc(0.55 + var(--level) * 0.45));
  opacity: calc(0.45 + var(--level) * 0.55);
}
.ember {
  width: 22%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(circle at 40% 40%, #f2c48d, var(--lantern) 70%);
  opacity: 0.5;
  transition: opacity var(--slower) var(--ease), box-shadow var(--slower) var(--ease);
}
.lit .ember { opacity: 0.9; box-shadow: 0 0 2.5rem rgb(var(--andon-rgb) / 0.45); }
.ripple {
  position: absolute;
  width: 22%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1px solid var(--accent);
  animation: ripple 3s var(--ease) forwards;
  pointer-events: none;
}
@keyframes ripple {
  from { transform: scale(1); opacity: 0.8; }
  to { transform: scale(4); opacity: 0; }
}
.stage {
  font-family: var(--font-serif);
  font-size: 1.4rem;
  letter-spacing: 0.08em;
  margin: 0.5rem 0 0.25rem;
  min-height: 1.6em;
}
.toggle { display: inline-flex; gap: 0.5rem; align-items: center; }
.actions { display: flex; flex-wrap: wrap; gap: 0.75rem; justify-content: center; }
.center { text-align: center; margin-top: 0.5rem; }
.card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-left: 3px solid var(--accent);
  border-radius: var(--radius);
  padding: 1.25rem 1.5rem;
}
.label {
  font-family: var(--font-sans);
  font-size: 0.8rem;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
  margin-bottom: 0.5rem;
}
.text { font-family: var(--font-serif); font-size: 1.2rem; line-height: 1.7; }
.card-actions { display: flex; justify-content: flex-end; }
.schedule { list-style: none; padding: 0; margin: 1rem 0; display: grid; gap: 0.75rem; }
.schedule li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}
.schedule li.now { border-color: var(--accent); }
.schedule h3 { margin: 0 0 0.25rem; }
.schedule p { margin: 0; }
.not-crisis { border-top: 1px solid var(--line); padding-top: 1.5rem; }

/* Without motion, the glow only brightens and dims. */
@media (prefers-reduced-motion: reduce) {
  .glow { transform: none; }
  .ripple { display: none; }
}
</style>
