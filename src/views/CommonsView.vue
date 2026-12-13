<script setup>
// The Neighborhood Commons (design §3.5): real places, run by real
// communities. Engawa links to organizers' public pages and nothing more.
import { computed, onMounted, ref, shallowRef } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from '../i18n/index.js'
import { KINDS, SUGGEST_URL, countriesIn, freshness, loadCommons, placesFor } from '../services/commons.js'

const { t, locale } = useI18n()
const entries = shallowRef([])
const loaded = ref(false)
const country = ref('ALL')
const kind = ref('ALL')

onMounted(async () => {
  try {
    entries.value = await loadCommons()
  } catch {
    entries.value = []
  }
  // Start with the visitor's own country when it has places.
  const own = { ja: 'JP', id: 'ID' }[locale.value]
  if (own && countriesIn(entries.value).includes(own)) country.value = own
  loaded.value = true
})

const countries = computed(() => countriesIn(entries.value))
const kinds = computed(() => KINDS.filter((k) => placesFor(entries.value, { country: country.value, kind: k }).length))
const shown = computed(() => placesFor(entries.value, { country: country.value, kind: kind.value }))
const anyPlaces = computed(() => countries.value.length > 0)

const field = (value) => (typeof value === 'string' ? value : value?.[locale.value] ?? value?.en ?? '')
const fieldLang = (value) => (value?.[locale.value] ? locale.value : 'en')
const regionName = (code) => new Intl.DisplayNames([locale.value], { type: 'region' }).of(code)
const languageNames = (codes) =>
  new Intl.ListFormat(locale.value, { type: 'conjunction' }).format(
    codes.map((c) => new Intl.DisplayNames([locale.value], { type: 'language' }).of(c)),
  )
const dateText = (iso) => new Intl.DateTimeFormat(locale.value, { dateStyle: 'long' }).format(new Date(`${iso}T00:00:00`))
</script>

<template>
  <div class="page stack">
    <header>
      <h1>{{ t('commons.title') }}</h1>
      <p class="muted">{{ t('commons.intro') }}</p>
    </header>

    <section aria-labelledby="places-title">
      <h2 id="places-title" class="visually-hidden">{{ t('commons.title') }}</h2>
      <div v-if="anyPlaces" class="filters">
        <label class="small">
          {{ t('commons.country') }}
          <select v-model="country" @change="kind = 'ALL'">
            <option value="ALL">{{ t('commons.allCountries') }}</option>
            <option v-for="code in countries" :key="code" :value="code">{{ regionName(code) }}</option>
          </select>
        </label>
        <label class="small">
          {{ t('commons.kind') }}
          <select v-model="kind">
            <option value="ALL">{{ t('commons.allKinds') }}</option>
            <option v-for="k in kinds" :key="k" :value="k">{{ t(`commons.kinds.${k}`) }}</option>
          </select>
        </label>
      </div>

      <p v-if="loaded && !anyPlaces" class="panel empty">{{ t('commons.empty') }}</p>
      <p v-else-if="loaded && !shown.length" class="muted">{{ t('commons.none') }}</p>
      <ul v-else class="places">
        <li v-for="place in shown" :key="place.id" class="panel">
          <p class="kind small muted">{{ t(`commons.kinds.${place.kind}`) }} · {{ field(place.city) }}, {{ regionName(place.country) }}</p>
          <h3 :lang="fieldLang(place.name)">{{ field(place.name) }}</h3>
          <p :lang="fieldLang(place.description)">{{ field(place.description) }}</p>
          <dl>
            <template v-if="place.schedule && !place.serves_children">
              <dt>{{ t('commons.schedule') }}</dt>
              <dd :lang="fieldLang(place.schedule)">{{ field(place.schedule) }}</dd>
            </template>
            <template v-if="place.languages?.length">
              <dt>{{ t('commons.languages') }}</dt>
              <dd>{{ languageNames(place.languages) }}</dd>
            </template>
          </dl>
          <p v-if="place.serves_children" class="small note">{{ t('commons.children') }}</p>
          <p v-if="freshness(place) === 'stale'" class="small note">{{ t('commons.stale') }}</p>
          <p class="row">
            <a :href="place.url" target="_blank" rel="noopener noreferrer">{{ t('commons.visit') }}<span class="visually-hidden">: {{ field(place.name) }}</span></a>
            <span class="muted small">{{ t('commons.checked', { date: dateText(place.last_verified) }) }}</span>
          </p>
        </li>
      </ul>
    </section>

    <section class="panel" aria-labelledby="safety-title">
      <h2 id="safety-title">{{ t('commons.safetyTitle') }}</h2>
      <p class="small">{{ t('commons.safety') }}</p>
    </section>

    <section aria-labelledby="find-title">
      <h2 id="find-title">{{ t('commons.findTitle') }}</h2>
      <ul class="find">
        <li v-for="(line, i) in t('commons.find')" :key="i">{{ line }}</li>
      </ul>
    </section>

    <section aria-labelledby="suggest-title">
      <h2 id="suggest-title">{{ t('commons.suggestTitle') }}</h2>
      <p class="small">{{ t('commons.suggest') }}</p>
      <p><a :href="SUGGEST_URL" target="_blank" rel="noopener noreferrer">{{ t('commons.suggestLink') }}</a></p>
    </section>

    <p class="muted small not-crisis">
      {{ t('threshold.notCrisis') }}
      <RouterLink to="/support">{{ t('nav.support') }}</RouterLink>
    </p>
  </div>
</template>

<style scoped>
.filters { display: flex; flex-wrap: wrap; gap: 0.75rem 1.5rem; margin-bottom: 1rem; }
.filters label { display: flex; gap: 0.5rem; align-items: center; }
.empty { font-family: var(--font-serif); }
.places { list-style: none; padding: 0; margin: 0; display: grid; gap: 1rem; }
.places h3 { margin: 0.25rem 0 0.5rem; }
.kind { margin: 0; letter-spacing: 0.04em; }
dl { display: grid; grid-template-columns: max-content 1fr; gap: 0.25rem 1rem; margin: 0.75rem 0; }
dt { color: var(--text-muted); }
dd { margin: 0; }
.note { border-left: 2px solid var(--accent); padding-left: 0.75rem; }
.row { display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; align-items: baseline; justify-content: space-between; margin: 0.75rem 0 0; }
.find { padding-left: 1.2rem; display: grid; gap: 0.5rem; }
.not-crisis { border-top: 1px solid var(--line); padding-top: 1.5rem; }
</style>
