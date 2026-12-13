# Phase 1 Implementation Notes: Solo Sanctuary & Offline Mode

This note records how Phase 1 of [DESIGN.md](DESIGN.md) is built and where it deliberately differs from, or adds detail to, the design.

## Scope

Included, per DESIGN.md §10 Phase 1:

| Item | Where |
|---|---|
| Vite + Vue 3 + Vue Router (hash mode) | `vite.config.js`, `src/main.js`, `src/router.js` |
| Washi / sumi theme, follows the device or a manual choice | `src/styles/sanctuary.css`, `src/composables/useTheme.js` |
| Self-hosted, subsetted serif font | `scripts/subset-fonts.py`, `src/assets/fonts/` |
| Reduced-motion support | `sanctuary.css` (`prefers-reduced-motion`) |
| UI in English, Japanese and Indonesian | `src/i18n/` |
| Threshold: greeting, session lantern, mood check-in, audio unlock | `src/views/ThresholdView.vue`, `src/services/lantern.js` |
| Procedural soundscape (rain, wind chimes, hearth) | `src/services/audio.js`, `src/components/SoundscapePanel.vue` |
| Journal in IndexedDB with export (JSON, Markdown), import, `storage.persist()`, delete-all | `src/views/JournalView.vue`, `src/services/storage.js`, `src/services/exporter.js` |
| Daily wisdom card | `public/data/prompts.json`, `src/services/prompts.js`, `src/components/WisdomCard.vue` |
| Support page and "Need support now?" link on every screen | `src/views/SupportView.vue`, `public/data/support.json` |
| About page with the privacy model | `src/views/AboutView.vue` |
| Offline use (service worker) | `vite-plugin-pwa` in `vite.config.js` |
| Data validation, tests, build and deploy in CI | `scripts/validate-data.js`, `tests/`, `.github/workflows/` |

Not included: the journal passphrase (Phase 1b at the time; Phase 3 since design v1.3) and anything peer-to-peer. On the Threshold the Tea House and Veranda appear as "opening in a later season" and cannot be selected. Design v1.3 dropped all connections between visitors; Phase 2 replaces this wording.

## Decisions

### Settings live in localStorage, not IndexedDB
Language, theme and sound levels must be known before the first render, and IndexedDB is asynchronous. They are not sensitive, so they go in `localStorage` under the `engawa:` prefix. Journal entries stay in IndexedDB. "Delete everything" clears both, plus `sessionStorage`.

### Session lantern and mood live in sessionStorage
They disappear when the tab closes, as DESIGN.md §3.1 describes. The lantern stores word indexes rather than text, so its name follows the chosen language ("Evening Rain", 夕べの雨, "Hujan Senja").

### Fonts: one custom subset instead of a font package
Shippori Mincho is used only for Engawa's own fixed text: headings, greetings, lantern names and cards. Journal writing uses the system font. `npm run fonts` downloads the full font from a pinned commit of `google/fonts`, keeps only the characters that appear in `src/i18n/*.js` and `public/data/prompts.json`, and writes two WOFF2 files (about 68 KB each). This replaced a font package whose CSS alone was 121 KB gzipped.

`tests/fonts.test.js` fails if a UI string or prompt uses a character missing from the subset, with a message to run `npm run fonts` (this needs Python with `fonttools` and `brotli`). The font license is shipped in `src/assets/fonts/OFL.txt`.

### Content Security Policy
The production build adds a `<meta>` CSP that allows only this site (`'self'`) for scripts, styles, fonts, images and connections, with no inline scripts. It is added only at build time because the Vite dev server injects inline styles. The service worker is registered from an external `registerSW.js` for the same reason.

### Relative base path
`base: './'` with hash routing lets the same build run at `https://<user>.github.io/engawa/`, at a custom domain, or from `npm run preview` without configuration.

### Audio
All sound is synthesized: looping pink-noise buffers with droplet transients for rain (two loops of different lengths so the repetition is hard to hear), brown noise with crackles for the hearth, and bell-like sine partials on a pentatonic scale for chimes, struck every 4–14 seconds. Loops are crossfaded at the seam to avoid clicks. Audio starts only from a click ("Step inside" or "Begin sounds"), fades in over 4 seconds, and suspends the audio context when stopped.

### Journal import
Imports merge by entry id. A new id is added. An existing id is replaced only when the imported copy has a later `updatedAt`. Entries that fail validation are skipped. Unknown fields are dropped.

### Support resources
`support.json` contains candidate entries with `verified: false`. The app shows only verified entries, so for now the Support page shows the emergency-number guidance and a note that helplines are being checked. `npm run validate:data` lists unverified entries as warnings. It fails the build if a verified entry lacks a contact, an https source or a `last_verified` date, or if that date is more than 183 days old.

## Exit criteria (DESIGN.md §10)

| Criterion | How it was checked |
|---|---|
| Works fully offline after first visit | Browser test: load, go offline, reload `#/journal`. Entries, cards and fonts all load from the service worker cache. |
| No third-party network requests | Browser test recorded every request across all pages: only this site's origin. |
| Accessibility | Lighthouse is not available in the build environment. The axe-core WCAG 2.2 AA rules pass on the Threshold, Journal (with the sound panel open) and Support pages, in day and night themes, in English and Japanese, with and without reduced motion. Run Lighthouse before release. |

## Development

```bash
npm install
npm run dev            # local server with hot reload
npm run check          # data validation, unit tests and production build
npm run preview        # serve the production build
npm run fonts          # rebuild font subsets after changing strings or prompts
```

## Before release

1. **Crisis lines:** a maintainer checks each entry in `public/data/support.json` against its official source, fills in contacts, `source` and `last_verified`, and sets `verified: true`. *Done 2026-12-13; re-check every six months.*
2. **Translations:** a fluent speaker reviews the Japanese and Indonesian strings and prompts. *Done 2026-12-13 by the maintainer, who is fluent in both (see [TRANSLATING.md](TRANSLATING.md)).*
3. **GitHub Pages:** in the repository settings, under Pages, set the source to "GitHub Actions". The deploy workflow runs on every push to `main`. *Done; the site is live.*
