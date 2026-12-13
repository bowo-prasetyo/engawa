# Engawa (縁側)

A calm sanctuary for unhurried presence: a private journal with daily wisdom cards, a procedural soundscape, and a tea house where everyone who visits at the same hour breathes in the same rhythm, kept in step by the clock rather than by any connection. It runs entirely in the browser, stores everything on your device, and never connects visitors to each other.

Engawa is not a crisis or counseling service.

**Status:** Phase 1 (journal, cards, soundscape, support page, offline use) and Phase 2 (the tea house's Shared Hours) are live. Phase 3, an optional passphrase lock for the journal, is built. See the roadmap in the design document.

## Development

Requires Node.js 22.

```bash
npm install
npm run dev      # local server with hot reload
npm run check    # data validation, tests and production build
```

`npm run fonts` rebuilds the self-hosted font subset after you change UI strings or prompts (needs Python with `fonttools` and `brotli`).

## Contributing content

Wisdom cards live in `public/data/prompts.json` (English, Japanese and Indonesian are all required). Support resources live in `public/data/support.json` and are shown only after a maintainer has checked them against an official source. The tea house's lit hours live in `public/data/hours.json`. `npm run validate:data` checks all three.

## Documents

- Design document: [docs/DESIGN.md](docs/DESIGN.md)
- Phase 1 implementation notes: [docs/PHASE1.md](docs/PHASE1.md)
- Phase 2 implementation notes: [docs/PHASE2.md](docs/PHASE2.md)
- Phase 3 implementation notes: [docs/PHASE3.md](docs/PHASE3.md)

## License

Code: [MPL-2.0](LICENSE). The bundled Shippori Mincho font subset is under the SIL Open Font License 1.1 ([OFL.txt](src/assets/fonts/OFL.txt)).
