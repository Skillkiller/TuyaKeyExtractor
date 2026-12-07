import { execSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createElement, StrictMode, type ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { build, defineConfig, type Plugin } from 'vite';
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
const sharedDefines = {
  __APP_VERSION__: JSON.stringify(pkgMeta.version),
  __APP_LICENSE__: JSON.stringify(pkgMeta.license),
  __COMMIT_HASH__: JSON.stringify(getCommitHash()),
};

function prerenderPlugin(): Plugin {
  return {
    name: 'prerender-root',
    apply: 'build',
    async closeBundle() {
      const distDir = path.join(import.meta.dirname, 'dist');
      const indexHtmlPath = path.join(distDir, 'index.html');
      const ssrOutDir = path.join(import.meta.dirname, 'node_modules', '.vite-ssr-prerender');

      try {
        await build({
          configFile: false,
          logLevel: 'silent',
          plugins: [react()],
          define: sharedDefines,
          build: {
            ssr: path.join(import.meta.dirname, 'src', 'App.tsx'),
            outDir: ssrOutDir,
            emptyOutDir: true,
            rollupOptions: {
              output: {
                format: 'es',
                entryFileNames: 'app.mjs',
              },
            },
          },
        });

        const ssrModuleUrl = `${pathToFileURL(path.join(ssrOutDir, 'app.mjs')).href}?t=${Date.now()}`;
        const { default: App } = (await import(ssrModuleUrl)) as { default: ComponentType };
        const renderedHtml = renderToString(
          createElement(StrictMode, null, createElement(App))
        );

        const html = readFileSync(indexHtmlPath, 'utf-8');
        if (!html.includes('<div id="root"></div>')) {
          throw new Error('Failed to prerender: <div id="root"></div> not found in dist/index.html.');
        }
        writeFileSync(indexHtmlPath, html.replace('<div id="root"></div>', `<div id="root">${renderedHtml}</div>`));
      } finally {
        rmSync(ssrOutDir, { recursive: true, force: true });
      }
    },
  };
}

export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
    buildOnlyCspPlugin(),
    prerenderPlugin(),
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
  define: sharedDefines,
});
