import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ALLOWED_CATEGORIES = new Set([
  'Added',
  'Changed',
  'Deprecated',
  'Removed',
  'Fixed',
  'Security',
]);

const UNRELEASED_RE = /^## \[Unreleased\]\s*$/;
const VERSION_HEADER_RE = /^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})(?:\s+\[YANKED\])?\s*$/;
const CATEGORY_RE = /^### ([A-Za-z]+)\s*$/;
const LINK_REF_RE = /^\[[^\]]+\]:\s+https?:\/\/\S+\s*$/;

function isValidCalendarDate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function stripCommentsAndBlankLines(lines) {
  const withoutComments = lines.join('\n').replace(/<!--[\s\S]*?-->/g, '');
  return withoutComments
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/**
 * Parses and validates CHANGELOG.md against the Keep a Changelog 1.1.0 schema.
 */
export function parseChangelog(markdown) {
  const lines = markdown.split(/\r?\n/);
  const errors = [];

  if (!lines.some((line) => line.trim() === '# Changelog')) {
    errors.push('Missing top-level "# Changelog" heading.');
  }

  let unreleasedLines = null;
  const releases = new Map();
  let currentSection = null;
  let currentCategory = null;
  let currentCategoryHasItems = false;

  const finalizeCategory = () => {
    if (currentCategory && !currentCategoryHasItems) {
      errors.push(`Category "### ${currentCategory}" in "${currentSection}" has no bullet items.`);
    }
    currentCategory = null;
    currentCategoryHasItems = false;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();

    if (LINK_REF_RE.test(trimmed)) {
      finalizeCategory();
      currentSection = null;
      continue;
    }

    if (trimmed.startsWith('## ')) {
      finalizeCategory();

      if (UNRELEASED_RE.test(trimmed)) {
        if (unreleasedLines !== null) {
          errors.push('Duplicate "## [Unreleased]" section.');
        }
        unreleasedLines = [];
        currentSection = 'Unreleased';
        continue;
      }

      const versionMatch = VERSION_HEADER_RE.exec(trimmed);
      if (!versionMatch) {
        errors.push(`Invalid version heading on line ${i + 1}: "${trimmed}". Expected "## [X.Y.Z] - YYYY-MM-DD".`);
        currentSection = null;
        continue;
      }

      const [, version, dateStr] = versionMatch;
      if (!isValidCalendarDate(dateStr)) {
        errors.push(`Invalid calendar date "${dateStr}" for version ${version}.`);
      }
      if (releases.has(version)) {
        errors.push(`Duplicate version section for ${version}.`);
      }

      const entry = { version, date: dateStr, lines: [], categories: new Set() };
      releases.set(version, entry);
      currentSection = version;
      continue;
    }

    if (!currentSection) {
      continue;
    }

    if (currentSection === 'Unreleased') {
      unreleasedLines.push(line);
    } else {
      releases.get(currentSection).lines.push(line);
    }

    if (trimmed.startsWith('### ')) {
      finalizeCategory();
      const catMatch = CATEGORY_RE.exec(trimmed);
      if (!catMatch || !ALLOWED_CATEGORIES.has(catMatch[1])) {
        errors.push(
          `Invalid category "${trimmed}" in "${currentSection}". Allowed: ${Array.from(ALLOWED_CATEGORIES).join(', ')}.`
        );
        continue;
      }

      const category = catMatch[1];
      if (currentSection !== 'Unreleased') {
        const release = releases.get(currentSection);
        if (release.categories.has(category)) {
          errors.push(`Duplicate category "### ${category}" in version ${currentSection}.`);
        }
        release.categories.add(category);
      }

      currentCategory = category;
      currentCategoryHasItems = false;
      continue;
    }

    if (trimmed.startsWith('- ')) {
      if (!currentCategory) {
        errors.push(`Bullet item on line ${i + 1} in "${currentSection}" must be under a "### Category" heading.`);
      } else {
        currentCategoryHasItems = true;
      }
    }
  }

  finalizeCategory();

  if (unreleasedLines === null) {
    errors.push('Missing "## [Unreleased]" section.');
  }

  for (const [version, release] of releases.entries()) {
    if (stripCommentsAndBlankLines(release.lines).length === 0) {
      errors.push(`Version section "## [${version}]" must not be empty.`);
    }
  }

  const unreleasedContent = unreleasedLines ? stripCommentsAndBlankLines(unreleasedLines) : [];
  return {
    errors,
    hasUnreleasedChanges: unreleasedContent.length > 0,
    releases,
  };
}

export function validateChangelog(markdown, options = {}) {
  const { requireEmptyUnreleased = false, requiredVersion = null } = options;
  const parsed = parseChangelog(markdown);
  const errors = [...parsed.errors];

  if (requireEmptyUnreleased && parsed.hasUnreleasedChanges) {
    errors.push('"## [Unreleased]" must be empty when releasing a new version.');
  }

  if (requiredVersion && !parsed.releases.has(requiredVersion)) {
    errors.push(`Missing changelog section "## [${requiredVersion}] - YYYY-MM-DD".`);
  }

  if (errors.length > 0) {
    throw new Error(errors.join('\n'));
  }

  return parsed;
}

export function extractChangelogSection(markdown, version) {
  const parsed = validateChangelog(markdown, { requiredVersion: version });
  const sectionLines = parsed.releases.get(version).lines;

  let start = 0;
  while (start < sectionLines.length && sectionLines[start].trim() === '') {
    start += 1;
  }

  let end = sectionLines.length - 1;
  while (end >= start && sectionLines[end].trim() === '') {
    end -= 1;
  }

  const body = sectionLines.slice(start, end + 1).join('\n');
  if (!body) {
    throw new Error(`Changelog section for version ${version} is empty.`);
  }
  return body;
}

function runCli() {
  const [command, arg] = process.argv.slice(2);
  const rootDir = process.cwd();
  const changelogPath = path.join(rootDir, 'CHANGELOG.md');
  const pkgPath = path.join(rootDir, 'package.json');

  const markdown = fs.readFileSync(changelogPath, 'utf-8');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));

  if (command === 'validate') {
    validateChangelog(markdown);
    console.log('CHANGELOG.md format is valid.');
    return;
  }

  if (command === 'validate-release') {
    validateChangelog(markdown, {
      requireEmptyUnreleased: true,
      requiredVersion: pkg.version,
    });
    console.log(`CHANGELOG.md is ready for release ${pkg.version}.`);
    return;
  }

  if (command === 'extract') {
    const version = arg || pkg.version;
    process.stdout.write(`${extractChangelogSection(markdown, version)}\n`);
    return;
  }

  console.error('Usage: node scripts/changelog.mjs <validate|validate-release|extract [version]>');
  process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    runCli();
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
