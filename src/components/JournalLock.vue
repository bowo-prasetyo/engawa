<script setup>
// Passphrase lock controls (design §3.2, Phase 3).
// In the locked state this is the unlock form; otherwise it is a panel to
// set, change or remove the passphrase, or to lock the journal now.
import { computed, nextTick, ref } from 'vue'
import { useI18n } from '../i18n/index.js'
import { useJournalLock } from '../composables/useJournalLock.js'
import { WrongPassphraseError, MIN_PASSPHRASE_LENGTH, isAcceptablePassphrase } from '../services/crypto.js'

const emit = defineEmits(['message'])
const { t } = useI18n()
const lock = useJournalLock()

const mode = ref(null) // null, 'set', 'change' or 'remove'
const current = ref('')
const first = ref('')
const second = ref('')
const understood = ref(false)
const reveal = ref(false)
const busy = ref(false)
const error = ref('')
const firstField = ref(null)

const inputType = computed(() => (reveal.value ? 'text' : 'password'))
const n = MIN_PASSPHRASE_LENGTH

function clear() {
  current.value = first.value = second.value = ''
  understood.value = false
  error.value = ''
}

function open(next) {
  clear()
  mode.value = next
  nextTick(() => firstField.value?.focus())
}

function close() {
  clear()
  mode.value = null
}

/** Check a new passphrase and its confirmation; returns an error message or ''. */
function newPassphraseProblem() {
  if (!isAcceptablePassphrase(first.value)) return t('lock.tooShort', { n })
  if (first.value !== second.value) return t('lock.mismatch')
  return ''
}

async function run(task, { wrongMessage = t('lock.wrong') } = {}) {
  busy.value = true
  error.value = ''
  try {
    await task()
    return true
  } catch (e) {
    error.value = e instanceof WrongPassphraseError ? wrongMessage : String(e.message ?? e)
    return false
  } finally {
    busy.value = false
  }
}

async function submitUnlock() {
  if (!current.value) return
  if (await run(() => lock.unlock(current.value))) clear()
}

async function submitSet() {
  error.value = newPassphraseProblem()
  if (error.value || !understood.value) return
  if (await run(() => lock.enable(first.value))) {
    close()
    emit('message', t('lock.enabled'))
  }
}

async function submitChange() {
  error.value = newPassphraseProblem()
  if (error.value || !current.value) return
  if (await run(() => lock.change(current.value, first.value))) {
    close()
    emit('message', t('lock.changed'))
  }
}

async function submitRemove() {
  if (!current.value) return
  if (await run(() => lock.disable(current.value))) {
    close()
    emit('message', t('lock.removed'))
  }
}
</script>

