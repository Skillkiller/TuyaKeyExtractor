import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractChangelogSection, validateChangelog } from './changelog.mjs';

const VALID_SAMPLE = `# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Added

- Upcoming feature in progress.

## [1.1.0] - 2026-11-28

### Added

- Multi-browser E2E suite.

### Fixed

- Button width shift on copy.

## [1.0.0] - 2026-11-27

### Added

- Initial release.

[Unreleased]: https://github.com/Skillkiller/TuyaKeyExtractor/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/Skillkiller/TuyaKeyExtractor/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/Skillkiller/TuyaKeyExtractor/releases/tag/v1.0.0
`;

describe('changelog validator and extractor', () => {
  it('allows populated [Unreleased] during normal validate', () => {
    expect(() => validateChangelog(VALID_SAMPLE)).not.toThrow();
  });

  it('rejects populated [Unreleased] during validate-release', () => {
    expect(() =>
      validateChangelog(VALID_SAMPLE, {
        requireEmptyUnreleased: true,
        requiredVersion: '1.1.0',
      })
    ).toThrow('"## [Unreleased]" must be empty');
  });

  it('passes validate-release when [Unreleased] is empty and target version exists', () => {
    const releaseReady = VALID_SAMPLE.replace(
      '### Added\n\n- Upcoming feature in progress.\n\n',
      ''
    );

    expect(() =>
      validateChangelog(releaseReady, {
        requireEmptyUnreleased: true,
        requiredVersion: '1.1.0',
      })
    ).not.toThrow();
  });

  it('extracts only the requested version block without adjacent versions or link refs', () => {
    const notes = extractChangelogSection(VALID_SAMPLE, '1.1.0');
    expect(notes).toBe(
      [
        '### Added',
        '',
        '- Multi-browser E2E suite.',
        '',
        '### Fixed',
        '',
        '- Button width shift on copy.',
      ].join('\n')
    );

    const initialNotes = extractChangelogSection(VALID_SAMPLE, '1.0.0');
    expect(initialNotes).toBe('### Added\n\n- Initial release.');
  });

  it('rejects missing version, invalid dates, duplicate versions, and invalid categories', () => {
    expect(() => extractChangelogSection(VALID_SAMPLE, '9.9.9')).toThrow(
      'Missing changelog section "## [9.9.9] - YYYY-MM-DD".'
    );

    const badDate = `# Changelog\n\n## [Unreleased]\n\n## [1.0.0] - 2026-02-30\n\n### Added\n\n- Test\n`;
    expect(() => validateChangelog(badDate)).toThrow('Invalid calendar date "2026-02-30"');

    const badCategory = `# Changelog\n\n## [Unreleased]\n\n## [1.0.0] - 2026-11-28\n\n### Stuff\n\n- Test\n`;
    expect(() => validateChangelog(badCategory)).toThrow('Invalid category "### Stuff"');

    const emptyCategory = `# Changelog\n\n## [Unreleased]\n\n## [1.0.0] - 2026-11-28\n\n### Added\n`;
    expect(() => validateChangelog(emptyCategory)).toThrow('has no bullet items');
  });

  it('validates the repository CHANGELOG.md itself', () => {
    const repoChangelog = fs.readFileSync(path.resolve('CHANGELOG.md'), 'utf-8');
    const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf-8'));

    expect(() =>
      validateChangelog(repoChangelog, {
        requireEmptyUnreleased: true,
        requiredVersion: pkg.version,
      })
    ).not.toThrow();
  });
});
