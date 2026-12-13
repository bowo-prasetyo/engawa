# Software Design Document: *Engawa* (縁側): A Decentralized Sanctuary for Deep Presence

| | |
|---|---|
| **Document version** | 1.1 (revised after design review; see [Appendix A](#appendix-a-changes-from-v10)) |
| **Status** | Draft for review |
| **License** | MPL-2.0 |
| **Target hosting** | GitHub Pages (static, client-only) |
| **Core stack** | Vue 3 (Composition API), Vue Router (hash mode), Vite, WebRTC via Trystero (Nostr signaling), Web Audio API, IndexedDB, Service Worker (PWA) |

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
* **Honest privacy.** We describe exactly what the network can and cannot see (§5). We never claim more protection than the architecture provides.
* **Safety before reach.** The intended audience includes vulnerable people. Features that connect strangers ship only once their safety measures (§6) are in place.
* **Useful alone.** The app must be worthwhile with zero other people online.
* **Unhurried pacing.** Intentional pauses, finite sessions and calm typography replace rapid-fire messaging.
* **Low-pressure co-presence.** Nobody is forced to perform socially. Shared silence is as meaningful as conversation.
* **Open-source extensibility.** Prompts, translations, crisis resources and the community directory are static JSON files that contributors extend through pull requests.

---

## 2. System Architecture

Engawa is deployed as static files on GitHub Pages. We operate no servers. Peer discovery uses public third-party Nostr relays for WebRTC signaling only; after that, peers talk directly to each other (or through an optional TURN relay, §5.3).

### 2.1 High-Level Architecture

```
+--------------------------------------------------------------------+
|                         User's web browser                         |
|                                                                    |
|  +--------------------------------------------------------------+  |
|  |          Vue 3 SPA + Vue Router (hash mode), built by Vite    |  |
|  |  Threshold -> Journal / Tea House / Veranda / Commons         |  |
|  +--------------------------------------------------------------+  |
|      |                 |                 |                |        |
|      v                 v                 v                v        |
|  +-----------+  +--------------+  +---------------+  +----------+  |
|  | IndexedDB |  | Web Audio API|  | P2P service   |  | Service  |  |
|  | (journal, |  | (procedural  |  | (Trystero,    |  | Worker   |  |
|  |  settings)|  |  soundscape) |  |  pairing,     |  | (offline |  |
|  +-----------+  +--------------+  |  safety layer)|  |  cache)  |  |
|                                   +---------------+  +----------+  |
+-------------------------------------------|------------------------+
                                            |
              (1) signaling: encrypted SDP  |   (2) media/data: DTLS-encrypted
                  offers/answers            |       WebRTC data channel
                                            v
     +-------------------------------+     +-------------------------------+
     | Public Nostr relays           |     | Other peer's browser          |
     | (third-party operated; may    |     | (direct, or via optional TURN |
     |  log metadata such as IPs)    |     |  relay to hide IP addresses)  |
     +-------------------------------+     +-------------------------------+
```

### 2.2 Technology Stack

| Concern | Choice | Notes |
|---|---|---|
| UI | Vue 3, Composition API, single-file components | |
| Build | **Vite** | Decided: modules, SFCs, font subsetting and the PWA plugin all need a build step. Output is plain static files. |
| Routing | Vue Router with `createWebHashHistory()` | Works on GitHub Pages without 404 tricks. Routes: `/#/`, `/#/journal`, `/#/teahouse`, `/#/veranda`, `/#/commons`, `/#/about`. |
| P2P | Trystero (Nostr strategy) | Signaling only; SDP encrypted with a per-room password (§5.2). |
| Audio | Web Audio API | Procedural rain, chimes and hearth: no audio downloads. Starts only after a user gesture (§3.1). |
| Storage | IndexedDB (via `idb`) | Journal entries; `navigator.storage.persist()` requested (§3.2). Non-sensitive preferences in `localStorage` so they load before first render; session lantern and mood in `sessionStorage`. |
| Offline | Service worker (`vite-plugin-pwa`) | Phase 1 "offline mode" depends on this. |
| Fonts | **Self-hosted, subsetted** | No Google Fonts CDN: it would send every visitor's IP to a third party (§8.2). |
| Deploy | GitHub Actions → GitHub Pages | |

---

## 3. Core Features & User Flows

### 3.1 The Threshold (`/#/`): Emotional Check-In

Visitors arrive at a calm entryway with a seasonal greeting and an honest view of the sanctuary's current state (for example, *"The veranda is quiet right now"*).

* **Ephemeral identity.** The browser creates a temporary *session lantern*: a warm hue and a poetic alias (*"Evening Rain"*, *"Quiet Cedar"*), kept in `sessionStorage` and discarded when the tab closes.
* **Emotional weather.** The visitor chooses their state:
  * *"Carrying a heavy week"*
  * *"Quietly grateful"*
  * *"Just want to sit in silence with someone"*
  * *"Open to a gentle conversation"*
* **Path choice.** Based on the mood and on who is around, Engawa suggests the **Journal** (always available), the **Silent Tea House** or the **1-on-1 Veranda**. When nobody else is present, it says so plainly and offers the solo space instead of an empty room.
* **First gesture starts audio.** Browsers allow audio only after user interaction. The "step inside" action on the Threshold is that gesture, and it initializes the `AudioContext`.
* **Always visible:** a small, calm *"Need support now?"* link to the crisis resources page (§6.1).

### 3.2 The Solo Sanctuary & Personal Journal (`/#/journal`)

Engawa's foundation. It works fully offline with nobody else online.

* Private reflections stored only in local IndexedDB, written alongside the ambient soundscape and a daily wisdom card.
* **Export** to JSON and Markdown so visitors own their reflections. **Import** from the JSON export.
* **Persistence:** call `navigator.storage.persist()` on first save. If the browser refuses, show a gentle note recommending regular export.
* **Optional passphrase lock** (later in Phase 1 or Phase 2): entries encrypted with AES-GCM using a key derived from the passphrase (PBKDF2 or Argon2 via WebCrypto/WASM), for people who share a device. A lost passphrase cannot be recovered; the UI states this clearly.
* **Delete everything:** one control that wipes all local Engawa data.

### 3.3 The Silent Tea House (`/#/teahouse`): Ambient Co-Presence

For visitors who feel isolated, socially exhausted or hesitant to speak.

* **Visual hearth.** A minimal canvas of softly pulsing light orbs, one per connected person. A text alternative announces, for example, *"Four others are sitting with you"* to screen readers.
* **No speech.** There is no text box. The only interactions are gestures from a fixed set:
  * *Pouring tea*: a gentle ripple and warm chime for everyone present.
  * *Deep breath*: a shared, slow breathing guide.
* **Gesture rate limit.** Each peer may send at most one gesture every few seconds. Incoming floods are dropped locally.
* **Rooms are "tables."** Every visitor connects to every other one (full mesh), which degrades past roughly 20–30 people. A table holds at most **12** people; when one is full, newcomers are seated at a new table.
* **Gathering hours.** Besides being open at any time, the Tea House advertises a few **lit hours** (for example 21:00–23:00 JST and 20:00–22:00 WIB) so the few early users have a real chance of finding each other.
* **Procedural soundscape** (§3.6).

Because it carries no free text, the Tea House is low-risk and ships before the Veranda.

### 3.4 The 1-on-1 Veranda (`/#/veranda`): Unhurried Dialogue

Pairs two consenting adults for a short, ephemeral text conversation. **Gated on the safety work in §6 and the relay decision in §5.3.**

* **Entry requirements:** an 18+ age confirmation, acceptance of short community guidelines, and the privacy disclosure (§5.4). All three are re-shown each browser session, not remembered forever.
* **The 20-minute horizon (*Ichi-go ichi-e*).** A visual incense stick or fading twilight bar, not a numeric countdown. When it burns out, the channel closes. The timer is enforced by each client: it is a shared agreement, not a security boundary.
* **Calm cadence.** No typing indicators, read receipts, emoji or stickers. Messages fade in gently. Length limit of 1,000 characters per message, with a soft per-peer rate limit.
* **Plain text only.** Messages are rendered as text nodes; never `v-html`, never auto-linked. URLs appear as inert text.
* **Wisdom cards.** Either participant can draw a reflective prompt from `prompts.json` (*"What small kindness stayed with you longer than expected?"*). Both see the same card.
* **Graceful farewell.** When the session ends, the channel closes permanently. Participants cannot "friend" or contact each other again. Each may leave one closing lantern from a fixed list (*"Thank you for sitting with me"*, *"Peace be with you"*, *"Otsukaresama"*).
* **Safety controls** (§6.2) are always one tap away.

### 3.5 The Neighborhood Commons (`/#/commons`): Bridging to Real Life

A static, community-curated directory, loaded from `/data/commons.json`, of welcoming real-world places: community diners, volunteer cleanups, quiet public gardens, tea gatherings.

* **Non-commercial, public venues only.** Entries list public meeting places and organizer contact pages, never private addresses or individuals' contacts.
* **Child safety.** Places primarily serving children (for example *kodomo shokudo*) are listed only through the organizing body's public page, without schedules showing when children are present. Reviewers check this.
* **Freshness.** Every entry has `last_verified`. Entries not re-verified within 12 months are shown as *"may be out of date"*, and after 18 months are hidden pending review.
* **Contribution:** pull request with a template and review checklist (§9.2).

### 3.6 Procedural Soundscape

Synthesized with the Web Audio API: rain on wooden eaves (filtered noise with randomized droplet transients), distant wind chimes (sparse sine/FM partials on a pentatonic scale) and low hearth crackle. Each layer has its own volume. Default volume is low; audio never starts without a user gesture and fades in over several seconds.

---

## 4. P2P Design

### 4.1 Rooms and Signaling

* Trystero with the Nostr strategy, a pinned list of several public relays, and a fallback list.
* Lobby room names are derived from `appId + purpose + language` (for example `engawa/veranda-lobby/ja`). Because the app is open source, **anyone can join a lobby**: lobbies carry only presence and pairing messages, never conversation.
* Trystero's `password` option encrypts SDP on the relays. For lobbies the password is effectively public. For private rooms (§4.2) it is a fresh random secret.

### 4.2 Veranda Pairing Protocol

Two people must never both be paired with the same third person. Pairing is deterministic and confirmed in both directions:

1. Each available peer announces `{ status: "available", lang, nonce }` in the lobby every few seconds.
2. A peer *A* sees an available peer *B*. Only the peer with the **lower peer ID** proposes: *A* sends `propose(nonceA)` to *B* and marks itself *pending*, ignoring other proposals.
3. *B*, if still available and not pending, replies `accept(nonceA, secret)` where `secret` is 128 random bits, and marks itself *pending*.
4. *A* replies `confirm(nonceA)`. Both stop announcing and leave the lobby.
5. Both join a **private room** whose name and password are derived from `secret`, then exchange a hello. The 20-minute timer starts once both have arrived.
6. **Timeouts:** any step without an answer within 5 s, or a private room not joined within 15 s, returns both peers to *available* with backoff.

Peers on a visitor's session block list (§6.2) are never proposed to or accepted.

### 4.3 Connection Failure

Without a relay server, roughly 10–20 % of WebRTC connections fail on strict networks (symmetric NAT, some mobile carriers). The UI handles this calmly: *"We couldn't reach each other this time. The garden is still here."*, then offers to try again or go to the journal. If TURN is enabled (§5.3), failures drop substantially.

---

## 5. Privacy Model (What We Can and Cannot Promise)

### 5.1 What stays private

* Journal entries, settings and moods never leave the device.
* We run no servers, store no data and use no analytics, cookies or third-party scripts.
* Veranda and Tea House content travels in WebRTC data channels, encrypted in transit with DTLS.
* Nothing from P2P sessions is written to storage; it lives in memory until the session ends.

### 5.2 What others can see

| Who | Can see |
|---|---|
| **The other peer(s)** | Your **IP address** (exchanged during connection setup unless TURN relay-only mode is used), which reveals your approximate location and network. Your session lantern and whatever you type. |
| **Public Nostr relay operators** | That someone is connecting to an Engawa room, your IP address, and timing. SDP contents are encrypted with the room password, but lobby passwords are effectively public. Relays are third-party services and **may keep logs**. |
| **GitHub (Pages host)** | Ordinary web server access logs when the site is loaded. |
| **Anyone** | Lobby presence (that *some* lantern is waiting). Not conversation content. |

Engawa cannot authenticate peers or stop someone from screenshotting or copying a conversation.

### 5.3 IP Exposure and the Optional TURN Relay

Direct WebRTC reveals IP addresses to the peer, which undermines anti-stalking goals. The only robust mitigation is to force all traffic through a TURN relay (`iceTransportPolicy: "relay"`), so peers see only the relay's address. That requires a TURN server, which is the one piece of infrastructure Engawa might run.

**Decision needed before Phase 3** (tracked in §11):

* **Option A — Disclose and consent (no infrastructure).** Default. The Veranda shows the disclosure in §5.4 and requires explicit consent.
* **Option B — Relay-only mode.** A TURN service (self-hosted `coturn` or a managed provider) configured at build time. When present, the Veranda uses relay-only connections and the disclosure is softened. Costs and credential handling (short-lived credentials cannot be minted without a backend; static credentials in a public bundle can be abused) must be resolved first.

The Tea House carries only gestures, but IP exposure applies there too, and the same disclosure is shown before entering it.

### 5.4 Required Disclosure Text (draft)

> *Before you sit down:* Engawa connects your browser directly to other visitors. This means they can see your internet address, which can reveal your rough location. Engawa keeps no record of conversations, but the other person could. Please don't share your name, contact details or where you live.

---

## 6. Safety & Moderation by Design

The audience includes people who are isolated, distressed or young. Anonymous one-to-one contact is exactly the setting predators seek, and ephemeral identities protect abusers as well as victims. Without a server we cannot ban anyone; safety must come from design, clear information and local controls.

### 6.1 Crisis Resources

* A **"Need support now?"** link on every screen opens `/#/support`, which lists crisis and mental-health services for the visitor's locale and language from `/data/support.json`.
* Seed locales: **Japan** (for example Inochi no Denwa, Yorisoi Hotline), **Indonesia** (for example the Ministry of Health mental-health line), and international directories for everyone else.
* Each entry has `last_verified` and a source URL. No number is published until a maintainer has checked it against the official source; stale entries are flagged in CI (§9.3).
* Engawa states plainly, on the Threshold, the Veranda entry screen and in the README: **Engawa is not a crisis or counseling service.**
* If an outgoing message matches distress patterns (§6.3), the sender, and only the sender, sees a gentle, dismissible card pointing to `/#/support`. Nothing is blocked or reported.

### 6.2 Local Controls

Always available in the Veranda, one tap away and never confrontational:

* **Step back into the garden.** Immediately closes the connection and clears session memory. The other person sees only *"Your companion has stepped back into the garden."*, the same message as a normal departure, so no reason is revealed.
* **Don't pair me with them again.** Adds the peer's session ID to a session-scoped block list used by pairing (§4.2). Peer IDs change per session, so this is best-effort and stated as such.
* **Hide this message.** Collapses a single message.
* **Mute gestures** in the Tea House, per orb or for everyone.

### 6.3 Client-Side Text Shield

A local pattern filter, honest about its limits (it is trivially bypassed), used to **slow down rather than silently delete**:

* **Incoming** messages matching abuse, sexual-content or contact-solicitation patterns (phone numbers, social handles, "DM me", messaging-app names) are **blurred**, with *"This message may be unkind. Show anyway?"*. The reader decides.
* **Outgoing** messages containing contact details trigger a gentle reminder before sending: *"Sharing contact details isn't recommended here."* The sender may still send.
* **Distress** patterns are **never blocked** in either direction; they trigger only the sender-side support card (§6.1). Blocking someone describing their own pain would cause harm.
* Pattern lists live in `/data/shield/{lang}.json` and are reviewed through pull requests.

### 6.4 Structural Constraints

* **18+ only for the Veranda** (self-declared confirmation each session). The Tea House and Journal have no age gate because they carry no free text.
* **No media, no links, no rich text.** Text and fixed gestures only; all user text is rendered as text nodes.
* **No persistent identifiers.** Peer IDs and lanterns regenerate per browser session.
* **Rate limits** on messages, gestures and pairing attempts.
* **Strict Content Security Policy** (via `<meta>`): no inline scripts, no third-party origins other than the configured Nostr relays and optional TURN server.

---

## 7. Data Models & Repository Structure

### 7.1 Repository Layout

```text
engawa/
├── index.html
├── vite.config.js                # base path for GitHub Pages, PWA plugin
├── package.json
├── public/
│   ├── fonts/                    # self-hosted, subsetted fonts
│   └── data/
│       ├── prompts.json          # wisdom cards (en, ja, id)
│       ├── commons.json          # community directory
│       ├── support.json          # crisis resources by locale
│       └── shield/               # text-shield patterns per language
├── src/
│   ├── main.js                   # app + router bootstrap
│   ├── router.js                 # hash-mode routes
│   ├── styles/sanctuary.css      # theme variables, motion, layout
│   ├── i18n/                     # UI strings (en, ja, id)
│   ├── services/
│   │   ├── audio.js              # procedural soundscape
│   │   ├── storage.js            # IndexedDB wrapper, export/import, persist
│   │   ├── crypto.js             # optional journal passphrase (Phase 1b/2)
│   │   ├── p2p.js                # Trystero rooms (Phase 2+)
│   │   ├── pairing.js            # Veranda pairing protocol (Phase 3)
│   │   └── shield.js             # text shield (Phase 3)
│   ├── components/               # Lantern, IncenseTimer, WisdomCard, SupportLink...
│   └── views/
│       ├── ThresholdView.vue
│       ├── JournalView.vue
│       ├── TeaHouseView.vue
│       ├── VerandaView.vue
│       ├── CommonsView.vue
│       ├── SupportView.vue
│       └── AboutView.vue         # philosophy, privacy model, licenses
├── scripts/validate-data.js      # schema + freshness checks for /data
├── docs/DESIGN.md                # this document
├── .github/
│   ├── workflows/deploy.yml      # build + deploy to GitHub Pages
│   ├── workflows/validate.yml    # lint, tests, data validation
│   └── PULL_REQUEST_TEMPLATE/    # templates for prompts, commons, support entries
└── README.md
```

### 7.2 Ephemeral P2P Messages (in memory only)

All messages are validated against a schema on receipt; anything else is dropped.

```json
{ "v": 1, "type": "message", "text": "Today I walked past the river without checking my phone.", "sentAt": 1797142020000 }
```

```json
{ "v": 1, "type": "gesture", "gesture": "pour-tea" }
```

```json
{ "v": 1, "type": "hello", "lantern": { "alias": "Autumn Mist", "hue": 34 } }
```

The lantern is sent once at the start of a session instead of with every message. `sentAt` is display-only and never trusted for timing.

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
    "city": "Tokyo",
    "country": "JP",
    "url": "https://example.org/",
    "description": { "en": "Open volunteer mornings; newcomers welcome." },
    "non_commercial": true,
    "serves_children": false,
    "last_verified": "2026-12-01"
  }
]
```

### 7.5 Crisis Resources (`/data/support.json`)

```json
[
  {
    "id": "jp-example-line",
    "country": "JP",
    "languages": ["ja"],
    "name": { "en": "Example Helpline", "ja": "例の相談窓口" },
    "contact": { "phone": "0000-000-000", "web": "https://example.org/" },
    "hours": "24/7",
    "source": "https://example.org/official-page",
    "last_verified": "2026-12-01"
  }
]
```

### 7.6 Journal Entry (IndexedDB, local only)

```json
{ "id": "uuid", "createdAt": 1797142020000, "updatedAt": 1797142020000, "mood": "quietly-grateful", "promptId": "wabi-01", "text": "...", "encrypted": false }
```

---

## 8. Visual, Aesthetic & Accessibility Direction

### 8.1 Visual

* **Palette:** warm *washi* off-white (`#F7F4EB`) for day; deep *sumi* charcoal (`#1A1B1E`) with lantern amber (`#E09F5A`) for night. Follows `prefers-color-scheme` with a manual toggle. Amber is for accents and large text; body text uses colors that meet WCAG AA contrast on both backgrounds.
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

