# Phase 3 Implementation Notes: Journal Passphrase

This note records how Phase 3 of [DESIGN.md](DESIGN.md) is built. The design itself, including the threat model and limits, is in DESIGN.md §5.3.

## Scope

| Item | Where |
|---|---|
| Key derivation, key wrapping, sealing entries (WebCrypto only) | `src/services/crypto.js` |
| Lock record in IndexedDB (`meta` store, database version 2); set, unlock, change, remove; sealed reads and writes | `src/services/storage.js` |
| Locked export (`version: 2`) and import of it | `src/services/exporter.js`, `openSealedExport` in `storage.js` |
| Key kept in memory only; auto-lock after 10 minutes hidden | `src/composables/useJournalLock.js` |
| Lock panel and unlock screen | `src/components/JournalLock.vue`, `src/views/JournalView.vue` |
| Text in English, Japanese and Indonesian; About page privacy note | `src/i18n/*.js` |
| Tests | `tests/lock.test.js` (crypto, storage, export, upgrade from version 1) |

No new dependencies.

## Decisions

### PBKDF2, not Argon2
Argon2id resists GPU guessing better, but browsers have no built-in Argon2, so it would need a WebAssembly library: a new dependency and a `wasm-unsafe-eval` exception in the Content Security Policy. PBKDF2-HMAC-SHA-256 at 600,000 iterations is built into WebCrypto and is the current OWASP recommendation. The lock record stores the algorithm and iteration count, so a later version can raise the count or switch algorithms when the passphrase is next changed.

### Envelope encryption
A random journal key encrypts the entries; only that key is encrypted with the passphrase. Changing the passphrase therefore rewrites one small record instead of every entry, and a wrong passphrase is detected without storing anything derived from it beyond the wrapped key.

### What stays readable
Each sealed entry keeps `id`, `createdAt` and `updatedAt` in the clear. Without them the journal could not be listed in order while locked or merged on import, and hiding them would need a single encrypted blob for the whole journal, which makes every save rewrite everything. The UI says plainly that counts and dates are visible.

### Transactions and WebCrypto
An IndexedDB transaction closes as soon as the code awaits something that is not IndexedDB, such as a WebCrypto call. So every operation that changes many records (set or remove the passphrase, import) does all its encryption or decryption first, then writes in one transaction. An interrupted lock or unlock leaves the old state intact.

### Where the key lives
The unlocked journal key is a non-extractable `CryptoKey` in a module variable: not in Vue state, not in any storage. Reloading the page, closing the tab, "Lock now", or ten minutes with the tab hidden all drop it. The hidden-tab check uses both a timer and the clock on return, because background timers are throttled. An unsaved draft stays in memory while locked and comes back on unlock; it is never written anywhere.

### Locked exports
A locked export carries its own lock record, so it can be opened on another device with the passphrase that was in use when it was exported. Importing it decrypts with the file's passphrase and then follows the device's own state: sealed with this device's key if the journal here is locked, plain otherwise. A file whose PBKDF2 settings are outside 1,000 to 10,000,000 iterations is refused, so a crafted file cannot freeze the page.

### Passphrase rules
At least 8 characters (counted as Unicode characters, so 8 kanji count as 8), normalized to NFC. There is no strength meter: a meter needs a large word list, and the hint ("a few unrelated words") gives most of the benefit. Setting a passphrase requires typing it twice and ticking "I understand that a forgotten passphrase cannot be recovered".

## How it was checked

* `npm run check`: data validation, 61 unit tests, production build. New tests cover:
  * wrong passphrases and Unicode normalization
  * a key that cannot be exported
  * ciphertext bound to its entry id, with a fresh IV on every write
  * re-wrapping under a new passphrase
  * rejecting malformed or hostile lock records
  * sealed add, edit and import
  * change and remove
  * the locked export round trip
  * upgrading a version 1 database
* A Playwright walkthrough on the production build with the real 600,000 iterations (about 0.2 s per unlock in headless Chromium):
  * write two entries, set a passphrase, and confirm IndexedDB holds no plaintext
  * export a locked copy and confirm it holds no plaintext
  * lock and confirm nothing is shown; a wrong passphrase gives an error and the right one unlocks
  * reload and confirm the journal is locked again; an edit while unlocked is stored sealed
  * change the passphrase, then remove it, and confirm the plaintext comes back
  * delete everything, then re-import the locked copy (wrong passphrase, then right)
  * axe found no violations on every lock screen, there were no console errors, and no requests went to other origins
