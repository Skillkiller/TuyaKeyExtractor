import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import license from 'rollup-plugin-license';

function getPackageMeta(): { version: string; license: string } {
  const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as {
    version?: string;
    license?: string;
  };
  return {
    version: pkg.version ?? '1.0.0',
    license: pkg.license ?? 'AGPL-3.0-or-later',
  };
}

function getCommitHash(): string {
  if (process.env.GITHUB_SHA) {
    return process.env.GITHUB_SHA.slice(0, 7);
  }
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'dev';
  }
}

const HEAD_OPEN_RE = /<head(?=\s|>)([^>]*)>/i;
const CSP_META_TAG =
  '\n    <meta http-equiv="Content-Security-Policy" content="default-src \'self\'; connect-src \'none\';" />';

function buildOnlyCspPlugin(): Plugin {
  return {
    name: 'build-only-csp',
    apply: 'build',
    transformIndexHtml(html) {
      if (!HEAD_OPEN_RE.test(html)) {
        throw new Error('Failed to inject CSP meta tag: <head> element not found.');
      }
      return html.replace(HEAD_OPEN_RE, (match) => `${match}${CSP_META_TAG}`);
    },
  };
}

const pkgMeta = getPackageMeta();

export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
    buildOnlyCspPlugin(),
    {
      ...license({
        thirdParty: {
          output: path.join(import.meta.dirname, 'dist', 'THIRD-PARTY-LICENSES.txt'),
        },
      }),
      apply: 'build',
    },
  ],
  // Relative paths so both custom domains and subpath self-hosting work
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkgMeta.version),
    __APP_LICENSE__: JSON.stringify(pkgMeta.license),
    __COMMIT_HASH__: JSON.stringify(getCommitHash()),
  },
});
