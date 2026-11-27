# Tuya Key Extractor

A minimal, static web app that extracts **Device IDs** and **Local Keys** from `preferences*.xml` files extracted from `com.tuya.smartlife` (`3.6.1-70`).

Inspired by [MarkWattTech/TuyaKeyExtractor](https://github.com/MarkWattTech/TuyaKeyExtractor).

**Live:** https://skillkiller.github.io/TuyaKeyExtractor/

All XML parsing runs **100% locally in your browser** — no files or keys ever leave your PC.

## Development

```bash
npm install
npm run dev       # Start local dev server
npm test          # Run unit tests (Vitest)
npm run test:e2e  # Run browser E2E tests (Playwright: Chromium, Firefox, WebKit)
npm run build     # Build static bundle into dist/
```
