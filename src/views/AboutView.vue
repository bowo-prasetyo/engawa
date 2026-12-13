<script setup>
import { useI18n } from '../i18n/index.js'
const { t } = useI18n()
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

    <section aria-labelledby="source-title">
      <h2 id="source-title">{{ t('about.sourceTitle') }}</h2>
      <p>{{ t('about.source') }}</p>
    </section>
  </div>
</template>
