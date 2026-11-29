# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.1.0] - 2026-11-29

### Added

- Added `sitemap.txt` and sitemap reference in `robots.txt` for search engine indexing.
- GNU AGPL v3 (`LICENSE` + `"license": "AGPL-3.0-or-later"` in `package.json`, linked in footer).
- Automatic `THIRD-PARTY-LICENSES.txt` generation in production builds via `rollup-plugin-license`.

### Removed

- Removed redundant `public/CNAME` file (custom domain is configured directly in GitHub Pages settings).

## [1.0.0] - 2026-11-29

### Added

- Local browser-based extraction of `Name`, `Device ID`, and `Local Key` from Tuya / Smart Life `preferences*.xml` files.
- Drag & drop and file picker support with search filter, one-click copy buttons, and minimal `.txt` block export.
- Custom domain configuration (`tuyakeyextractor.skillkiller.de`), key icon, and Open Graph metadata.
- Automated Vitest unit tests (including upstream regression cases) and Playwright E2E tests across Chromium, Firefox, and WebKit.
