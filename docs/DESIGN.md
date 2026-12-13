# Software Design Document: *Engawa* (縁側): A Decentralized Sanctuary for Deep Presence

| | |
|---|---|
| **Document version** | 1.2 (open stranger chat replaced by circles; Tea House safeguards; legal review; see [Appendix B](#appendix-b-changes-from-v11)) |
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
* **Safety before reach.** The intended audience includes vulnerable people. Features that connect people ship only once their safety measures (§6) are in place and reviewed.
* **Trust comes from real communities.** Engawa never matches strangers for conversation. Strangers may only sit together in silence (the Tea House); conversation happens in circles hosted by someone the members know offline (§3.4).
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
|  |  Threshold -> Journal / Tea House / Circle / Commons          |  |
|  +--------------------------------------------------------------+  |
|      |                 |                 |                |        |
|      v                 v                 v                v        |
|  +-----------+  +--------------+  +---------------+  +----------+  |
|  | IndexedDB |  | Web Audio API|  | P2P service   |  | Service  |  |
|  | (journal, |  | (procedural  |  | (Trystero,    |  | Worker   |  |
|  |  settings)|  |  soundscape) |  |  circles,     |  | (offline |  |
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
| Routing | Vue Router with `createWebHashHistory()` | Works on GitHub Pages without 404 tricks. Routes: `/#/`, `/#/journal`, `/#/teahouse`, `/#/circle`, `/#/commons`, `/#/support`, `/#/about`. |
| P2P | Trystero (Nostr strategy) | Signaling only; SDP encrypted with a per-room password (§5.2). |
| Audio | Web Audio API | Procedural rain, chimes and hearth: no audio downloads. Starts only after a user gesture (§3.1). |
| Storage | IndexedDB (via `idb`) | Journal entries; `navigator.storage.persist()` requested (§3.2). Non-sensitive preferences in `localStorage` so they load before first render; session lantern and mood in `sessionStorage`. |
| Offline | Service worker (`vite-plugin-pwa`) | Phase 1 "offline mode" depends on this. |
| Fonts | **Self-hosted, subsetted** | No Google Fonts CDN: it would send every visitor's IP to a third party (§8.2). |
| Deploy | GitHub Actions → GitHub Pages | |

---

## 3. Core Features & User Flows

### 3.1 The Threshold (`/#/`): Emotional Check-In

Visitors arrive at a calm entryway with a seasonal greeting and an honest view of the sanctuary's current state (for example, *"The tea house is quiet right now"*).

* **Ephemeral identity.** The browser creates a temporary *session lantern*: a warm hue and a poetic alias (*"Evening Rain"*, *"Quiet Cedar"*), kept in `sessionStorage` and discarded when the tab closes.
* **Emotional weather.** The visitor chooses their state:
  * *"Carrying a heavy week"*
  * *"Quietly grateful"*
  * *"Just want to sit in silence with someone"*
  * *"Open to a gentle conversation"*
* **Mood stays private.** The chosen mood is kept only in this tab. It is never sent to anyone and never used for seating or matching (§6).
* **Path choice.** Engawa offers the **Journal** (always available) and the **Silent Tea House**. A **Circle** appears only for visitors who have an invitation (§3.4). When nobody else is present, Engawa says so plainly and offers the solo space instead of an empty room. Choosing *"Carrying a heavy week"* also brings the "Need support now?" link gently forward.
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
* **Anonymous orbs.** An orb shows only a warm hue. No lantern name, mood, language or anything else about a person is sent to others.
* **Rooms are "tables."** Every visitor connects to every other one (full mesh), which degrades past roughly 20–30 people. A table holds at most **12** people. The app seats people: visitors cannot choose, name or share a table (§6.2).
* **Gathering hours.** Besides being open at any time, the Tea House advertises a few **lit hours** (for example 21:00–23:00 JST and 20:00–22:00 WIB) so the few early users have a real chance of finding each other.
* **Before entering:** the disclosure in §5.4 is shown every visit, together with the "Need support now?" link.
* **Procedural soundscape** (§3.6).

The safety measures specific to the Tea House are in §6.2. Because it carries no free text, the Tea House is low-risk and ships first.

### 3.4 The Circle Veranda (`/#/circle`): Conversation Among People Who Know Each Other

> **Changed in v1.2.** Earlier versions planned an open 1-on-1 Veranda that paired anonymous strangers. That is **no longer planned**: §6 explains why. Conversation in Engawa happens only in *circles*: small, invitation-only groups that already share a real-world community, hosted by a known person.

**Who it is for.** A community diner (*kodomo shokudo* volunteers, for example), a school counselor's group, a temple, mosque or church group, a neighborhood association or an NPO that wants a gentle place for its own members to talk between real-world meetings.

**Roles**
* **Keeper:** a person the members know in real life, usually acting for an organization. The keeper creates the circle, opens each sitting and is present for all of it.
* **Guests:** members who received an invitation from the keeper through the group's own offline channels.

**How it works**
* **Creating a circle.** In the app, the keeper creates a circle. Their browser generates a signing key pair (ECDSA P-256 via WebCrypto; the private key stays in the keeper's IndexedDB with an encrypted backup export) and a random 128-bit circle secret.
* **Inviting.** The invitation is a link or QR code of the form `…/#/circle/join?c=<secret>&k=<keeper public key>`. Everything after `#` stays in the browser and is never sent to GitHub. Keepers share it only in person or through the group's existing channels. **Circles are never listed, searched or suggested inside Engawa.**
* **Sittings.** A circle is open only during a *sitting* that the keeper starts while present. The keeper's browser sends a signed "sitting open" message with a time window. Guests' browsers verify the signature against the key in their invitation and refuse to show anything without it. Outside sittings, guests see: *"The circle is resting. Your keeper will open the next sitting."*
* **Size.** At most 8 people including the keeper.
* **Everyone hears everything.** There are no private messages and no 1-on-1 side conversations. Every message goes to everyone present, including the keeper, the way talk on a real veranda can be heard by everyone sitting on it.
* **Unhurried pacing.** The keeper sets the sitting length (20–60 minutes), shown as an incense stick rather than a countdown. No typing indicators, read receipts, emoji or stickers. Plain text only, never auto-linked, at most 1,000 characters per message, with a soft rate limit.
* **Wisdom cards.** Anyone may draw a card from `prompts.json` for the whole circle.
* **Farewell.** When the sitting ends, connections close and nothing is stored. Each person may leave one closing lantern from a fixed list (*"Thank you for sitting with me"*, *"Peace be with you"*, *"Otsukaresama"*).

**Keeper tools** (all signed, so guests' browsers can trust them): see who is present (lantern names only); ask someone to step out (every browser disconnects that person for the rest of the sitting); end the sitting; rotate the invitation (a new secret; old links stop working for future sittings).

**Guest tools:** step back into the garden at any time, hide a message, and *"Let the keeper know"*: a fixed, wordless signal shown only to the keeper (*"Someone would like you to check in"*).

**Trust.** Engawa cannot know who runs a circle. Two measures help guests judge:
* **Listed circles.** An organization can list a circle in the Commons (§3.5) through a pull request: its name, its official website, and the fingerprint of the keeper's public key, which the organization also publishes on its own website. Maintainers check both before merging. Guests joining a listed circle see *"Listed in the Commons by <organization>"*.
* **Unlisted circles** show, before joining: *"Engawa doesn't know who runs this circle. Only join circles run by people you know in real life."*

**Age.** Adult circles only in the first release (self-declared at joining). Youth circles are not supported until a separate safeguarding review (§6.7) approves a design for them.

Full safeguards for circles are in §6.3.

### 3.5 The Neighborhood Commons (`/#/commons`): Bridging to Real Life

A static, community-curated directory, loaded from `/data/commons.json`, of welcoming real-world places: community diners, volunteer cleanups, quiet public gardens, tea gatherings.

* **Non-commercial, public venues only.** Entries list public meeting places and organizer contact pages, never private addresses or individuals' contacts.
* **Child safety.** Places primarily serving children (for example *kodomo shokudo*) are listed only through the organizing body's public page, without schedules showing when children are present. Reviewers check this.
* **Freshness.** Every entry has `last_verified`. Entries not re-verified within 12 months are shown as *"may be out of date"*, and after 18 months are hidden pending review.
* **Listed circles.** Organizations that keep a circle (§3.4) can be listed with their official website and the keeper key fingerprint they publish there. The listing never includes an invitation link.
* **Contribution:** pull request with a template and review checklist (§9.2).

### 3.6 Procedural Soundscape

Synthesized with the Web Audio API: rain on wooden eaves (filtered noise with randomized droplet transients), distant wind chimes (sparse sine/FM partials on a pentatonic scale) and low hearth crackle. Each layer has its own volume. Default volume is low; audio never starts without a user gesture and fades in over several seconds.

---

## 4. P2P Design

### 4.1 Rooms and Signaling

* Trystero with the Nostr strategy, a pinned list of several public relays, and a fallback list.
* Trystero's `password` option encrypts connection details (SDP) on the relays.
* **Tea House tables.** Room names are `engawa/teahouse/<n>`, where the app chooses `n`: it joins table 1 and moves to the next table when it sees 12 people. Because the app is open source, anyone can join a table and the password is effectively public. That is acceptable only because tables carry nothing but the fixed gestures (§6.2).
* **Circle rooms.** The room name is a hash of the circle secret, and the secret is the password, so relays see neither the circle's identity nor its connection details.

### 4.2 Circle Sittings and Keeper Signatures

Everything that controls a circle is signed by the keeper, so a circle works without any server and without trusting relays:

1. The invitation carries the circle secret and the keeper's public key (§3.4).
2. To start a sitting, the keeper's browser sends `{ type: "sitting", opensAt, closesAt, sittingId }` signed with the keeper's private key. It resends it every few seconds while the keeper is present.
3. Guests' browsers accept a sitting only if the signature verifies against the invitation key and the current time is inside the window. If no valid keeper message arrives for 60 seconds (the keeper left or lost connection), the sitting pauses for everyone.
4. Keeper actions (`remove`, `end`, `rotate`) are also signed and include the `sittingId`, so they cannot be replayed in a later sitting.
5. Messages from peers are accepted only during a valid sitting and only in the schema of §7.2. Unsigned control messages are ignored.
6. If a keeper loses their key, they create a new circle and send a new invitation.

### 4.3 Connection Failure

Without a relay server, roughly 10–20 % of WebRTC connections fail on strict networks (symmetric NAT, some mobile carriers). The UI handles this calmly: *"We couldn't reach each other this time. The garden is still here."*, then offers to try again or go to the journal. If TURN is enabled (§5.3), failures drop substantially.

---

## 5. Privacy Model (What We Can and Cannot Promise)

### 5.1 What stays private

* Journal entries, settings and moods never leave the device. **Moods are never sent to anyone, in any room.**
* We run no servers, store no data and use no analytics, cookies or third-party scripts.
* Tea House gestures and circle messages travel in WebRTC data channels, encrypted in transit with DTLS.
* Nothing from P2P sessions is written to storage; it lives in memory until the session ends.

### 5.2 What others can see

| Who | Can see |
|---|---|
| **Others at your Tea House table** | Your **IP address** (exchanged during connection setup unless TURN relay-only mode is used), which reveals your approximate location and network. Your orb's hue and the gestures you send. Nothing else. |
| **Others in your circle** | Your IP address (same caveat), your lantern name and what you write during the sitting. |
| **Public Nostr relay operators** | That someone is connecting to an Engawa room, your IP address, and timing. Tea House table names are public; circle room names are hashed. Relays are third-party services and **may keep logs**. |
| **GitHub (Pages host)** | Ordinary web server access logs when the site is loaded. Invitation secrets are never sent to GitHub because they are after `#` in the link. |

Engawa cannot stop someone from screenshotting or copying what is shown on their screen.

### 5.3 IP Exposure and the Optional TURN Relay

Direct WebRTC reveals IP addresses to the peer. The only robust mitigation is to force all traffic through a TURN relay (`iceTransportPolicy: "relay"`), so peers see only the relay's address. That requires a TURN server, which is the one piece of infrastructure Engawa might run.

* **Tea House (Phase 2): disclose and consent.** No relay. The disclosure in §5.4 is shown before every visit.
* **Circles (Phase 3): decide before building** (tracked in §11). Members of a circle usually know each other offline, which lowers the stakes, but a relay-only option is still worth considering. Costs and credential handling (short-lived credentials cannot be minted without a backend; static credentials in a public bundle can be abused) must be resolved first.

### 5.4 Required Disclosure Text (draft)

Tea House:

> *Before you sit down:* Engawa connects your browser directly to the others at your table. They can't see who you are or anything you write, because nothing can be written here. But their browsers can see your internet address, which can reveal your rough location. If that worries you, the journal is always here.

Circles:

> *Before you join:* Engawa connects your browser directly to the others in this circle. They can see your internet address, which can reveal your rough location, and anyone present could copy what is said. Engawa keeps no record. Please don't share contact details or where you live, even with people you know.

---

## 6. Safety & Moderation by Design

The audience includes people who are isolated, distressed or young. Without a server, Engawa cannot moderate conversations, take reports or ban anyone; safety must come from what the design makes impossible, from clear information and from local controls.

**Why there is no open chat between strangers.** Grooming usually follows a pattern: gain trust, isolate, move the person to another platform, escalate. Anonymous, one-to-one chat between strangers, some of them in distress, is the setting that pattern needs. Ephemeral identities protect abusers as well as victims. A 20-minute limit doesn't stop contact details being exchanged, keyword filters are easy to bypass, self-declared age checks are easy to lie on, and two people in crisis can deepen each other's distress with nobody there to help. Services that offer safe peer support rely on trained listeners, moderators and reporting, which Engawa cannot provide without servers and staff. So Engawa:

* **never matches strangers for conversation**, in private or in public;
* **never uses mood for matching or seating.** Someone who chooses *"Carrying a heavy week"* must not become findable by people looking for vulnerable visitors;
* allows **conversation only inside circles** (§3.4), where trust comes from real-world relationships and a known keeper is present.

### 6.1 Crisis Resources

* A **"Need support now?"** link on every screen opens `/#/support`, which lists crisis and mental-health services for the visitor's locale and language from `/data/support.json`.
* Seed locales: **Japan** (Inochi no Denwa, Yorisoi Hotline), **Indonesia** (the Ministry of Health mental-health line, 119 extension 8), and an international directory for everyone else.
* Each entry has `last_verified` and a source URL. No number is published until a maintainer has checked it against the official source; stale entries fail CI (§9.3).
* Engawa states plainly, on the Threshold, before the Tea House and circles, and in the README: **Engawa is not a crisis or counseling service.**
* In circles, if an outgoing message matches distress patterns (§6.4), the sender, and only the sender, sees a gentle, dismissible card pointing to `/#/support`. Nothing is blocked or reported.

### 6.2 Tea House Safeguards

* **Nothing to say, nothing to leak.** No text, names, moods, languages, profiles or pictures are sent. Peers can only send `{ type: "gesture", gesture }` with one of the fixed gestures (§7.2). Any other message, an unknown field or an oversized message makes the receiving browser disconnect that peer for the rest of the visit.
* **No meeting points.** Tables are assigned by the app and cannot be chosen, named, linked to or shared, so the Tea House cannot be used to arrange a meeting with a specific person.
* **Gesture limits.** Each peer may send at most one gesture every 5 seconds. Receiving browsers enforce this and drop the excess.
* **Muting.** Mute a single orb or all gestures, at any time. Muting is invisible to others.
* **Quiet leaving.** Leaving is one tap and is not announced; an orb simply fades.
* **Disclosure every visit** (§5.4) and the "Need support now?" link inside the Tea House.
* **Known limit.** One person can open several tabs to take up seats at a table. With nothing to send but gestures, the harm is small; the 12-seat cap bounds it.

### 6.3 Circle Safeguards

* **Invitation only, never discoverable** (§3.4). Circles have no public directory inside the app; listed circles in the Commons point to the organization, not to an invitation link.
* **Keeper present for every sitting**, enforced by signatures (§4.2). No keeper, no conversation.
* **No private channels.** Every message is seen by everyone present, including the keeper.
* **Keeper tools:** see who is present, ask someone to step out, end the sitting, rotate the invitation.
* **Guest tools:** step back at any time (the others see only *"<lantern> has stepped back into the garden"*, the same as a normal departure), hide a message, and the wordless *"Let the keeper know"* signal.
* **Trust signals:** "Listed in the Commons" for vetted circles; a clear warning for unlisted ones.
* **Keeper guide.** A short guide, reviewed as part of §6.7, covers: who should keep a circle, sharing invitations safely, rotating them when someone leaves the group, what to do when someone is in distress (including local crisis lines), and that keepers must not collect members' personal details through Engawa.
* **Known limits.** A forwarded invitation lets an outsider in until the keeper notices and removes them or rotates the invitation. A bad actor could create their own circle; the unlisted warning and the Commons listing are the defenses. Anyone present can copy what is said.

### 6.4 Client-Side Text Shield (circles)

A local pattern filter, honest about its limits (it is easy to bypass), used to **slow down rather than silently delete**:

* **Incoming** messages matching abuse, sexual-content or contact-solicitation patterns (phone numbers, social handles, "DM me", messaging-app names) are **blurred**, with *"This message may be unkind. Show anyway?"*. The reader decides.
* **Outgoing** messages containing contact details trigger a gentle reminder before sending: *"Sharing contact details isn't recommended here."* The sender may still send.
* **Distress** patterns are **never blocked** in either direction; they trigger only the sender-side support card (§6.1). Blocking someone describing their own pain would cause harm.
* Pattern lists live in `/data/shield/{lang}.json` and are reviewed through pull requests.

### 6.5 Structural Constraints

* **No stranger matching** of any kind, and no use of mood for matching or seating.
* **No media, no links, no rich text.** Fixed gestures in the Tea House; plain text in circles; all user text rendered as text nodes.
* **No persistent identifiers.** Peer IDs and lanterns regenerate per browser session; only a keeper's signing key persists, on the keeper's own device.
* **Rate limits** on messages and gestures, enforced by receivers.
* **Adults only in circles** for the first release (§3.4).
* **Strict Content Security Policy** (via `<meta>`): no inline scripts, no third-party origins other than the configured Nostr relays and optional TURN server.

### 6.6 Legal and Regulatory Review

Engawa's maintainers are not lawyers. The points below are **questions to take to a lawyer, not conclusions**. Each must be answered before the phase it affects launches.

| Topic | Question | Affects |
|---|---|---|
| **Japan: 出会い系サイト規制法** (Act on Regulation of Soliciting Children by Using Opposite Sex Introducing Service on Internet) | Services that help people seeking relationships with others contact each other by message must notify the Prefectural Public Safety Commission and confirm users are not under 18. Depending on how it is used, an open stranger-matching chat could fall within it, which is one reason open matching was dropped. Are invitation-only circles clearly outside it? | Phase 3 |
| **Japan: 電気通信事業法** (Telecommunications Business Act) | Intermediating others' communications can require notification. Engawa's code runs in visitors' browsers and data flows peer-to-peer or through third-party relays. Does publishing this software make the maintainers an operator? | Phase 2, Phase 3 |
| **Indonesia: PSE registration** (private-scope electronic system operators, Permenkominfo 5/2020 and amendments) | Does an open-source app hosted on GitHub Pages, with no servers, need to register to be used in Indonesia? | Phase 2, Phase 3 |
| **Indonesia: child protection in electronic systems** (Government Regulation 17/2025, "PP Tunas") | What obligations apply to a service that minors might use, even with adults-only circles? | Phase 2, Phase 3 |
| **Personal data** (Japan APPI; Indonesia Law 27/2022 on Personal Data Protection) | Engawa collects no personal data centrally. Do keepers or listed organizations take on duties for what members share in a circle? | Phase 3 |
| **Hosting** (GitHub Terms of Service) | Any restrictions on hosting a peer-to-peer communication app on GitHub Pages? | Phase 2 |

### 6.7 Independent Safety Review

Before any Phase 3 code is written, at least one person with professional mental-health or safeguarding experience, from outside the core team, reviews the circle design (§3.4, §4.2, §6.3), the keeper guide and the disclosure texts. Their findings are recorded in this document. The Tea House (Phase 2) is also reviewed before launch, but its review is not a prerequisite for building it.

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
│   │   ├── p2p.js                # Trystero rooms, message schemas, rate limits (Phase 2+)
│   │   ├── teahouse.js           # table seating and gestures (Phase 2)
│   │   ├── circles.js            # keeper keys, invitations, signed sittings (Phase 3)
│   │   └── shield.js             # text shield (Phase 3)
│   ├── components/               # Lantern, IncenseTimer, WisdomCard, SupportLink...
│   └── views/
│       ├── ThresholdView.vue
│       ├── JournalView.vue
│       ├── TeaHouseView.vue
│       ├── CircleView.vue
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

All messages are validated against a schema on receipt. In the Tea House, anything that is not a valid gesture disconnects the sender (§6.2); in circles, invalid messages are dropped.

**Tea House** (the only message type; `gesture` is `pour-tea` or `breath`):

```json
{ "v": 1, "type": "gesture", "gesture": "pour-tea" }
```

**Circles:**

```json
{ "v": 1, "type": "hello", "lantern": { "alias": "Autumn Mist", "hue": 34 } }
```

```json
{ "v": 1, "type": "message", "text": "Today I walked past the river without checking my phone.", "sentAt": 1797142020000 }
```

```json
{ "v": 1, "type": "sitting", "sittingId": "b3f1…", "opensAt": 1797142000000, "closesAt": 1797143800000, "sig": "<keeper ECDSA signature, base64>" }
```

The lantern is sent once when joining a sitting. `sentAt` is display-only and never trusted for timing. Keeper control messages (`sitting`, `remove`, `end`, `rotate`) carry the keeper's signature over all other fields (§4.2). Moods never appear in any message.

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
* **Listed circles:** the organization's official website states that it keeps the circle and shows the same keeper key fingerprint as the pull request; no invitation link in the listing; adult circle only (§3.4); two-maintainer review.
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
* **Before launch:** answers to the Phase 2 legal questions (§6.6) and a safety review of the Tea House (§6.7).
* Trystero integration, pinned relay list, schema-validated messages, receiver-enforced rate limits.
* Orb visualizer with text alternative, pour-tea and breath gestures.
* Tea House safeguards (§6.2): anonymous orbs (hue only), app-assigned tables that can't be chosen or shared, disconnect on any non-gesture message, per-orb and global mute, unannounced leaving.
* Tables of ≤ 12, gathering hours, honest empty state.
* Disclosure before every visit (§5.4) and the "Need support now?" link inside the room.
* **Exit criteria:** tested with 12 peers across desktop and mobile; a peer sending invalid or flooding messages is disconnected by the others (automated test); no mood, name or language leaves the browser (automated test of outgoing messages); graceful connection-failure state; CSP updated for the relays only.

### Phase 3 — Circle Veranda (pilot)
* **Prerequisites, all recorded in this document before any code is written:**
  * independent safety review of the circle design, keeper guide and disclosures (§6.7);
  * legal advice on the Phase 3 questions (§6.6);
  * TURN decision for circles (§5.3);
  * a pilot partner: one real organization willing to keep a circle and give feedback.
* Keeper key creation and encrypted backup; invitations as link and QR; signed sittings, removal, end and invitation rotation (§4.2) with tests for forged, replayed and expired messages.
* Circle room: shared plain-text conversation for up to 8, incense timer, wisdom cards, closing lanterns.
* Guest tools, text shield with distress → support card (§6.4), unlisted-circle warning, Commons listing of circles.
* Keeper guide in English, Japanese and Indonesian.
* **Exit criteria:** a pilot of at least four sittings with the partner organization; their feedback and the reviewer's sign-off recorded here; shield false-positive review on distress samples in all three languages.

### Phase 3b — Card Exchange (optional, later)
* A more structured circle format: everyone answers the same wisdom card, with short replies and fixed responses (*"Thank you for sharing"*, *"That sounds heavy"*). Considered only after the pilot, if keepers ask for it.

### Phase 4 — Localization & Commons
* Commons directory with freshness handling and child-safety rules.
* Contribution templates, review checklists, translator guide.

### Not planned
* **Open 1-on-1 or group chat between strangers.** Removed in v1.2; see §6 for the reasons. Reconsidering it would require human moderation and a full legal review.

---

## 11. Open Questions

1. **Relay list (Phase 2):** which Nostr relays to pin, and how to rotate them if one disappears or starts refusing traffic.
2. **Gathering hours (Phase 2):** which time slots to start with, and whether to show them in each visitor's time zone.
3. **Legal advice (Phases 2 and 3):** who will answer the questions in §6.6, and for which countries.
4. **Safety reviewer (Phases 2 and 3):** who will do the independent review in §6.7?
5. **Pilot partner (Phase 3):** which organization will keep the first circle?
6. **TURN relay (Phase 3):** disclose-and-consent only for circles, or fund and operate a relay? If a relay, how are credentials protected without a backend?
7. **Youth circles:** should they ever exist, and under what safeguards? Not before a separate review.
8. **Support data ownership:** who checks crisis resources in each locale every six months?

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

## Appendix B: Changes from v1.1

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
