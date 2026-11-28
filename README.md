# Tuya Key Extractor

A minimal, static web app that extracts **Device IDs** and **Local Keys** from `preferences*.xml` files extracted from `com.tuya.smartlife` (`3.6.1-70`).

Inspired by [MarkWattTech/TuyaKeyExtractor](https://github.com/MarkWattTech/TuyaKeyExtractor).

**Live:** https://tuyakeyextractor.skillkiller.de/

All XML parsing runs **100% locally in your browser** — no files or keys ever leave your PC.

## Development

```bash
npm install
npm run dev       # Start local dev server
npm test          # Run unit tests (Vitest)
npm run test:e2e  # Run browser E2E tests (Playwright: Chromium, Firefox, WebKit)
npm run build     # Build static bundle into dist/
```

## Release

Releases are triggered automatically when a new version in `package.json` is merged to `master`:

1. **Collect changes:** During development, add entries under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) following [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/).
2. **Prepare release PR:** Bump the version (`npm run bump:patch`, `bump:minor`, or `bump:major`) and move the `## [Unreleased]` entries into a new `## [X.Y.Z] - YYYY-MM-DD` section. `## [Unreleased]` must be empty for a release PR.
3. **Merge to `master`:** CI runs all unit/E2E tests and validates `CHANGELOG.md`. Once merged, the release workflow builds a byte-reproducible ZIP bundle, signs it with Sigstore (`actions/attest-build-provenance`), deploys to GitHub Pages, and publishes an immutable GitHub Release using only the extracted changelog section.

Verify a downloaded release bundle:

```bash
gh attestation verify tuya-key-extractor-vX.Y.Z.zip -R Skillkiller/TuyaKeyExtractor
```