<template>
  <!-- Locked: the only way in is the passphrase. -->
  <section v-if="lock.state.status === 'locked'" class="panel unlock" aria-labelledby="unlock-title">
    <h2 id="unlock-title">{{ t('lock.lockedTitle') }}</h2>
    <p class="muted">{{ t('lock.lockedIntro') }}</p>
    <form @submit.prevent="submitUnlock" class="fields">
      <label>
        <span>{{ t('lock.passphrase') }}</span>
        <input :type="inputType" v-model="current" autocomplete="current-password" :disabled="busy" autofocus />
      </label>
      <label class="small check"><input type="checkbox" v-model="reveal" /> {{ t('lock.show') }}</label>
      <p v-if="error" class="error small" role="alert">{{ error }}</p>
      <p v-if="busy" class="muted small" role="status">{{ t('lock.working') }}</p>
      <div class="row">
        <button type="submit" class="primary" :disabled="busy || !current">{{ t('lock.unlock') }}</button>
      </div>
    </form>
    <p class="muted small">{{ t('lock.forgot') }}</p>
  </section>

  <section v-else-if="lock.state.status === 'none' || lock.state.status === 'unlocked'" class="panel" aria-labelledby="lock-title">
    <h2 id="lock-title">{{ t('lock.title') }}</h2>

    <template v-if="lock.state.status === 'none'">
      <p class="small">{{ t('lock.intro') }}</p>
      <button v-if="mode !== 'set'" type="button" @click="open('set')">{{ t('lock.set') }}</button>
    </template>
    <template v-else>
      <p class="small">{{ t('lock.isOpen', { minutes: lock.AUTO_LOCK_MINUTES }) }}</p>
      <div class="row wrap" v-if="!mode">
        <button type="button" class="primary" @click="lock.lockNow()">{{ t('lock.lockNow') }}</button>
        <button type="button" @click="open('change')">{{ t('lock.change') }}</button>
        <button type="button" class="quiet" @click="open('remove')">{{ t('lock.remove') }}</button>
      </div>
    </template>

    <form v-if="mode" class="fields" @submit.prevent="mode === 'set' ? submitSet() : mode === 'change' ? submitChange() : submitRemove()">
      <p v-if="mode === 'set'" class="warning small">{{ t('lock.warning') }}</p>
      <p v-if="mode === 'remove'" class="small">{{ t('lock.removeIntro') }}</p>

      <label v-if="mode !== 'set'">
        <span>{{ t('lock.current') }}</span>
        <input ref="firstField" :type="inputType" v-model="current" autocomplete="current-password" :disabled="busy" />
      </label>
      <template v-if="mode !== 'remove'">
        <label>
          <span>{{ mode === 'set' ? t('lock.passphrase') : t('lock.newPassphrase') }}</span>
          <input
            :ref="mode === 'set' ? 'firstField' : undefined"
            :type="inputType"
            v-model="first"
            autocomplete="new-password"
            :disabled="busy"
            aria-describedby="passphrase-hint"
          />
        </label>
        <p id="passphrase-hint" class="muted small hint">{{ t('lock.hint', { n }) }}</p>
        <label>
          <span>{{ t('lock.confirm') }}</span>
          <input :type="inputType" v-model="second" autocomplete="new-password" :disabled="busy" />
        </label>
      </template>
      <label class="small check"><input type="checkbox" v-model="reveal" /> {{ t('lock.show') }}</label>
      <label v-if="mode === 'set'" class="small check"><input type="checkbox" v-model="understood" /> {{ t('lock.understand') }}</label>

      <p v-if="error" class="error small" role="alert">{{ error }}</p>
      <p v-if="busy" class="muted small" role="status">{{ t('lock.working') }}</p>
      <div class="row wrap">
        <button type="button" class="quiet" @click="close" :disabled="busy">{{ t('journal.cancel') }}</button>
        <button v-if="mode === 'set'" type="submit" class="primary" :disabled="busy || !understood || !first || !second">{{ t('lock.lockWith') }}</button>
        <button v-if="mode === 'change'" type="submit" class="primary" :disabled="busy || !current || !first || !second">{{ t('lock.change') }}</button>
        <button v-if="mode === 'remove'" type="submit" class="danger" :disabled="busy || !current">{{ t('lock.remove') }}</button>
      </div>
    </form>

    <p class="muted small limits">{{ t('lock.limits') }}</p>
  </section>
</template>

<style scoped>
.fields { display: grid; gap: 0.75rem; margin: 1rem 0; }
.fields label:not(.check) { display: grid; gap: 0.3rem; }
.fields input:not([type='checkbox']) {
  max-width: 26rem;
  padding: 0.55rem 0.75rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
}
.fields input:not([type='checkbox']):focus-visible { border-color: var(--accent); }
.check input { accent-color: var(--accent); }
.check { display: flex; gap: 0.5rem; align-items: center; }
.hint { margin: -0.4rem 0 0; }
.row { display: flex; gap: 0.5rem; align-items: center; }
.row.wrap { flex-wrap: wrap; }
.warning {
  border-left: 3px solid var(--accent);
  padding-left: 0.9rem;
  margin: 0;
}
.error { color: var(--danger); margin: 0; }
.limits { margin: 1rem 0 0; }
.unlock .fields { margin-bottom: 1.5rem; }
</style>
