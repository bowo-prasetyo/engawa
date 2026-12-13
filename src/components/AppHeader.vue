<script setup>
import { RouterLink } from 'vue-router'
import { useI18n } from '../i18n/index.js'
import { useTheme } from '../composables/useTheme.js'

const { t, locale, setLocale, LOCALES, messages } = useI18n()
const { theme, setTheme, THEMES } = useTheme()
const themeLabel = { auto: 'settings.themeAuto', day: 'settings.themeDay', night: 'settings.themeNight' }
</script>

<template>
  <header class="header">
    <RouterLink to="/" class="brand">
      <span class="brand-ja" lang="ja">縁側</span>
      <span class="brand-en" v-if="locale !== 'ja'">{{ t('brand.name') }}</span>
    </RouterLink>

    <nav :aria-label="t('nav.main')" class="nav">
      <RouterLink to="/journal">{{ t('nav.journal') }}</RouterLink>
      <RouterLink to="/teahouse">{{ t('nav.teahouse') }}</RouterLink>
      <RouterLink to="/commons">{{ t('nav.commons') }}</RouterLink>
      <RouterLink to="/about">{{ t('nav.about') }}</RouterLink>
      <RouterLink to="/support" class="support">{{ t('nav.support') }}</RouterLink>
    </nav>

    <div class="settings">
      <label>
        <span class="visually-hidden">{{ t('settings.language') }}</span>
        <select :value="locale" @change="setLocale($event.target.value)">
          <option v-for="code in LOCALES" :key="code" :value="code" :lang="code">
            {{ messages[code].meta.languageName }}
          </option>
        </select>
      </label>
      <label>
        <span class="visually-hidden">{{ t('settings.theme') }}</span>
        <select :value="theme" @change="setTheme($event.target.value)">
          <option v-for="name in THEMES" :key="name" :value="name">{{ t(themeLabel[name]) }}</option>
        </select>
      </label>
    </div>
  </header>
</template>

<style scoped>
.header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid var(--line);
}
.brand {
  display: inline-flex;
  align-items: baseline;
  gap: 0.6rem;
  color: var(--text);
  text-decoration: none;
  font-family: var(--font-serif);
}
.brand-ja { font-size: 1.4rem; letter-spacing: 0.1em; }
.brand-en { color: var(--text-muted); letter-spacing: 0.08em; }
.nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.25rem;
}
.nav a {
  color: var(--text-muted);
  text-decoration: none;
  padding: 0.25rem 0;
  border-bottom: 1px solid transparent;
}
.nav a.router-link-active { color: var(--text); border-bottom-color: var(--accent); }
.nav a.support { color: var(--accent); }
.settings {
  display: flex;
  gap: 0.5rem;
  font-size: 0.9rem;
}
</style>