* **Prompts / translations:** all three languages present or explicitly marked pending; reviewed by a fluent speaker.
* **Commons:** public, non-commercial venue; organizer's public page as source; no private addresses or individuals' contacts; child-serving venues follow §3.5; `last_verified` set.
* **Support resources:** official source URL; number checked against it; `last_verified` set; two-maintainer review.
* **Shield patterns:** reviewed for false positives on distress language.

### 9.3 Automated Validation

`scripts/validate-data.js` runs in CI: JSON schema checks, required languages, URL format, and freshness warnings (support entries older than 6 months fail the build; commons older than 12 months warn).

---

## 10. Implementation Roadmap

Each phase is releasable on its own. A phase ships only when its exit criteria are met.

### Phase 1 — Solo Sanctuary & Offline Mode
* Vite + Vue 3 + Vue Router (hash mode); GitHub Actions deploy to Pages.
* Washi/sumi theme, self-hosted fonts, reduced-motion support, i18n scaffold (en/ja/id).
* Threshold (mood check-in, lantern, audio unlock), procedural soundscape.
* IndexedDB journal with export/import, `storage.persist()`, delete-all.
* Daily wisdom card from `prompts.json`.
* Support page and "Need support now?" link with **verified** seed data; About page with the privacy model.
* Service worker for offline use; data validation in CI.
* **Exit criteria:** works fully offline after first visit; no third-party network requests; Lighthouse accessibility ≥ 95.

