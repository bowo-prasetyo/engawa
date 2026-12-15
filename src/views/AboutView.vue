<script setup>
import { useI18n } from '../i18n/index.js'
import { siblingUrl } from '../services/siblings.js'
const { t, locale } = useI18n()
const SIBLINGS = ['tsugite', 'ishizue', 'tsumugi']
</script>

<template>
  <div class="page stack">
    <h1>{{ t('about.title') }}</h1>
    <p>{{ t('about.p1') }}</p>
    <p>{{ t('about.p2') }}</p>

    <section aria-labelledby="privacy-title">
      <h2 id="privacy-title">{{ t('about.privacyTitle') }}</h2>
      <ul>
        <li v-for="(line, i) in t('about.privacy')" :key="i">{{ line }}</li>
      </ul>
    </section>

    <section aria-labelledby="inspiration-title">
      <h2 id="inspiration-title">{{ t('about.inspirationTitle') }}</h2>
      <p>{{ t('about.inspiration') }}</p>
    </section>

    <section aria-labelledby="siblings-title">
      <h2 id="siblings-title">{{ t('about.siblingsTitle') }}</h2>
      <p>{{ t('about.siblingsIntro') }}</p>
      <ul class="siblings">
        <li v-for="app in SIBLINGS" :key="app">
          <a :href="siblingUrl(app, locale)">{{ t(`about.siblings.${app}.name`) }}</a>
          <span>{{ t(`about.siblings.${app}.text`) }}</span>
        </li>
      </ul>
      <p>{{ t('about.siblingsNote') }}</p>
    </section>

    <section aria-labelledby="source-title">
      <h2 id="source-title">{{ t('about.sourceTitle') }}</h2>
      <p>{{ t('about.source') }}</p>
    </section>
  </div>
</template>

<style scoped>
.siblings { list-style: none; padding: 0; display: grid; gap: 0.75rem; }
.siblings a { display: inline-flex; align-items: center; min-height: 44px; font-family: var(--font-serif); font-weight: 600; }
.siblings span { display: block; }
</style>
