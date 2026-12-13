# Engawa Brand Identity

How Engawa looks, and why. This complements the visual direction in [DESIGN.md §8](DESIGN.md#8-visual-aesthetic--accessibility-direction).

<p>
  <img src="brand/lockup.svg" alt="Engawa 縁側: the mark beside the wordmark" width="297" height="64" />
</p>

## 1. What the brand has to say

Engawa is a quiet veranda between a person's inner room and the garden. Everything about the app is unhurried, private and honest: no accounts, no counts, no pull to come back. The identity follows the same rules:

* **Calm before clever.** Few shapes, few colours, nothing that moves on its own.
* **Warm, not cute.** Paper, ink and lamplight rather than mascots or gradients.
* **Universal.** The identity draws on Japanese architecture and Javanese craft, but carries no religious symbol. The mark was checked against gate and shrine forms (such as the *torii*, whose two posts and double lintel it avoids) so it reads as a home, not a holy place.
* **Honest about presence.** One lantern, never a crowd of dots: the mark never suggests other people are there.

## 2. The mark

<p>
  <img src="brand/mark.svg" alt="The Engawa mark" width="96" height="96" />
  &nbsp;
  <img src="../public/icon.svg" alt="The Engawa favicon tile" width="64" height="64" />
</p>

Three shapes, seen from the garden at evening:

| Shape | What it is | What it stands for |
|---|---|---|
| The roof line on top | The *noki* (軒), the deep eave of a Japanese house, lifting gently at its ends | Shelter: a place out of the weather |
| The amber circle | An *andon* (行灯), a paper lantern, lit inside | The visitor, present and unhurried; also the Tea House hearth and the session lantern |
| The plank below | The *engawa* (縁側) itself, the wooden veranda floor | The threshold where one can sit between inside and outside |

The open space between them is deliberate. It is *ma* (間), the meaningful emptiness the design is built around, and it keeps the mark legible at 16 pixels.

縁 (*en*), the first character of Engawa, means both "edge" and "bond between people". The mark keeps that pairing: an edge of a house, where a bond is possible without anyone being pressed together.

### Construction

Drawn on a 64-unit grid. The single source is `mark()` in [`scripts/build-brand.py`](../scripts/build-brand.py); [`BrandMark.vue`](../src/components/BrandMark.vue) is the same drawing for the app header.

* Eave: `M4 13 Q32 17.5 60 13 L55 20 H9 Z`, rounded by a 2-unit stroke of the same colour.
* Lantern: circle at (32, 33), radius 8.
* Floor: 44 × 6 at (10, 46), corner radius 2.
* The mark is centred on the grid, 40 units tall, so it sits evenly in a square tile.

### Using the mark

* **Clear space:** at least the lantern's diameter on every side.
* **Smallest size:** 16 px (favicon). Below 24 px, use the tile so the shapes have a ground.
* **Colours:** ink (Sumi or the text colour) for eave and floor; the lantern is always Andon amber. On dark grounds the ink becomes Kinari. Never recolour the lantern, outline the mark, add shadows or rotate it.
* **With the name:** the lockup puts 縁側 (Shippori Mincho SemiBold) then *Engawa* (Shippori Mincho Regular, muted) to the right of the mark, as in the app header. In Japanese the Latin name may be left out.

## 3. Colour

Named for what they recall. Each name points at a material in the place the app imagines: paper screens, an ink stone, a lantern, a batik cloth, moss in the garden.

<img src="brand/palette.svg" alt="The palette: Washi, Kinari, Sumi, Andon, Soga, Koke and Bengara" width="784" height="96" />

| Name | Hex | Role |
|---|---|---|
| **Washi** 和紙, paper | `#F7F4EB` | Day ground |
| **Kinari** 生成, unbleached cloth | `#ECE6D6` | Day raised surfaces; night text; the mark on dark grounds |
| **Sumi** 墨, ink | `#1A1B1E` | Night ground; the mark on light grounds; the icon tile |
| **Andon** 行灯, lantern amber | `#E09F5A` | The lantern in the mark; night accent; hearth glow |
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

Andon on Washi (2.2 : 1) is too faint for text, which is why the day theme uses Soga. The lantern in the mark keeps Andon in both themes: it is a graphic, not text.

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
| `public/icon-192.png`, `icon-512.png` | Install icons; the lantern glows softly at these sizes. |
| `public/icon-maskable-512.png` | Android adaptive icon; the mark sits inside the 80 % safe zone. |
| `docs/brand/mark.svg`, `mark-reversed.svg` | The mark alone, for light and dark grounds. |
| `docs/brand/lockup.svg`, `lockup-reversed.svg` | Mark and wordmark, with the type converted to outlines. |
| `docs/brand/palette.svg` | The swatches shown above. |

The browser's `theme-color` follows the theme: Washi by day, Sumi by night.

## 6. Voice, briefly

The words already follow [TRANSLATING.md](TRANSLATING.md). The identity asks the same of any future material: invitations rather than calls to action, no exclamation marks, no counts, and nothing that claims more presence than the clock can promise.
