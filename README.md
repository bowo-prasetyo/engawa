# Engawa (縁側)

A calm, decentralized sanctuary for unhurried human presence: a private journal, a silent tea house, and short one-to-one conversations between strangers. It runs entirely in the browser and is hosted as static files on GitHub Pages.

Engawa is not a crisis or counseling service.

**Status:** Phase 1, the solo sanctuary: a private journal with daily wisdom cards and a procedural soundscape, working offline. Shared rooms come later.

## Development

Requires Node.js 22.

```bash
npm install
npm run dev      # local server with hot reload
npm run check    # data validation, tests and production build
```

`npm run fonts` rebuilds the self-hosted font subset after you change UI strings or prompts (needs Python with `fonttools` and `brotli`).

## Contributing content

Wisdom cards live in `public/data/prompts.json` (English, Japanese and Indonesian are all required). Support resources live in `public/data/support.json` and are shown only after a maintainer has checked them against an official source. `npm run validate:data` checks both.

## Documents

- Design document: [docs/DESIGN.md](docs/DESIGN.md)
- Phase 1 implementation notes: [docs/PHASE1.md](docs/PHASE1.md)

## License

Code: [MPL-2.0](LICENSE). The bundled Shippori Mincho font subset is under the SIL Open Font License 1.1 ([OFL.txt](src/assets/fonts/OFL.txt)).
