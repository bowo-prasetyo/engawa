# Engawa (縁側)

*A calm sanctuary for unhurried presence.*

<img src="docs/brand/lockup.svg" alt="Engawa 縁側" width="297" height="64" />

The *engawa* is the wooden veranda along a Japanese house, between the rooms and the garden: a place to sit at the end of the day and watch the evening come in. Engawa is a veranda like that: a private journal with daily wisdom cards, a procedural soundscape, and a tea house where everyone who visits at the same hour breathes in the same rhythm, kept in step by the clock rather than by any connection.

**Open it:** [bowo-prasetyo.github.io/engawa](https://bowo-prasetyo.github.io/engawa/), in English, [日本語](https://bowo-prasetyo.github.io/engawa/ja/) or [Bahasa Indonesia](https://bowo-prasetyo.github.io/engawa/id/). It works offline after the first visit and can be installed to a phone's home screen.

Engawa is not a crisis or counseling service. "Need support now?" is on every screen.

**Status:** Phases 1–4 of the [design](docs/DESIGN.md) are on the site: the journal and soundscape, the Tea House's Shared Hours, the passphrase lock, and the Commons directory, which grows as people who know places suggest them.

## What it does

**The Threshold.** A quiet entryway with a greeting for the time of day and a lantern that lives only in this tab. You may say how you are arriving ("carrying a heavy week", "quietly grateful", "just want to sit in silence", "open to a gentle conversation"), then choose a path.

**The Journal.** Private reflections written beside a daily wisdom card and the soundscape. Export to JSON or Markdown, import from JSON, and, for a shared device, an optional **passphrase lock** that encrypts entries in the browser (a lost passphrase cannot be recovered, and Engawa says so before you set one).

**The Tea House: Shared Hours.** At four lit hours each day (evening in Japan, evening in western Indonesia, a World hour and an Americas hour, all shown in your local time), everyone who opens the Tea House sees the same slow breathing guide (in 4, hold 2, out 6), the same card of the evening, and hears the same bell. All of it is computed from the clock: nobody's browser talks to anybody else's, nobody is shown or counted. You can add a lit hour to your calendar, and "pour a cup", a small private ritual that is sent nowhere.

**The Commons.** A short, community-curated directory of welcoming real-world places (community diners, gardens, cleanups, open houses) for people who want company. No personal contacts, enforced by the validator; child-safety rules; entries that go stale are marked and then hidden.

**The soundscape.** Rain on wooden eaves, distant wind chimes and a low hearth, synthesised in the browser with a volume for each. It never starts without a tap and fades in gently.

**Support.** Verified helplines for Japan, Indonesia and international services. Engawa maintains this list for the whole suite: Ishizue copies it and checks the copy in CI.

**Everywhere:** English, 日本語 and Bahasa Indonesia, each with its own address; day and night themes; reduced motion; screen-reader friendly.

## Private by design

* No accounts, no analytics, no tracking, no requests to any other site. A strict Content Security Policy (`connect-src 'self'`) is set at build time.
* The journal stays in this browser, on this device. Engawa asks the browser to keep it through clean-ups, and **Delete everything Engawa stores on this device** removes all of Engawa's data, and only Engawa's.
* Engawa never connects visitors to each other. The design explains why a solo, open-source project should not host conversation ([DESIGN.md §3.4, §6.4](docs/DESIGN.md)).

## A sanctuary of five rooms

Engawa is the first of five sibling apps, all drawing on the Wali Songo's quiet tradition and on Japanese architecture:

* **Engawa** (縁側, the veranda): unhurried evening rest.
* [**Tsugite**](https://github.com/bowo-prasetyo/tsugite) (継手, the joinery): binding everyday fragments into vignettes, verse, fables and collages.
* [**Ishizue**](https://github.com/bowo-prasetyo/ishizue) (礎, the foundation stone): a pocket anchor for loud moments.
* [**Tsumugi**](https://github.com/bowo-prasetyo/tsumugi) (紡ぎ, the spun thread): a quiet question paired with a small kindness, for everyday life with others.
* [**Shikii**](https://github.com/bowo-prasetyo/shikii) (敷居, the threshold): one everyday moment to notice before stepping into shared spaces, and private field notes.

The five are served from `bowo-prasetyo.github.io`, so they share the browser's storage. Engawa only ever uses the IndexedDB database `engawa` and `localStorage` and `sessionStorage` keys starting with `engawa:`. Never clear storage wholesale: `tests/isolation.test.js` seeds the four siblings' data and checks that clearing Engawa leaves all of it intact.

Tsugite can bring journal reflections in as scraps, read-only and only when the visitor asks; [docs/TSUGITE_CONTRACT.md](docs/TSUGITE_CONTRACT.md) lists what it relies on, and `tests/tsugite-contract.test.js` checks it here.

## Documents

* [Design document](docs/DESIGN.md): vision, architecture, privacy and safety model, data models and roadmap
* [Phase 1](docs/PHASE1.md): the solo sanctuary and offline mode
* [Phase 2](docs/PHASE2.md): the Tea House's Shared Hours
* [Phase 3](docs/PHASE3.md): the journal passphrase
* [Phase 4](docs/PHASE4.md): the Commons and localization
* [Tsugite contract](docs/TSUGITE_CONTRACT.md): what Tsugite reads from Engawa
* [Brand identity](docs/BRAND.md): logo, palette and icons
* [Translating](docs/TRANSLATING.md) and [localization QA](docs/LOCALIZATION_QA.md)

## Development

Requires Node.js 22.

```bash
npm install
npm run dev      # local server with hot reload
npm run check    # data validation, translation report, tests and production build
```

Other scripts:

| Script | What it does |
|---|---|
| `npm run validate:data` | Checks every data file in `public/data` |
| `npm run i18n:report` | Reports how much of each language's strings and data is translated |
| `npm run fonts` | Rebuilds the self-hosted Shippori Mincho subset after UI strings or prompts change (needs Python with `fonttools` and `brotli`) |
| `npm run brand` | Rebuilds the logo, favicon and app icons (also needs `cairosvg`) |

Each language has its own address: English at the root, Japanese at `./ja/` and Indonesian at `./id/`, each with its own title, description and `hreflang` links, and a `sitemap.xml` (design §7.7). The absolute URLs come from `homepage` in `package.json`; a fork sets its own there, or `ENGAWA_SITE_URL` when building.

Pushing to `main` runs the checks and deploys to GitHub Pages.

## Contributing

Most contributions are plain JSON files: wisdom cards, translations, lit hours, helplines and places for the Commons. See [CONTRIBUTING.md](CONTRIBUTING.md), and [docs/TRANSLATING.md](docs/TRANSLATING.md) for translations. `npm run validate:data` checks every data file.

Helplines in `public/data/support.json` are used by Ishizue too, so a change here reaches both apps: Ishizue's CI fails until it copies the new file with `npm run sync:support`.

## License

Code: [MPL-2.0](LICENSE). The bundled Shippori Mincho font subset is under the SIL Open Font License 1.1 ([OFL.txt](src/assets/fonts/OFL.txt)).
