<script setup>
import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import { useI18n } from '../i18n/index.js'
import { useSession } from '../composables/useSession.js'
import { usePrompts } from '../composables/usePrompts.js'
import WisdomCard from '../components/WisdomCard.vue'
import JournalLock from '../components/JournalLock.vue'
import { useJournalLock } from '../composables/useJournalLock.js'
import {
  addEntry,
  updateEntry,
  removeEntry,
  listEntries,
  importEntries,
  deleteJournal,
  requestPersistence,
  getLock,
  listSealed,
  countEntries,
  openSealedExport,
  JournalLockedError,
  MAX_TEXT_LENGTH,
} from '../services/storage.js'
import { toJson, toLockedJson, toMarkdown, parseExport, exportFileName, downloadFile } from '../services/exporter.js'
import { WrongPassphraseError } from '../services/crypto.js'
import { promptText } from '../services/prompts.js'
import { clearSettings } from '../services/settings.js'

const { t, locale } = useI18n()
const { mood } = useSession()
const { byId, ensureLoaded } = usePrompts()
const lock = useJournalLock()
const key = () => lock.currentKey()
const locked = computed(() => lock.state.status === 'locked')
const hasLock = computed(() => lock.state.status === 'locked' || lock.state.status === 'unlocked')

const entries = shallowRef([])
const draft = ref('')
const draftPrompt = ref(null)
const editingId = ref(null)
const editText = ref('')
const confirmingDelete = ref(null)
const confirmingWipe = ref(false)
const status = ref('')
const persisted = ref(undefined)
const textarea = ref(null)
const fileInput = ref(null)
const storedCount = ref(0)
const lockedFile = ref(null) // { lock, entries } of a locked export waiting for its passphrase
const filePassphrase = ref('')
const fileError = ref('')
const fileBusy = ref(false)

const dateFmt = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'long', timeStyle: 'short' }))

async function refresh() {
  storedCount.value = await countEntries()
  if (locked.value) {
    entries.value = []
    return
  }
  try {
    entries.value = await listEntries(key())
  } catch (e) {
    if (!(e instanceof JournalLockedError)) throw e
    entries.value = []
    lock.lockNow()
  }
}

// Locking hides everything at once; unlocking or removing the lock shows it again.
watch(
  () => lock.state.status,
  (status) => {
    editingId.value = null
    confirmingDelete.value = null
    if (status !== 'unknown') refresh()
  },
)

onMounted(async () => {
  ensureLoaded()
  await lock.refresh()
  await refresh()
  try {
    persisted.value = (await navigator.storage?.persisted?.()) ?? null
  } catch {
    persisted.value = null
  }
})

function say(message) {
  status.value = ''
  nextTick(() => (status.value = message))
}

async function save() {
  if (!draft.value.trim()) return
  await addEntry({ text: draft.value, mood: mood.value, promptId: draftPrompt.value?.id ?? null }, Date.now(), key())
  draft.value = ''
  draftPrompt.value = null
  await refresh()
  say(t('journal.saved'))
  if (persisted.value !== true) persisted.value = await requestPersistence()
}

function writeWith(prompt) {
  draftPrompt.value = prompt
  textarea.value?.focus()
}

function startEdit(entry) {
  editingId.value = entry.id
  editText.value = entry.text
  confirmingDelete.value = null
}

async function saveEdit() {
  if (!editText.value.trim()) return
  await updateEntry(editingId.value, editText.value, Date.now(), key())
  editingId.value = null
  await refresh()
  say(t('journal.saved'))
}

async function confirmDelete(id) {
  await removeEntry(id)
  confirmingDelete.value = null
  await refresh()
}

function cardText(promptId) {
  const prompt = byId(promptId)
  return prompt ? promptText(prompt, locale.value) : null
}

function exportJson() {
  downloadFile(exportFileName('json'), toJson(entries.value), 'application/json')
}

async function exportLocked() {
  downloadFile(exportFileName('json', new Date(), { locked: true }), toLockedJson(await getLock(), await listSealed()), 'application/json')
}

