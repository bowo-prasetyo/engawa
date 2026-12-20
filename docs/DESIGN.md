# Software Design Document: *Engawa* (縁側): A Quiet Sanctuary for Unhurried Presence

| | |
|---|---|
| **Document version** | 1.3 (solo-only: no connections between visitors; Shared Hours; see [Appendix C](#appendix-c-changes-from-v12)) |
| **Status** | Phases 1–3 live; Phase 4 built (see [PHASE4.md](PHASE4.md)) |
| **License** | MPL-2.0 |
| **Target hosting** | GitHub Pages (static, client-only) |
| **Core stack** | Vue 3 (Composition API), Vue Router (hash mode), Vite, Web Audio API, IndexedDB, Service Worker (PWA) |

---

## 1. Vision & Philosophy

### 1.1 Background & Inspiration

Modern digital platforms rely on attention-extractive mechanics (infinite feeds, follower counts, algorithmic outrage, instant notifications) that deepen isolation (*kodoku*) rather than relieve it.

*Engawa* draws on two complementary traditions:

1. **The Wali Songo's *Dakwah Kultural*:** meeting people where they are with warmth, humility, practical care and gentle storytelling (*Punakawan* wisdom), rather than rigid preaching or institutional pressure.
2. **Traditional Japanese architecture and aesthetics:** the *engawa* is the wooden veranda between the private interior of a home and the garden outside, a low-pressure place where neighbors can sit side by side without the burden of formal hosting. Guided by *Ma* (meaningful empty space) and *Ichi-go ichi-e* (treasuring an unrepeatable encounter), the application puts unhurried human presence ahead of engagement metrics.

These traditions are the project's **inspiration**, described in the README. Inside the app, all content (prompts, greetings, farewells) stays **universal and non-religious**, so that visitors of any background feel equally at home.

### 1.2 Core Design Principles

* **No servers we run, no data we keep.** No accounts, passwords, central database or analytics. Personal reflections never leave the device.
* **No connections between visitors.** Engawa never links one visitor's browser to another's: no chat, no rooms, no presence. Togetherness comes from **shared time** (Shared Hours, §3.3) and from **real communities** (the Commons, §3.5). This keeps visitors safe and keeps Engawa simple enough for a solo, open-source maintainer to run responsibly (§6).
* **Honest presence.** Engawa never pretends others are there. No fake visitor counts, no simulated people. It may say *"others may be breathing with you at this hour"*, because that is true and makes no claim it cannot check.
* **Honest privacy.** We describe exactly what the network can and cannot see (§5).
* **Useful alone.** Every feature works with nobody else online, and offline after the first visit.
* **Unhurried pacing.** No streaks, notifications, badges or reminders that pull people back. Calm typography and slow transitions.
* **Open-source extensibility.** Prompts, translations, crisis resources, the Commons and Shared Hours schedules are static JSON files that contributors extend through pull requests.

---

## 2. System Architecture

Engawa is deployed as static files on GitHub Pages. We operate no servers, and the app makes no network requests except to load its own files. After the first visit, the service worker serves everything from the device, so Engawa works offline.

### 2.1 High-Level Architecture

```
+--------------------------------------------------------------------+
|                         Visitor's web browser                      |
|                                                                    |
|  +--------------------------------------------------------------+  |
|  |          Vue 3 SPA + Vue Router (hash mode), built by Vite    |  |
|  |  Threshold -> Journal / Tea House (Shared Hours) / Commons    |  |
|  +--------------------------------------------------------------+  |
|      |                 |                 |                |        |
|      v                 v                 v                v        |
|  +-----------+  +--------------+  +---------------+  +----------+  |
|  | IndexedDB |  | Web Audio API|  | Device clock  |  | Service  |  |
|  | (journal) |  | (procedural  |  | (Shared Hours |  | Worker   |  |
|  |           |  |  soundscape) |  |  timing)      |  | (offline)|  |
|  +-----------+  +--------------+  +---------------+  +----------+  |
+------------------------------------------|-------------------------+
                                           |  first visit and updates only:
                                           v  the app's own static files
                            +-------------------------------+
                            | GitHub Pages                  |
                            | (keeps ordinary access logs)  |
                            +-------------------------------+
```

### 2.2 Technology Stack

| Concern | Choice | Notes |
|---|---|---|
| UI | Vue 3, Composition API, single-file components | |
| Build | Vite | Output is plain static files. |
| Routing | Vue Router with `createWebHashHistory()` | Works on GitHub Pages without 404 tricks. Routes: `/#/`, `/#/journal`, `/#/teahouse`, `/#/commons`, `/#/support`, `/#/about`. |
| Time | Device clock (`Date.now()`) and `Intl` time zones | Shared Hours stay in step because they are computed from the time, not from messages (§4). |
| Audio | Web Audio API | Procedural rain, chimes, hearth and the hour bell: no audio downloads. Starts only after a user gesture (§3.1). |
| Storage | IndexedDB (via `idb`) | Journal entries; `navigator.storage.persist()` requested (§3.2). Non-sensitive preferences in `localStorage` so they load before first render; session lantern and mood in `sessionStorage`. |
| Offline | Service worker (`vite-plugin-pwa`) | Precaches the whole app, fonts included. |
| Fonts | Self-hosted, subsetted | No font CDN: it would send every visitor's IP to a third party (§8.2). |
| Security | Content Security Policy via `<meta>` | `'self'` only, including `connect-src`: the browser itself refuses any connection to another origin (§6.3). |
| Deploy | GitHub Actions → GitHub Pages | |

---

## 3. Core Features & User Flows

### 3.1 The Threshold (`/#/`): Emotional Check-In

Visitors arrive at a calm entryway with a time-of-day greeting.

* **Session lantern.** The browser creates a temporary lantern, a warm hue and a poetic name (*"Evening Rain"*, *"Quiet Cedar"*), kept in `sessionStorage` and discarded when the tab closes. It is only for the visitor; it is never shown to anyone else.
* **Emotional weather.** The visitor may choose their state:
  * *"Carrying a heavy week"*
  * *"Quietly grateful"*
  * *"Just want to sit in silence"*
  * *"Open to a gentle conversation"*

  The mood stays in this tab and is saved with journal entries written in it. Choosing *"Carrying a heavy week"* brings the "Need support now?" link gently forward. Choosing *"Open to a gentle conversation"* points to the Commons, where real-world gatherings are listed.
* **Path choice.** The **Journal**, the **Tea House** (with its next lit hour shown in the visitor's local time) and the **Commons**.
* **First gesture starts audio.** Browsers allow audio only after user interaction; "Step inside" is that gesture.
* **Always visible:** a small, calm *"Need support now?"* link to the crisis resources page (§6.1).

### 3.2 The Solo Sanctuary & Personal Journal (`/#/journal`)

Engawa's foundation. It works fully offline with nobody else online.

* Private reflections stored only in local IndexedDB, written alongside the ambient soundscape and a daily wisdom card.
* **Export** to JSON and Markdown so visitors own their reflections. **Import** from the JSON export.
* **Persistence:** call `navigator.storage.persist()` on first save. If the browser refuses, show a gentle note recommending regular export.
* **Optional passphrase lock** (Phase 3), for people who share a device. Details in §5.3. A lost passphrase cannot be recovered; the UI states this before the lock is set and asks the visitor to confirm they understand.
* **Delete everything:** one control that wipes all local Engawa data, and only Engawa's. [Tsugite](https://github.com/bowo-prasetyo/tsugite) and [Ishizue](https://github.com/bowo-prasetyo/ishizue) share this origin, so `src/services/clear.js` deletes the `engawa` database and the `engawa:` keys in `localStorage` and `sessionStorage`, never clears either storage wholesale, and never touches another app's database or cache. `tests/isolation.test.js` seeds both neighbors' data and checks it survives.

### 3.3 The Tea House (`/#/teahouse`): Shared Hours

A quiet room for sitting in silence, kept in step with everyone else who visits at the same time, without any connection between them.

**The idea.** At set **lit hours** each evening, everyone who opens the Tea House sees the same slow breathing guide, in the same rhythm, and the same card of the evening, and hears the same bell, because all of it is computed from the clock (§4). Nobody's browser talks to anybody else's. The page says honestly: *"During the lit hour, others may be breathing with you."*

**In the room**
* **The hearth.** A single warm glow that grows and settles with the breath. No orbs, no counts, nothing that suggests who is present.
* **Breathing guide.** A gentle cycle: breathe in for 4 seconds, hold for 2, breathe out for 6 (12 seconds), labeled in words as well as shown. Everyone's cycle starts on the same 12-second boundary of UTC time.
* **Card of the evening.** One wisdom card per lit hour, the same for everyone in that lit hour (§4.2). Visitors may draw another card for themselves.
* **The hour bell.** If sound is on, a soft bowl tone rings at the start of the lit hour and every 20 minutes during it, at the same moment for everyone.
* **Pour a cup.** A small, private ritual: a pouring sound and a ripple, for yourself or for someone you are thinking of. It is not sent anywhere.
* **Soundscape** (§3.6) continues underneath.

**Lit hours**
* Defined in `/data/hours.json` (§7.2), each in its own time zone, and shown in the visitor's local time. Starting schedule, every day:

  | Lit hour | Time | In UTC | For |
  |---|---|---|---|
  | Evening in Japan | 21:00–22:00 Japan time | 12:00–13:00 | Japan |
  | Evening in western Indonesia | 21:00–22:00 WIB | 14:00–15:00 | Indonesia |
  | **World hour** | 20:00–21:00 UTC | 20:00–21:00 | International visitors: evening in the UK, Europe and Africa (London 20:00, Berlin 21:00, Lagos 21:00, Nairobi 23:00) |
  | **Evening in the Americas** | 02:00–03:00 UTC | 02:00–03:00 | The Americas (in winter: New York 21:00, Chicago and Mexico City 20:00, Los Angeles 18:00, São Paulo 23:00; an hour later where daylight saving applies) |

  The World hour and the Americas hour are anchored to UTC rather than a city, so they are neutral, are exact in calendar files, and do not shift with daylight saving. The Americas span several time zones, so no single city's 21:00 suits everyone; 02:00 UTC is evening from the east coast of North America to Brazil, and late afternoon on the Pacific coast. It falls on the previous evening's local date in the Americas (02:00 UTC on Monday is Sunday evening there). The four hours do not overlap.

  Few visitors think in UTC, so these two hours are named by **reference cities** rather than by "UTC": the page shows, for example, *"9:00 PM in New York · 6:00 PM in Los Angeles · 11:00 PM in São Paulo"* and *"8:00 PM in London · 9:00 PM in Lagos · 11:00 PM in Nairobi"*. Each city's time is computed by the browser, so it follows that city's daylight saving (New York reads 10:00 PM in summer) with nothing to maintain.
* Outside lit hours the room is still open, with the same breathing guide, and shows *"The tea house rests. The next lit hour begins at 19:00 your time (21:00 in Japan)."*
* **Add to calendar:** an optional `.ics` file generated in the browser for a chosen lit hour, so visitors can remember it without Engawa sending reminders.

**What it never does:** show other visitors, count them, send or receive anything, or nudge people to come back.

### 3.4 Conversation

Engawa does not host conversation between visitors. Earlier versions designed a connected Tea House and invitation-only "circles"; they are no longer planned for this project because linking visitors together raises legal and safety obligations that a solo, open-source maintainer cannot meet responsibly (§6.4). A summary of those designs is kept in Appendix D for anyone who later revisits them with an organization, legal advice and a safety reviewer behind them.

For visitors who want conversation and company, Engawa points to **real communities** through the Commons (§3.5).

### 3.5 The Neighborhood Commons (`/#/commons`): Bridging to Real Life

A static, community-curated directory, loaded from `/data/commons.json`, of welcoming real-world places: community diners, volunteer cleanups, quiet public gardens, tea gatherings. This is where Engawa sends people who want conversation and company: to real communities, rather than hosting conversation itself (§3.4).

* **Non-commercial, public venues only.** Entries list public meeting places and organizer contact pages, never private addresses or individuals' contacts.
* **Faith communities, by their open door.** Places of worship of any religion may be listed (kind `faith`) through an event open to newcomers of any background, such as an open house or a guided tour. Worship services, religious classes and anything that asks visitors to join or convert are not listed. Engawa's own content stays universal and non-religious (§1.1); the Commons only points to what a community already offers everyone.
* **Child safety.** Places primarily serving children (for example *kodomo shokudo*) are listed only through the organizing body's public page, without schedules showing when children are present. Reviewers check this.
* **No personal contacts, enforced.** The validator accepts only the fields in §7.4 (no address, phone or e-mail fields) and rejects any text that looks like an e-mail address or phone number.
* **Freshness.** Every entry has `last_verified`. Entries not re-verified within 12 months are shown as *"may be out of date"*, and after 18 months are hidden pending review.
* **Honest about safety.** The page says Engawa does not visit or vouch for these places, and suggests meeting in public. It also offers general ways to find company (libraries, the local town office, community gardens) so it is useful even where no place is listed yet.
* **Started empty.** The first entry (Tokyo Camii's guided tour) was added on 2026-12-13. Entries are added only when someone who knows the place suggests it (CONTRIBUTING.md has an issue form and a pull-request checklist). Engawa does not invent or scrape listings.
* **Contribution:** pull request with a template and review checklist (§9.2).

### 3.6 Procedural Soundscape

Synthesized with the Web Audio API: rain on wooden eaves (filtered noise with randomized droplet transients), distant wind chimes (sparse sine/FM partials on a pentatonic scale) and low hearth crackle. Each layer has its own volume. Default volume is low; audio never starts without a user gesture and fades in over several seconds.

---

## 4. Time & Synchronization

Shared Hours keep many visitors in step with no network at all. Everything is a pure function of the current time.

### 4.1 Breathing and Bells

* **Breath phase:** `phase = (Date.now() mod 12000) / 12000`. Inhale for the first third, hold for the next sixth, exhale for the rest. Because every device uses the same UTC epoch, everyone's breath lines up.
* **Bells:** at the start of each lit hour and every 20 minutes after, computed from the lit hour's start in its own time zone.
* **Clock accuracy:** phones and computers set their clocks from the network and are usually within a second of each other; a breathing cycle of 12 seconds hides small differences. If a device's clock is far off, that visitor is simply out of step. Nothing breaks and nothing is claimed.
* **Battery:** animations use `requestAnimationFrame` and stop when the tab is hidden; the timer for bells is recalculated on return rather than kept running.

### 4.2 The Card of the Evening

* Each lit hour has an identifier: its start time in UTC (for example `2026-12-13T12:00Z` for 21:00 in Japan).
* The card is `prompts[hash(identifier) mod prompts.length]`, using the same FNV-1a hash as the daily card, so everyone in that lit hour sees the same card regardless of time zone.
* Outside lit hours the room shows the daily card (§3.2).

### 4.3 Time Zones

* Lit hours are stored with an IANA time zone (`Asia/Tokyo`, `Asia/Jakarta`, or `UTC` for the World hour and the Americas hour) and converted with `Intl.DateTimeFormat`, so daylight-saving changes elsewhere are handled correctly.
* The page always shows times in the visitor's own time zone first, then where the lit hour belongs (*"19:00–20:00 your time · 21:00 in Japan"*). A lit hour anchored to UTC lists its reference cities instead (§7.2).

---

## 5. Privacy Model (What We Can and Cannot Promise)

### 5.1 What stays private

* Journal entries, moods, settings and everything done in the Tea House stay on the device. Nothing is sent anywhere.
* Engawa runs no servers and uses no analytics, cookies or third-party scripts.
* The Content Security Policy allows connections only to Engawa's own site, so even a bug could not send data elsewhere (§6.3).

### 5.2 What others can see

| Who | Can see |
|---|---|
| **GitHub (Pages host)** | Ordinary web server access logs (IP address, time, pages and files requested) when the site's files are loaded: on the first visit and when the app updates. Not what anyone writes or does in the app. |
| **Sites you choose to open** | Links on the Support page and in the Commons open other organizations' websites, which have their own privacy practices. Engawa sends them nothing; `no-referrer` hides which page you came from. |
| **Other visitors** | Nothing. Engawa never connects visitors to each other. |
| **Anyone with your device** | Your journal, unless a passphrase is set and the journal is locked (§5.3). Even then, how many reflections there are and when they were written. |

Engawa cannot protect against software or people that already have access to your device.

### 5.3 The Passphrase Lock

**Threat model.** Someone else who uses the same device and browser, and opens Engawa while the journal is locked. The lock is not meant to resist malware, someone watching the screen while the journal is open, or forensic recovery of the disk.

**Design** (all WebCrypto, no added dependencies):
* **Envelope encryption.** A random 256-bit *journal key* encrypts every entry with AES-GCM (random 96-bit IV per write). The journal key is itself encrypted ("wrapped") with AES-GCM under a key derived from the passphrase with **PBKDF2-HMAC-SHA-256, 600,000 iterations** and a random 128-bit salt. Changing the passphrase re-wraps only the journal key.
* **Wrong passphrases** are detected because the wrapped key fails GCM authentication. Nothing else about the passphrase is stored.
* **Entries** keep their id and dates readable (for sorting and merging); text, mood and card are sealed. The entry id is the GCM additional data, so sealed contents cannot be moved to another entry.
* **Passphrases** are Unicode-normalized (NFC) so the same words typed on different keyboards give the same key. Minimum 8 characters; the UI suggests a few unrelated words.
* **The journal key** is kept in memory as a non-extractable `CryptoKey`, never stored. The journal locks when the tab closes or reloads, on "Lock now", and after 10 minutes with the tab hidden.
* **Atomic changes.** Setting or removing the passphrase encrypts or decrypts every entry first, then writes all entries and the lock record in one IndexedDB transaction, so an interruption leaves either the old state or the new one.
* **Exports.** Plain JSON and Markdown need the journal unlocked and say they are unprotected. A **locked copy** (JSON, `version: 2`) contains the lock record and sealed entries, and can be exported even while locked. Importing it asks for that file's passphrase; the entries are then sealed with this device's key if the journal here is locked, or stored plain if not. Files whose PBKDF2 settings fall outside 1,000–10,000,000 iterations are refused.

**Honest limits.** The app states the first three: entry count and dates are visible; a forgotten passphrase means the reflections are gone; it cannot help while the journal is open or against harmful software. Also: the browser may keep fragments of earlier unencrypted data on disk for a while after the lock is set, and anyone who can run code in the page (for example through a compromised browser extension) can read what the visitor reads.

---

## 6. Safety by Design

The audience includes people who are isolated, distressed or young. Engawa keeps them safe mainly through what it does not do: it never connects visitors to each other, so there is nobody in the app who can contact, pressure or harm them.

### 6.1 Crisis Resources

* A **"Need support now?"** link on every screen opens `/#/support`, which lists crisis and mental-health services for the visitor's locale and language from `/data/support.json`.
* Seed locales: **Japan** (Inochi no Denwa, Yorisoi Hotline), **Indonesia** (the Ministry of Health mental-health line, 119 extension 8), and an international directory for everyone else.
* Each entry has `last_verified` and a source URL. No number is published until a maintainer has checked it against the official source; stale entries fail CI (§9.3).
* Engawa states plainly, on the Threshold, in the Tea House and in the README: **Engawa is not a crisis or counseling service.**

### 6.2 Gentle Content

* **Shared Hours make no claims of presence** beyond the honest *"others may be breathing with you"* (§1.2).
* **No engagement mechanics:** no streaks, reminders, notifications, badges or counts of how often someone visits.
* **Prompts never demand disclosure of trauma** (§9.1), and the card of the evening is drawn from the same reviewed set.
* **Breathing guide:** slow and optional, with a note that visitors can breathe however feels comfortable and stop at any time.

### 6.3 Structural Constraints

* **No connections between visitors**, enforced by the Content Security Policy: `connect-src 'self'`. Adding any networking would require changing the policy, which is visible in review.
* **Automated check:** a browser test records every request the app makes and fails if any goes to another origin.
* **No persistent identifiers.** The lantern lives in one tab; nothing identifies a visitor across visits.
* **No user-generated content leaves the device.**

### 6.4 Legal Position

The maintainers are not lawyers, and this is not legal advice. Engawa is a static website that collects no personal data and lets no visitors communicate. Most of the legal questions identified in v1.2 came from connecting visitors: telecommunications rules, registration of electronic system operators, child-protection rules for communication services, and laws on services that introduce people to strangers (v1.2 §6.6; summarized in Appendix D). Without visitor connections, those questions largely fall away, though this has not been confirmed by a lawyer.

Remaining responsibilities:

* **Accuracy of crisis information**, kept by the six-month verification rule (§9.3).
* **Licenses:** MPL-2.0 for the code; SIL Open Font License 1.1 for the bundled font, shipped with it.
* **GitHub's Terms of Service** for hosting.
* **Commons content:** only organizations' public information, with their public page as the source.

If connected features are ever reconsidered, the v1.2 legal questions apply again and must be answered first.

### 6.5 Review

Before Engawa is shared widely, someone with mental-health experience is asked to read the Support page, the Threshold mood replies and the Shared Hours wording. This is recommended, not a gate on building.

---

## 7. Data Models & Repository Structure

### 7.1 Repository Layout

```text
engawa/
├── index.html
├── vite.config.js                # relative base, CSP, PWA plugin
├── package.json
├── public/
│   ├── icon.svg, favicon.ico, icon-*.png, apple-touch-icon.png  # from `npm run brand`
│   └── data/
│       ├── prompts.json          # wisdom cards (en, ja, id)
│       ├── hours.json            # Shared Hours schedule (Phase 2)
│       ├── commons.json          # community directory (Phase 4)
│       └── support.json          # crisis resources by locale
├── src/
│   ├── main.js, App.vue, router.js
│   ├── styles/sanctuary.css
│   ├── assets/fonts/             # subsetted Shippori Mincho + OFL.txt
│   ├── i18n/                     # UI strings (en, ja, id); pages.js: language addresses
│   ├── composables/              # sound, theme, session, prompts
│   ├── services/
│   │   ├── audio.js              # procedural soundscape (+ hour bell)
│   │   ├── storage.js            # IndexedDB journal
│   │   ├── exporter.js           # JSON / Markdown export and import
│   │   ├── prompts.js            # daily card, card of the evening
│   │   ├── hours.js              # lit hours, breath phase, bells, .ics (Phase 2)
│   │   ├── crypto.js             # journal passphrase (Phase 3)
│   │   ├── lantern.js, settings.js, support.js
│   ├── components/
│   └── views/                    # Threshold, Journal, TeaHouse, Commons, Support, About
├── scripts/
│   ├── validate-data.js          # schema + freshness checks for /data
│   ├── locale-pages.js           # ./ja/, ./id/ pages, hreflang, sitemap, crawler intro (§7.7)
│   ├── helpline-reminder.js      # which helplines are due for a re-check (§9.3)
│   └── subset-fonts.py           # rebuild the font subset
├── tests/
├── docs/DESIGN.md, docs/PHASE1.md
└── .github/                      # workflows (validate, deploy, helpline-reminder), issue forms, labels.json
```

### 7.2 Shared Hours Schedule (`/data/hours.json`)

```json
[
  {
    "id": "americas-evening",
    "timeZone": "UTC",
    "start": "02:00",
    "durationMinutes": 60,
    "days": ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
    "label": { "en": "Evening in the Americas", "ja": "南北アメリカの夜", "id": "Malam di Benua Amerika" },
    "place": { "en": "UTC", "ja": "協定世界時（UTC）", "id": "UTC" },
    "references": [
      { "timeZone": "America/New_York", "name": { "en": "New York", "ja": "ニューヨーク", "id": "New York" } },
      { "timeZone": "America/Los_Angeles", "name": { "en": "Los Angeles", "ja": "ロサンゼルス", "id": "Los Angeles" } },
      { "timeZone": "America/Sao_Paulo", "name": { "en": "São Paulo", "ja": "サンパウロ", "id": "Sao Paulo" } }
    ]
  },
  {
    "id": "jp-evening",
    "timeZone": "Asia/Tokyo",
    "start": "21:00",
    "durationMinutes": 60,
    "days": ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
    "label": { "en": "Evening in Japan", "ja": "日本の夜", "id": "Malam di Jepang" },
    "place": { "en": "Japan", "ja": "日本", "id": "Jepang" }
  },
  {
    "id": "id-evening",
    "timeZone": "Asia/Jakarta",
    "start": "21:00",
    "durationMinutes": 60,
    "days": ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
    "label": { "en": "Evening in western Indonesia", "ja": "インドネシア西部の夜", "id": "Malam di Indonesia bagian barat" },
    "place": { "en": "western Indonesia", "ja": "インドネシア西部", "id": "Indonesia bagian barat" }
  },
  {
    "id": "world",
    "timeZone": "UTC",
    "start": "20:00",
    "durationMinutes": 60,
    "days": ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
    "label": { "en": "World hour", "ja": "世界の時間", "id": "Jam dunia" },
    "place": { "en": "UTC", "ja": "協定世界時（UTC）", "id": "UTC" },
    "references": [
      { "timeZone": "Europe/London", "name": { "en": "London", "ja": "ロンドン", "id": "London" } },
      { "timeZone": "Africa/Lagos", "name": { "en": "Lagos", "ja": "ラゴス", "id": "Lagos" } },
      { "timeZone": "Africa/Nairobi", "name": { "en": "Nairobi", "ja": "ナイロビ", "id": "Nairobi" } }
    ]
  }
]
```

`label` names the lit hour; `place` names where its time belongs, for lines such as *"21:00 in Japan"*. The optional `references` (one to four cities, each an IANA time zone and a name in every language) replace `place` on the page; use them for hours anchored to UTC, which few visitors read easily.

Validation: unique ids, a valid IANA time zone, `HH:MM` start, duration 15–120 minutes, at least one day (each listed once), `label` and `place` in all three languages, valid `references` if present, and no two lit hours overlapping (checked in UTC over a winter and a summer fortnight, so overlaps that only happen during daylight saving are caught).

### 7.3 Wisdom Prompts (`/data/prompts.json`)

```json
[
  {
    "id": "wabi-01",
    "theme": "stillness",
    "text": {
      "en": "When did you last feel completely unhurried, even for five minutes?",
      "ja": "ほんの5分でも、時間を忘れて心が静かになったのはいつですか？",
      "id": "Kapan terakhir kali kamu merasa benar-benar tenang tanpa tergesa-gesa, meski hanya lima menit?"
    }
  }
]
```

### 7.4 Community Directory (`/data/commons.json`)

```json
[
  {
    "id": "jp-tokyo-example-garden",
    "name": { "en": "Example Community Garden", "ja": "例のコミュニティガーデン" },
    "kind": "garden",
    "city": { "en": "Tokyo", "ja": "東京" },
    "country": "JP",
    "url": "https://example.org/",
    "description": { "en": "Open volunteer mornings; newcomers welcome." },
    "languages": ["ja"],
    "schedule": { "en": "First Sunday of the month, morning" },
    "non_commercial": true,
    "serves_children": false,
    "last_verified": "2026-12-01"
  }
]
```

`kind` is one of `garden`, `diner`, `volunteer`, `tea`, `library`, `community-center`, `walk`, `faith`, `other`. Text fields need English and may add Japanese and Indonesian. `languages` and `schedule` are optional; `schedule` is not allowed when `serves_children` is true.

Validation: only the fields above; unique ids; known `kind`; ISO country; https `url`; `name.en`, `city.en` and `description.en` (at most 300 characters); `non_commercial` must be `true`; `serves_children` must be set; no e-mail addresses or phone numbers in any text; `last_verified` a real date, not in the future (warns after 12 months, and after 18 months the app hides the entry).

### 7.5 Crisis Resources (`/data/support.json`)

Only entries with `verified: true` are shown. `phone` is what people read; `dial` holds the digits a tap-to-call link dials. A helpline with several numbers uses `phones`, each with its own label and hours.

```json
[
  {
    "id": "jp-example-line",
    "country": "JP",
    "languages": ["ja"],
    "name": { "en": "Example Helpline", "ja": "例の相談窓口" },
    "contact": {
      "phones": [
        {
          "label": { "en": "Free call", "ja": "フリーダイヤル（無料）", "id": "Panggilan gratis" },
          "phone": "0120-000-000",
          "dial": "0120000000",
          "hours": { "en": "Daily 16:00–21:00", "ja": "毎日16時〜21時", "id": "Setiap hari pukul 16.00–21.00" }
        }
      ],
      "web": "https://example.org/"
    },
    "hours": null,
    "source": "https://example.org/official-page",
    "last_verified": "2026-12-13",
    "verified": true,
    "notes": ""
  }
]
```

A helpline with one number may use `contact.phone` and `contact.dial` directly, with `hours` at the top level.

### 7.6 Journal Entry (IndexedDB, local only)

```json
{ "id": "uuid", "createdAt": 1797142020000, "updatedAt": 1797142020000, "mood": "quietly-grateful", "promptId": "wabi-01", "text": "...", "encrypted": false }
```

With a passphrase lock (§5.3), entries are stored sealed, and the lock record lives in a separate `meta` store (database version 2):

```json
{ "id": "uuid", "createdAt": 1797142020000, "updatedAt": 1797142020000, "encrypted": true, "iv": "base64 (12 bytes)", "data": "base64 AES-GCM ciphertext of {text, mood, promptId}" }

{ "id": "lock", "lock": { "version": 1, "kdf": { "name": "PBKDF2", "hash": "SHA-256", "iterations": 600000, "salt": "base64 (16 bytes)" }, "wrappedKey": { "iv": "base64", "data": "base64" } } }
```

**Read by Tsugite.** Engawa's sibling, [Tsugite](https://github.com/bowo-prasetyo/tsugite), shares this origin and can bring plain reflections in as fragments, read-only and only when the visitor asks. It relies on the database name, the `entries` store, the fields `id`, `createdAt`, `text` and `encrypted`, and the export format above. See [TSUGITE_CONTRACT.md](TSUGITE_CONTRACT.md) before changing any of them; `tests/tsugite-contract.test.js` checks them.

### 7.7 Language Pages and Search

Language is chosen in the browser, so without help a search engine would only ever see English at one address. Each language therefore has its own address, built from the one `index.html` by `scripts/locale-pages.js`:

| Address | Language | `<html>` |
|---|---|---|
| `./` | English, and the `x-default` | `lang="en"` |
| `./ja/` | 日本語 | `lang="ja" data-locale="ja"` |
| `./id/` | Bahasa Indonesia | `lang="id" data-locale="id"` |

- **Same app, localized head.** Every page loads the same scripts. Its `<title>`, meta description and `<noscript>` text come from `meta.title`, `meta.description` and `meta.noscript` in that language's dictionary. Each page has a canonical link, `hreflang` links to the others plus `x-default`, and Open Graph tags for link previews (`og:locale`, and the image `docs/brand/social-preview.png`, copied into the build but kept out of the offline cache).
- **Which language shows.** A language page always shows its language, because that is what the search result or shared link promised; visiting it does not change the saved choice. The root keeps the saved choice, then the browser's languages, as before. Choosing a language in the header moves the address to that language's page in place (`history.replaceState`, no reload), keeping the hash route, so a reload, bookmark or shared link keeps the language. Back and Forward follow the address.
- **Paths.** The language pages sit one folder down, so their relative paths are rewritten to `../`. Data files are fetched from the app root (`dataUrl()` in `src/i18n/pages.js`), and the service worker is registered from `src/main.js` at the app root with the root as its scope, so all three pages work offline.
- **Text before the app starts.** The app draws everything in the browser, and not every crawler runs JavaScript (Bing, Naver and link-preview and AI crawlers often do not). So each page also carries a short introduction inside `<div id="app">`: `meta.title` as the one `<h1>`, the About page's first two paragraphs and privacy list, and the links below, all from that language's dictionary (`PRERENDER` in `scripts/locale-pages.js`). Visitors without JavaScript read it too. The app replaces it when it starts. It is plain HTML, with no inline script or style for the security policy to block.
- **Links crawlers can follow.** The header's language switcher is a `<select>` and the views are hash routes, so neither gives a crawler a link to follow. The introduction above and the footer of every view (`SiteFooter.vue`) carry plain `<a href>` links to each language's page (with `hreflang`) and to the sibling apps, in the page's language. A plain click on a language link switches in place, as the header does. Below them is a link to Instruments, the page of all Bowo Prasetyo's apps, also in the page's language (`/projects/id/`, `/projects/ja/`, else `/projects/`), with no tracking or query parameters.
- **Sitemap.** `sitemap.xml` lists the three pages with their alternates. Absolute URLs come from `package.json` `homepage`; a fork sets its own there or in `ENGAWA_SITE_URL` at build time. With neither, the absolute tags and the sitemap are left out and the pages still work.
- **robots.txt.** Crawlers read `robots.txt` only at the root of a host, so a file inside a project site (`…github.io/engawa/robots.txt`) would be ignored. The sitemap is submitted directly instead, e.g. in Google Search Console or Bing Webmaster Tools. Without a `robots.txt`, everything may be crawled, which is what Engawa wants.
- **Not yet.** Routes after the `#` (`#/teahouse`, `#/commons`) are not separate pages to a search engine; only the threshold of each language is indexed. Separate pages per route would need prerendering and history-mode routing, which is a larger change (see §11).

---

## 8. Visual, Aesthetic & Accessibility Direction

### 8.1 Visual

* **Palette:** warm *washi* off-white (`#F7F4EB`) for day; deep *sumi* charcoal (`#1A1B1E`) with lantern amber (*andon*, `#E09F5A`) for night. By day the accent is *soga* brown (`#8C5320`), amber deepened for AA contrast; *koke* moss marks the garden (the Commons). Follows `prefers-color-scheme` with a manual toggle. All text pairs meet WCAG AA on both backgrounds.
* **Identity:** the mark is the corner of a house seen from the garden (an eave, lit shoji for the inner room, the veranda's post and floor), with *ma* between them and no circles, so it cannot be mistaken for a national flag. Logo, palette, favicon and icons are specified in [BRAND.md](BRAND.md).
* **Motion:** slow cubic-bezier transitions (800–1500 ms) evoking lantern light and breathing; no pop-ups or red badges.

### 8.2 Typography

* Serif/sans pairing for Japanese, Latin and Indonesian (for example *Shippori Mincho* or *Noto Serif JP* for headings with a system sans for body), line height 1.8, wide margins.
* **Fonts are self-hosted and subsetted** (Japanese fonts are several MB in full). Fallback to system fonts while loading (`font-display: swap`). No requests to Google Fonts or other font CDNs.

### 8.3 Accessibility

* `prefers-reduced-motion`: replace pulsing, ripples and fades with static states or simple opacity changes.
* All controls keyboard-reachable with visible focus; the canvas has a live-region text alternative.
* Audio is never required to understand anything; every sound has a visual counterpart.
* Language set on `<html lang>` and per element where mixed.
* WCAG 2.2 AA as the target.

---

## 9. Contribution & Data Governance

### 9.1 Content Principles

Prompts and greetings are universal and non-religious. Prompts must be gentle, open-ended and never demand disclosure of trauma.

### 9.2 Pull Request Templates & Review Checklists

The checklists below are in `.github/PULL_REQUEST_TEMPLATE.md`; issue forms for suggesting a place, translations and helplines are in `.github/ISSUE_TEMPLATE/`; `CONTRIBUTING.md` and `docs/TRANSLATING.md` explain each kind of contribution.


* **Prompts / translations:** all three languages present or explicitly marked pending; reviewed by a fluent speaker.
* **Shared Hours:** a time that suits the region's evening; labels in all three languages.
* **Commons:** public, non-commercial venue; organizer's public page as source; no private addresses or individuals' contacts; child-serving venues follow §3.5; `last_verified` set.
* **Support resources:** official source URL; every number checked against it; `last_verified` set. Reviewed by the maintainer, and by a second person whenever one is available.

### 9.3 Automated Validation

`scripts/validate-data.js` runs in CI: JSON schema checks, required languages, URL format, digits-only dial numbers, and freshness (support entries older than 6 months fail the build; commons entries older than 12 months warn). It also checks `hours.json` (§7.2) and the commons rules (§7.4). Tests check that every UI string, card, helpline name, lit-hour label and place name is covered by the font subset.

Because a stale helpline blocks every deploy, a weekly workflow (`.github/workflows/helpline-reminder.yml`, using `scripts/helpline-reminder.js`) opens a "Re-check helplines" issue, labelled `support`, as soon as any verified helpline is within 30 days of its six-month deadline. The issue lists each helpline with its deadline and official source; only one is open at a time. GitHub turns scheduled workflows off after 60 days without repository activity, so the maintainer also keeps a personal reminder.

The issue forms label new issues `commons`, `translation` or `support`. The labels are defined in `.github/labels.json`, in the brand palette (Koke, Andon, Bengara), and a test checks that every label a form uses is defined there.

---

## 10. Implementation Roadmap

Each phase is releasable on its own and ships only when its exit criteria are met.

### Phase 1 — Solo Sanctuary & Offline Mode ✅ (live)
* Threshold, journal with export/import, wisdom cards, procedural soundscape, Support and About pages, English/Japanese/Indonesian, day/night themes, offline use, strict CSP, CI and Pages deployment. Details in [PHASE1.md](PHASE1.md).

### Phase 2 — The Tea House: Shared Hours ✅ (built)
* Details in [PHASE2.md](PHASE2.md).
* `hours.json` with validation; `hours.js` for lit hours, breath phase, bells, card of the evening and `.ics` export.
* Tea House view: hearth glow, breathing guide with words, card of the evening, private "pour a cup", hour bell in the soundscape.
* Threshold shows the next lit hour; remove the "veranda" and "later season" wording from the app; the "conversation" mood points to the Commons (or, until it exists, says so gently).
* Accessibility: the breathing guide works with reduced motion (text and gentle opacity instead of scaling) and with screen readers (phase announced only when the visitor turns that on).
* **Exit criteria:** two browsers in different time zones show the same breath phase and card during a lit hour (automated test with a fixed clock); daylight-saving and day-boundary cases covered by unit tests; no requests to other origins (automated); offline works; accessibility checks pass.

### Phase 3 — Journal Passphrase ✅ (built)
* Details in [PHASE3.md](PHASE3.md); design in §5.3.
* Optional AES-GCM encryption of journal entries with a key derived from a passphrase (PBKDF2 via WebCrypto); clear warning that a lost passphrase cannot be recovered; export of encrypted and decrypted forms.

### Phase 4 — Commons & Localization ✅ (built)
* Details in [PHASE4.md](PHASE4.md).
* Commons directory with freshness handling and child-safety rules; first entries contributed by people who know the places.
* Contribution templates, review checklists, translator guide.

### Not planned
* **Any connection between visitors**: chat, rooms, presence, connected Tea House, circles. See §3.4 and §6.4. Reconsidering it would need an organization, legal advice and an independent safety reviewer first.

---

## 11. Open Questions

1. **More lit hours:** the schedule covers Japan, western Indonesia, the World hour and the Americas (§3.3). Should central and eastern Indonesia, Oceania, or a morning hour be added later?
2. **Translation reviewers:** resolved. The maintainer, who is fluent in Japanese and Indonesian, reviewed both translations on 2026-12-13 (see [TRANSLATING.md](TRANSLATING.md)). A second, independent reviewer is still welcome, and future changes to the text need review in context.
3. **Support data:** who re-checks crisis resources every six months? The maintainer for now; a weekly workflow opens a `support` issue 30 days before each deadline (§9.3).
4. **Commons:** the first entry, Tokyo Camii's guided tour, was added on 2026-12-13 and checked by the maintainer. Which places should follow, especially in Indonesia, and who can vouch for them?
5. **Wording review:** who with mental-health experience could read the support and Shared Hours wording before Engawa is shared widely (§6.5)?
6. **Search for each view:** only the threshold of each language is indexed (§7.7). Should the tea house, commons and other views become separate, prerendered pages? That means history-mode routing with a `404.html` fallback on GitHub Pages, and care for existing `#/` bookmarks and the offline cache.

---

## Appendix A: Changes from v1.0

*Section numbers in this table refer to v1.1 of the document (see git history).*

| Area | v1.0 | v1.1 |
|---|---|---|
| Privacy claims | "Handshakes only, no logs"; implied anti-stalking | Honest model (§5): peers see IP addresses; third-party relays may log; optional TURN relay-only mode |
| Encryption claim | "End-to-end encrypted" | DTLS in transit; lobbies effectively public; private rooms use random per-pair secrets |
| Safety | Keyword filter, exit button | Crisis resources on every screen, 18+ Veranda gate, local block/mute/hide, blur-not-delete shield, distress never blocked, plain-text only, rate limits, CSP |
| Matchmaking | Unspecified | Deterministic pairing protocol with confirm and timeouts (§4.2) |
| Low-population | Unaddressed | Honest empty states, solo fallback, gathering hours |
| Connection failures | Unaddressed | Calm failure state; TURN optional |
| Tea House scale | Unbounded mesh | Tables of ≤ 12 |
| Build | CDN or Vite | Vite decided |
| Fonts | Google-hosted implied | Self-hosted and subsetted (no third-party requests) |
| Offline | Implied | Service worker (PWA) |
| Journal | IndexedDB + export | Plus import, `storage.persist()`, delete-all, optional passphrase |
| Commons | Curated JSON | Plus `last_verified`, freshness rules, child-safety rules, review checklist |
| Accessibility | Not covered | Reduced motion, contrast, keyboard, canvas text alternative, WCAG 2.2 AA |
| Religious framing | Inspiration in-app | Inspiration in README; in-app content universal |
| Roadmap | Four phases | Phases with exit criteria; Veranda gated on safety work and TURN decision |

## Appendix B: Changes from v1.1

*Section numbers in this table refer to v1.2 of the document (see git history).*

| Area | v1.1 | v1.2 |
|---|---|---|
| Conversation | Open 1-on-1 Veranda pairing anonymous strangers | **Removed.** Circle Veranda: invitation-only groups of up to 8 with a known keeper present, no private messages (§3.4) |
| Principles | "Safety before reach" | Adds "Trust comes from real communities": no stranger matching (§1.2) |
| Mood | Used to suggest a path | Never sent to anyone, never used for matching or seating (§3.1, §6) |
| Tea House | Gestures, rate limit, tables of 12 | Plus anonymous orbs, app-assigned tables that can't be shared, disconnect on invalid messages, receiver-enforced limits, mute, unannounced leaving, its own disclosure (§3.3, §6.2) |
| P2P | Public lobby and pairing protocol | Tea House tables; circle rooms with keeper-signed sittings and controls (§4) |
| Privacy model | Veranda peers | Separate rows for Tea House and circles; separate disclosures (§5) |
| Safety | Local controls and text shield for 1-on-1 chat | Rationale for no stranger chat; Tea House and circle safeguards; keeper guide (§6) |
| Legal | Not covered | Questions for legal advice in Japan and Indonesia, by phase (§6.6) |
| Review | Safety review before Phase 3 exit | Independent safety review **before** Phase 3 code, and before Tea House launch (§6.7) |
| Commons | Places | Plus listed circles with keeper key fingerprints (§3.5) |
| Roadmap | Phase 3: 20-minute Veranda | Phase 3: Circle Veranda pilot with prerequisites; Phase 3b card exchange; "Not planned" section (§10) |
| Open questions | Five | Eight, ordered by phase (§11) |

## Appendix C: Changes from v1.2

| Area | v1.2 | v1.3 |
|---|---|---|
| Scope | Connected Tea House (Phase 2) and Circle Veranda (Phase 3) | **No connections between visitors.** Both moved to Appendix D as deferred designs |
| Principles | "Trust comes from real communities" | "No connections between visitors" and "Honest presence" (§1.2) |
| Tea House | Gesture-only rooms over WebRTC | **Shared Hours:** clock-synchronized breathing guide, bell and card of the evening; no network. Lit hours: 21:00 Japan, 21:00 western Indonesia and a 20:00 UTC World hour for international visitors (§3.3, §4) |
| Architecture | WebRTC, Trystero, Nostr relays, optional TURN | Static files only; CSP `connect-src 'self'` (§2, §6.3) |
| Privacy model | Peers and relays could see IP addresses | Only GitHub Pages access logs; no other parties (§5) |
| Safety | Tea House and circle safeguards, text shield, keeper tools | Safety through having no visitor connections; gentle content rules (§6) |
| Legal | Table of questions for legal advice | Short legal position: static site, no data, no visitor communication (§6.4) |
| Data | P2P message schemas | `hours.json` schema (§7.2) |
| Roadmap | Phase 2 Tea House, Phase 3 circles pilot | Phase 2 Shared Hours, Phase 3 journal passphrase, Phase 4 Commons (§10) |
| Review | Independent safety review gating Phase 3 | Recommended wording review before wide sharing (§6.5) |
| Reviews of contributed data | Two-maintainer review | Maintainer review, plus a second person when available (solo project) |

## Appendix D: Deferred Designs for Connected Features

Versions 1.1 and 1.2 designed features that connect visitors. They are **not planned** (§3.4, §6.4) and are summarized here only so the thinking is not lost. The full text is in [v1.2 of this document](https://github.com/bowo-prasetyo/engawa/blob/26f912d/docs/DESIGN.md).

* **Connected Tea House:** gesture-only rooms of up to 12 over WebRTC (Trystero with Nostr signaling), with anonymous orbs, app-assigned tables, disconnection on any non-gesture message and receiver-enforced rate limits.
* **Circle Veranda:** invitation-only groups of up to 8 inside real-world organizations, hosted by a known keeper whose presence and controls are enforced by ECDSA signatures; no private messages; trust through Commons listings.
* **Why they were set aside:** connecting visitors exposes their IP addresses to each other, cannot be moderated without servers and staff, and raises legal questions in Japan (出会い系サイト規制法, 電気通信事業法) and Indonesia (PSE registration, PP 17/2025 on child protection), as well as personal-data questions. Each needs legal advice, an independent safety review and an organization able to take responsibility.
* **Open 1-on-1 chat between strangers** was rejected outright in v1.2 for safety reasons.
