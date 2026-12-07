# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.3.0] - 2026-12-07

### Added

- Open-by-default `How to use` guide above the dropzone.
- Build-time HTML prerendering into `dist/index.html` with `hydrateRoot` support in `src/main.tsx`.
- `WebApplication` JSON-LD structured data and refined title/description metadata in `index.html`.

### Fixed

- Replaced `oklch(...)` theme tokens with sRGB hex/RGBA values in `src/index.css` to prevent a brief red border flash during CSS loading in Firefox dark mode.
- Added `<meta name="color-scheme" content="light dark" />` to `index.html` to prevent a white flash before stylesheets load in dark mode.
- Reset `DeviceTable` search state via React `key` on file change instead of an effect, preventing a race condition in WebKit.

## [1.2.0] - 2026-12-07

### Changed

- Redesigned the web interface with shadcn/ui components and Tailwind CSS v4 while preserving zero external runtime dependencies and strict CSP (`default-src 'self'; connect-src 'none'`).
- Expanded the initial dropzone across the main area with window-wide drag & drop support, and collapsed it into a compact bar once a file is loaded.
- Replaced the static status badge in the header with a live file status indicator (`Waiting for file` / loaded filename).
- Refactored UI layout into `Header`, `Footer`, and a self-contained `DeviceTable` component.

### Added

- Visual warning during drag when non-XML MIME metadata is detected on the dragged file.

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