function exportMarkdown() {
  const md = toMarkdown([...entries.value].reverse(), {
    title: t('journal.title'),
    locale: locale.value,
    promptText: cardText,
    moodText: (m) => t(`threshold.moods.${m}`),
  })
  downloadFile(exportFileName('md'), md, 'text/markdown')
}

async function importFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  try {
    const parsed = parseExport(await file.text())
    if (parsed.lock) {
      lockedFile.value = parsed
      filePassphrase.value = ''
      fileError.value = ''
      return
    }
    await finishImport(parsed.entries)
  } catch {
    say(t('data.importFailed'))
  }
}

async function finishImport(plainEntries) {
  const result = await importEntries(plainEntries, key())
  await refresh()
  say(t('data.imported', result))
}

async function openLockedFile() {
  fileBusy.value = true
  fileError.value = ''
  try {
    const opened = await openSealedExport(lockedFile.value.lock, lockedFile.value.entries, filePassphrase.value)
    lockedFile.value = null
    filePassphrase.value = ''
    await finishImport(opened)
  } catch (e) {
    fileError.value = e instanceof WrongPassphraseError ? t('data.wrongFile') : t('data.importFailed')
  } finally {
    fileBusy.value = false
  }
}

async function wipe() {
  await deleteJournal()
  clearSettings()
  try {
    sessionStorage.clear()
  } catch {
    // nothing to clear
  }
  confirmingWipe.value = false
  lockedFile.value = null
  lock.reset()
  entries.value = []
  storedCount.value = 0
  say(t('data.deleted'))
}
</script>

