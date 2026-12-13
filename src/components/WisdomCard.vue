<script setup>
import { onMounted } from 'vue'
import { useI18n } from '../i18n/index.js'
import { usePrompts } from '../composables/usePrompts.js'
import { promptText } from '../services/prompts.js'

defineProps({ offerWriting: { type: Boolean, default: false } })
const emit = defineEmits(['write'])

const { t, locale } = useI18n()
const { current, failed, ensureLoaded, another } = usePrompts()
onMounted(ensureLoaded)
</script>

<template>
  <section class="card" v-if="!failed" aria-labelledby="card-title">
    <h2 id="card-title" class="label">{{ t('card.title') }}</h2>
    <Transition name="fade" mode="out-in">
      <p v-if="current" :key="current.id" class="text" :lang="current.text[locale] ? locale : 'en'">
        {{ promptText(current, locale) }}
      </p>
      <p v-else class="text muted">{{ t('card.loading') }}</p>
    </Transition>
    <div class="actions">
      <button type="button" class="quiet" @click="another" :disabled="!current">{{ t('card.another') }}</button>
      <button v-if="offerWriting" type="button" @click="emit('write', current)" :disabled="!current">
        {{ t('journal.usePrompt') }}
      </button>
    </div>
  </section>
</template>

<style scoped>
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
.text {
  font-family: var(--font-serif);
  font-size: 1.2rem;
  line-height: 1.7;
  min-height: 3.4em;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  justify-content: flex-end;
}
</style>
