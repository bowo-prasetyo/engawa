import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { loadHours, currentLitHour, nextLitHour } from '../services/hours.js'
import { localDateKey } from '../services/prompts.js'
import { useI18n } from '../i18n/index.js'

const hours = shallowRef([])
const failed = ref(false)
let loading = null

/**
 * The lit hours and the clock that decides whether one is happening.
 * `now` ticks every few seconds while a component using this is mounted.
 */
export function useLitHours({ tick = 5000 } = {}) {
  const { t, locale } = useI18n()
  const now = ref(Date.now())
  let timer = null

  function update() {
    now.value = Date.now()
  }

  onMounted(() => {
    loading ??= loadHours()
      .then((list) => {
        hours.value = list
      })
      .catch(() => {
        failed.value = true
        loading = null
      })
    timer = setInterval(update, tick)
    document.addEventListener('visibilitychange', update)
  })
  onBeforeUnmount(() => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', update)
  })

  const current = computed(() => currentLitHour(hours.value, now.value))
  const next = computed(() => nextLitHour(hours.value, now.value))

  function localized(field) {
    return field?.[locale.value] || field?.en || ''
  }

  function time(ms, timeZone) {
    return new Intl.DateTimeFormat(locale.value, { hour: 'numeric', minute: '2-digit', timeZone }).format(ms)
  }

  /** "today at 21:00", "tomorrow at 05:00" or "on Friday at 21:00", in local time. */
  function when(ms) {
    const day = localDateKey(new Date(ms))
    const today = new Date(now.value)
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)
    const params = { time: time(ms) }
    if (day === localDateKey(today)) return t('teahouse.whenToday', params)
    if (day === localDateKey(tomorrow)) return t('teahouse.whenTomorrow', params)
    const weekday = new Intl.DateTimeFormat(locale.value, { weekday: 'long' }).format(ms)
    return t('teahouse.whenLater', { ...params, day: weekday })
  }

  /** "21:00 in Japan": the time where the lit hour belongs. */
  function origin(occurrence) {
    return t('teahouse.originTime', {
      time: time(occurrence.start, occurrence.hour.timeZone),
      place: localized(occurrence.hour.place),
    })
  }

  return { hours, failed, now, current, next, localized, time, when, origin, update }
}
