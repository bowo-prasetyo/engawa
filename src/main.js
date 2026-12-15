import { createApp } from 'vue'
import './styles/sanctuary.css'
import App from './App.vue'
import { createAppRouter } from './router.js'
import { applyDocumentLang } from './i18n/index.js'
import { appRoot, pageLocale } from './i18n/pages.js'
import { watchForUpdates } from './services/updates.js'
import { useSoundscape } from './composables/useSoundscape.js'
import { useJournalLock } from './composables/useJournalLock.js'

applyDocumentLang()
createApp(App).use(createAppRouter()).mount('#app')

// Offline support. The service worker lives at the app root and covers every
// language's page, including ./ja/ and ./id/, which are one folder down.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => {
    const root = appRoot(location.href, pageLocale())
    const registration = navigator.serviceWorker.register(new URL('sw.js', root), { scope: root.pathname })
    registration.catch(() => {}) // Engawa still works online without the worker.
    // Start watching before the new worker can take over. A reload would stop
    // the sound and lock an unlocked journal, so those wait for the visitor.
    const sound = useSoundscape()
    const journal = useJournalLock()
    watchForUpdates({ registration, busy: () => sound.state.playing || journal.state.status === 'unlocked' })
  })
}
