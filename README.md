# Engawa (縁側)

<img src="docs/brand/lockup.svg" alt="Engawa 縁側" width="297" height="64" />

A calm sanctuary for unhurried presence: a private journal with daily wisdom cards, a procedural soundscape, and a tea house where everyone who visits at the same hour breathes in the same rhythm, kept in step by the clock rather than by any connection. It runs entirely in the browser, stores everything on your device, and never connects visitors to each other.

Engawa is not a crisis or counseling service.

**Status:** Phases 1–3 (journal, cards, soundscape, support page, offline use, the tea house's Shared Hours, and an optional passphrase lock) are live. Phase 4, the Commons directory and contributor guides, is built. See the roadmap in the design document.

## Development

Requires Node.js 22.

```bash
npm install
npm run dev      # local server with hot reload
npm run check    # data validation, tests and production build
```

Each language has its own address: English at the root, Japanese at `./ja/` and Indonesian at `./id/`, each with its own title, description and `hreflang` links, and a `sitemap.xml` (design §7.7). The absolute URLs come from `homepage` in `package.json`; a fork sets its own there, or `ENGAWA_SITE_URL` when building.

`npm run fonts` rebuilds the self-hosted font subset after you change UI strings or prompts (needs Python with `fonttools` and `brotli`). `npm run brand` rebuilds the logo, favicon and app icons (also needs `cairosvg`).

## Contributing

Most contributions are plain JSON files: wisdom cards, translations, lit hours, helplines and places for the Commons. See [CONTRIBUTING.md](CONTRIBUTING.md), and [docs/TRANSLATING.md](docs/TRANSLATING.md) for translations. `npm run validate:data` checks every data file.

## Documents

- Design document: [docs/DESIGN.md](docs/DESIGN.md)
- Brand identity (logo, palette, icons): [docs/BRAND.md](docs/BRAND.md)
- Phase 1 implementation notes: [docs/PHASE1.md](docs/PHASE1.md)
- Phase 2 implementation notes: [docs/PHASE2.md](docs/PHASE2.md)
- Phase 3 implementation notes: [docs/PHASE3.md](docs/PHASE3.md)
- Phase 4 implementation notes: [docs/PHASE4.md](docs/PHASE4.md)
- What Tsugite, Engawa's sibling app on the same site, reads from Engawa: [docs/TSUGITE_CONTRACT.md](docs/TSUGITE_CONTRACT.md)

## License

Code: [MPL-2.0](LICENSE). The bundled Shippori Mincho font subset is under the SIL Open Font License 1.1 ([OFL.txt](src/assets/fonts/OFL.txt)).
