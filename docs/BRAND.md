# Engawa Brand Identity

How Engawa looks, and why. This complements the visual direction in [DESIGN.md §8](DESIGN.md#8-visual-aesthetic--accessibility-direction).

<p>
  <img src="brand/lockup.svg" alt="Engawa 縁側: the mark beside the wordmark" width="297" height="64" />
</p>

## 1. What the brand has to say

Engawa is a quiet veranda between a person's inner room and the garden. Everything about the app is unhurried, private and honest: no accounts, no counts, no pull to come back. The identity follows the same rules:

* **Calm before clever.** Few shapes, few colours, nothing that moves on its own.
* **Warm, not cute.** Paper, ink and lamplight rather than mascots or gradients.
* **Universal, and nobody else's symbol.** The identity draws on Japanese architecture and Javanese craft, but carries no religious or national symbol. The mark has no circles, so it cannot be read as a rising sun or the Hinomaru (the first version, a centred amber disc, was retired for that reason). Its single post and single lintel avoid gate and shrine forms such as the *torii*, so it reads as a home, not a holy place or a flag.
* **Honest about presence.** One lit room, never a crowd of figures: the mark never suggests other people are there.

## 2. The mark

<p>
  <img src="brand/mark.svg" alt="The Engawa mark" width="96" height="96" />
  &nbsp;
  <img src="../public/icon.svg" alt="The Engawa favicon tile" width="64" height="64" />
</p>

The corner of a house, seen from the garden at evening:

| Shape | What it is | What it stands for |
|---|---|---|
| The roof on top | The *noki* (軒), the deep eave of a Japanese house | Shelter: a place out of the weather |
| Three amber panels | *Shōji* (障子), paper sliding doors, lit from within like an *andon* lantern | The inner room: the private journal, warm and kept to yourself |
| The post | The veranda's outer post, where the house ends | The edge (縁) between inside and outside |
| The plank below | The *engawa* (縁側) itself, the wooden floor running out under the eave and past the post | The threshold where one can sit between the inner room and the garden |

Reading left to right, the mark is the app's own sentence: *a quiet veranda between your inner room and the garden*. The lit room is on the left; the open space between the shoji and the post is the veranda, the place to sit; beyond the post is the garden.

That open space is deliberate. It is *ma* (間), the meaningful emptiness the design is built around, and it keeps the mark legible at 16 pixels, where the shoji merge into one warm block.

縁 (*en*), the first character of Engawa, means both "edge" and "bond between people". The mark keeps that pairing: an edge of a house, where a bond is possible without anyone being pressed together.

### Construction

Drawn on a 64-unit grid. The single source is `mark()` in [`scripts/build-brand.py`](../scripts/build-brand.py); [`BrandMark.vue`](../src/components/BrandMark.vue) is the same drawing for the app header.

* Eave: `M4 14 H60 L55 20 H9 Z`, rounded by a 2-unit stroke of the same colour.
* Shoji: three panels 6 × 20 at x = 10, 18 and 26, y = 23, corner radius 0.75. The 2-unit gaps are the frames; they are empty, not drawn, so the mark works on any ground.
* Post: 4 × 26 at (46, 20).
* Floor: 52 × 6 at (6, 46), corner radius 2.
* Only straight edges and right angles: no circles anywhere.

### Using the mark

* **Clear space:** at least one shoji panel's width on every side.
* **Smallest size:** 16 px (favicon). Below 24 px, use the tile so the shapes have a ground.
* **Colours:** ink (Sumi or the text colour) for eave, post and floor; the shoji are always Andon amber. On dark grounds the ink becomes Kinari. Never recolour the shoji, mirror the mark (the room stays on the left), outline it, add shadows or glows, or rotate it.
* **Never** place the mark on or beside a circle, disc or sunburst, or combine it with red and white alone: that would bring back the flag reading it was designed to avoid.
* **With the name:** the lockup puts 縁側 (Shippori Mincho SemiBold) then *Engawa* (Shippori Mincho Regular, muted) to the right of the mark, as in the app header. In Japanese the Latin name may be left out.

## 3. Colour

Named for what they recall. Each name points at a material in the place the app imagines: paper screens, an ink stone, a lantern, a batik cloth, moss in the garden.

<img src="brand/palette.svg" alt="The palette: Washi, Kinari, Sumi, Andon, Soga, Koke and Bengara" width="784" height="96" />

| Name | Hex | Role |
|---|---|---|
| **Washi** 和紙, paper | `#F7F4EB` | Day ground |
| **Kinari** 生成, unbleached cloth | `#ECE6D6` | Day raised surfaces; night text; the mark on dark grounds |
| **Sumi** 墨, ink | `#1A1B1E` | Night ground; the mark on light grounds; the icon tile |
| **Andon** 行灯, lantern amber | `#E09F5A` | The lit shoji in the mark; night accent; hearth glow |
| **Soga**, batik brown | `#8C5320` | Day accent: links, primary buttons, focus ring |
| **Koke** 苔, moss | `#56683A` (night `#A3B585`) | The garden: used sparingly, for the Commons, which leads outside |
| **Bengara** 弁柄, red ochre | `#8A3324` (night `#E59A8A`) | Warnings and destructive actions only |

*Soga* is the warm brown of Javanese *sogan* batik, dyed from the soga tree: a nod to Engawa's second root, the Wali Songo's gentle, culture-first storytelling. It is amber deepened until it reads clearly on paper, so day and night share one hue.

**Proportions.** Mostly ground (Washi or Sumi), then text, then a little accent. Amber or Soga should cover only a few percent of any screen: a lantern lights a room, it does not paint it.

### Contrast (WCAG 2.2)

All text pairs meet AA (4.5 : 1); most meet AAA.

| Text | On | Ratio |
|---|---|---|
| Text `#2B2A27` | Washi | 13.05 |
| Muted `#5F5B52` | Washi / Kinari | 6.15 / 5.43 |
| Soga | Washi / Kinari | 5.66 / 5.00 |
| Washi on a Soga button | | 5.66 |
| Koke | Washi | 5.56 |
| Bengara | Washi | 7.40 |
| Kinari | Sumi | 13.82 |
| Muted `#B5AD9C` | Sumi / raised `#2D3035` | 7.73 / 5.94 |
| Andon | Sumi / raised `#2D3035` | 7.61 / 5.85 |
| Sumi on an Andon button | | 7.61 |
| Night moss `#A3B585` | Sumi | 7.79 |

Andon on Washi (2.2 : 1) is too faint for text, which is why the day theme uses Soga. The shoji in the mark keep Andon in both themes: they are a graphic, not text.

### In code

The palette lives at the top of [`src/styles/sanctuary.css`](../src/styles/sanctuary.css) as named tokens (`--washi`, `--sumi`, `--andon`, `--soga`, `--koke` …). Components use only the role tokens, which switch with the theme:

| Role token | Day | Night |
|---|---|---|
| `--bg` | Washi | Sumi |
| `--text` | `#2B2A27` | Kinari |
| `--accent` | Soga | Andon |
| `--lantern` | Andon | Andon |
| `--garden` | Koke | night moss |
| `--danger` | Bengara | `#E59A8A` |

`--andon-rgb` (`224 159 90`) is for translucent glows: `rgb(var(--andon-rgb) / 0.3)`. Form controls inherit `accent-color: var(--accent)`, so checkboxes and sliders wear the brand instead of the browser's blue.

## 4. Typography

* **Shippori Mincho** (self-hosted subset, SIL OFL 1.1) for the wordmark, headings, greetings and cards: a Mincho whose brush-like strokes suit both 縁側 and Latin text.
* **System sans** for body text and anything the visitor writes.
* Generous tracking on the wordmark (0.08–0.1 em) and line height 1.8 everywhere: the type, too, should feel unhurried.

## 5. Icons and favicon

All generated by `npm run brand` from the mark (needs `pip install fonttools brotli cairosvg`):

| File | Use |
|---|---|
| `public/icon.svg` | Favicon in modern browsers. A rounded Sumi tile; on dark browser chrome it turns to a Washi tile with an ink mark so it does not disappear. |
| `public/favicon.ico` | 16, 32 and 48 px for browsers and tools that only read `.ico`. |
| `public/apple-touch-icon.png` | 180 px, full bleed (iOS rounds it). |
| `public/icon-192.png`, `icon-512.png` | Install icons: the rounded Sumi tile. |
| `public/icon-maskable-512.png` | Android adaptive icon; the mark sits inside the 80 % safe zone. |
| `docs/brand/mark.svg`, `mark-reversed.svg` | The mark alone, for light and dark grounds. |
| `docs/brand/lockup.svg`, `lockup-reversed.svg` | Mark and wordmark, with the type converted to outlines. |
| `docs/brand/palette.svg` | The swatches shown above. |
| `docs/brand/social-preview.png` (and `.svg`) | The repository's social preview (§6). |

The browser's `theme-color` follows the theme: Washi by day, Sumi by night.

## 6. Social preview

<img src="brand/social-preview.png" alt="Engawa's social preview: the mark, 縁側 Engawa, and the tagline in English, Japanese and Indonesian" width="640" height="320" />

The card shown when the repository is linked on social sites and in chats. It is 1280 × 640 px (GitHub's recommended size, about 80 KB) and is generated by `npm run brand` like every other asset.

* **Sumi ground**, so it reads as the night theme: the lit shoji are the only colour.
* **The mark, large, on the left**: the inner room faces into the image.
* **縁側 Engawa and the tagline in all three languages**, read from `src/i18n` so the card never drifts from the app's own words. English leads; Japanese and Indonesian follow, muted, as equals rather than footnotes.
* **A faint floor line and four plain facts** at the foot: private journal, Shared Hours, works offline, no accounts or tracking. No calls to action, no exclamation marks, no counts.
* **Crop-safe**: everything sits inside the central 1200 × 628 area, so sites that crop to 1.91 : 1 lose only empty ground.

**Setting it.** GitHub has no API for this, so a maintainer uploads it once: the repository's **Settings → General → Social preview → Edit → Upload an image…**, then chooses `docs/brand/social-preview.png`. Upload it again whenever `npm run brand` changes it.

## 7. Voice, briefly

The words already follow [TRANSLATING.md](TRANSLATING.md). The identity asks the same of any future material: invitations rather than calls to action, no exclamation marks, no counts, and nothing that claims more presence than the clock can promise.