<template>
  <div class="page stack">
    <header>
      <h1>{{ t('journal.title') }}</h1>
      <p class="muted">{{ t('journal.intro') }}</p>
    </header>

    <JournalLock v-if="locked" @message="say" />

    <template v-if="!locked">
    <WisdomCard offer-writing @write="writeWith" />

    <form class="write" @submit.prevent="save">
      <label for="draft" class="visually-hidden">{{ t('journal.label') }}</label>
      <p v-if="draftPrompt" class="draft-prompt">{{ promptText(draftPrompt, locale) }}</p>
      <textarea
        id="draft"
        ref="textarea"
        v-model="draft"
        :placeholder="t('journal.placeholder')"
        :maxlength="MAX_TEXT_LENGTH"
      ></textarea>
      <div class="row">
        <p class="status muted small" role="status">{{ status }}</p>
        <button type="submit" class="primary" :disabled="!draft.trim()">{{ t('journal.save') }}</button>
      </div>
    </form>

    <section aria-labelledby="past-title">
      <h2 id="past-title">
        {{ t('journal.past') }}
        <span class="muted small count" v-if="entries.length">· {{ t('journal.count', { n: entries.length }) }}</span>
      </h2>
      <p v-if="!entries.length" class="muted">{{ t('journal.empty') }}</p>
      <ol class="entries">
        <li v-for="entry in entries" :key="entry.id" class="entry panel">
          <p class="meta muted small">
            <time :datetime="new Date(entry.createdAt).toISOString()">{{ dateFmt.format(entry.createdAt) }}</time>
            <span v-if="entry.mood"> · {{ t(`threshold.moods.${entry.mood}`) }}</span>
          </p>
          <p v-if="entry.promptId && cardText(entry.promptId)" class="entry-prompt">{{ cardText(entry.promptId) }}</p>

          <form v-if="editingId === entry.id" @submit.prevent="saveEdit">
            <label :for="`edit-${entry.id}`" class="visually-hidden">{{ t('journal.label') }}</label>
            <textarea :id="`edit-${entry.id}`" v-model="editText" :maxlength="MAX_TEXT_LENGTH"></textarea>
            <div class="row end">
              <button type="button" class="quiet" @click="editingId = null">{{ t('journal.cancel') }}</button>
              <button type="submit" class="primary" :disabled="!editText.trim()">{{ t('journal.update') }}</button>
            </div>
          </form>
          <template v-else>
            <p class="entry-text">{{ entry.text }}</p>
            <div class="row end" v-if="confirmingDelete !== entry.id">
              <button type="button" class="quiet small" @click="startEdit(entry)">{{ t('journal.edit') }}</button>
              <button type="button" class="quiet small" @click="confirmingDelete = entry.id">{{ t('journal.delete') }}</button>
            </div>
            <div class="row end confirm" v-else>
              <span class="small">{{ t('journal.deleteConfirm') }}</span>
              <button type="button" class="small" @click="confirmingDelete = null">{{ t('journal.no') }}</button>
              <button type="button" class="danger small" @click="confirmDelete(entry.id)">{{ t('journal.yes') }}</button>
            </div>
          </template>
        </li>
      </ol>
    </section>

    <JournalLock @message="say" />
    </template>

    <section class="panel data" aria-labelledby="data-title">
      <h2 id="data-title">{{ t('data.title') }}</h2>
      <p class="small muted" v-if="persisted !== undefined">
        {{ persisted === true ? t('data.persisted') : persisted === false ? t('data.notPersisted') : t('data.unknownPersisted') }}
      </p>
      <p class="small muted" v-if="hasLock">{{ t('data.exportLockedHint') }}</p>
      <p class="small muted" v-if="locked">{{ t('data.unlockToImport') }}</p>
      <div class="row wrap">
        <button v-if="hasLock" type="button" @click="exportLocked" :disabled="!storedCount">{{ t('data.exportLocked') }}</button>
        <button type="button" @click="exportJson" :disabled="locked || !entries.length">{{ t('data.exportJson') }}</button>
        <button type="button" @click="exportMarkdown" :disabled="locked || !entries.length">{{ t('data.exportMarkdown') }}</button>
        <button type="button" @click="fileInput.click()" :disabled="locked">{{ t('data.import') }}</button>
        <input ref="fileInput" type="file" :aria-label="t('data.import')" accept="application/json,.json" class="visually-hidden" tabindex="-1" @change="importFile" />
      </div>
      <form v-if="lockedFile" class="locked-file" @submit.prevent="openLockedFile">
        <label>
          <span class="small">{{ t('data.lockedFile') }}</span>
          <input type="password" v-model="filePassphrase" autocomplete="off" :aria-label="t('lock.passphrase')" :disabled="fileBusy" />
        </label>
        <p v-if="fileError" class="error small" role="alert">{{ fileError }}</p>
        <p v-if="fileBusy" class="muted small" role="status">{{ t('lock.working') }}</p>
        <div class="row wrap">
          <button type="button" class="quiet" @click="lockedFile = null" :disabled="fileBusy">{{ t('journal.cancel') }}</button>
          <button type="submit" class="primary" :disabled="fileBusy || !filePassphrase">{{ t('data.openFile') }}</button>
        </div>
      </form>
      <div class="wipe">
        <button v-if="!confirmingWipe" type="button" class="quiet small" @click="confirmingWipe = true">{{ t('data.deleteAll') }}</button>
        <div v-else class="confirm">
          <p class="small">{{ t('data.deleteAllConfirm') }}</p>
          <div class="row wrap">
            <button type="button" class="small" @click="confirmingWipe = false">{{ t('journal.no') }}</button>
            <button type="button" class="danger small" @click="wipe">{{ t('data.deleteAllYes') }}</button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.write { display: grid; gap: 0.75rem; }
.draft-prompt,
.entry-prompt {
  font-family: var(--font-serif);
  color: var(--text-muted);
  border-left: 2px solid var(--accent);
  padding-left: 0.9rem;
  margin: 0;
}
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.row.end { justify-content: flex-end; }
.row.wrap { flex-wrap: wrap; justify-content: flex-start; }
.status { margin: 0; min-height: 1.5em; }
.count { font-family: var(--font-sans); font-weight: normal; }
.entries {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 1rem;
}
.entry .meta { margin: 0 0 0.5rem; }
.entry-prompt { margin-bottom: 0.75rem; }
.entry-text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.confirm { gap: 0.75rem; }
.locked-file { display: grid; gap: 0.6rem; margin-top: 1rem; }
.locked-file label { display: grid; gap: 0.4rem; }
.locked-file input {
  max-width: 26rem;
  padding: 0.55rem 0.75rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
}
.error { color: var(--danger); margin: 0; }
.wipe { margin-top: 1.25rem; border-top: 1px solid var(--line); padding-top: 1rem; }
</style>