### Phase 1b — Journal Passphrase (optional)
* AES-GCM encryption of journal entries with a passphrase-derived key; clear unrecoverability warning.

### Phase 2 — Silent Tea House
* Trystero integration, relay list, schema-validated messages, rate limits.
* Orb visualizer with text alternative, pour-tea and breath gestures, per-orb mute.
* Tables of ≤ 12, gathering hours, honest empty-state.
* Privacy disclosure before entering.
* **Exit criteria:** tested with 12 peers across desktop and mobile; graceful connection-failure state; CSP in place.

### Phase 3 — The 20-Minute Veranda
* **Prerequisite:** TURN decision recorded (§5.3, §11).
* Pairing protocol (§4.2) with tests for races and timeouts.
* Entry gate: 18+ confirmation, guidelines, disclosure.
* Plain-text chat with length and rate limits, incense timer, wisdom cards, closing lanterns.
* Local controls (§6.2) and text shield (§6.3) including distress → support card.
* **Exit criteria:** safety review of the full flow by at least one person outside the core team; shield false-positive review on distress samples in all three languages.

### Phase 4 — Localization & Commons
* Commons directory with freshness handling and child-safety rules.
* Contribution templates, review checklists, translator guide.

---

## 11. Open Questions

1. **TURN relay (Phase 3 blocker):** disclose-and-consent only, or fund and operate a relay? If a relay, how are credentials protected without a backend?
2. **Relay list:** which Nostr relays to pin, and how to rotate them if one disappears or starts refusing traffic.
3. **Gathering hours:** which time slots to start with, and whether to show them per visitor time zone.
4. **Support data ownership:** who are the maintainers responsible for verifying crisis resources in each locale?
5. **Age gate strength:** is self-declaration sufficient for launch, given there is no way to verify age without collecting data?

---

## Appendix A: Changes from v1.0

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
