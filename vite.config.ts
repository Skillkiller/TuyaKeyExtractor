import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function getAppVersion(): string {
  const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as {
    version?: string;
  };
  return pkg.version ?? '1.0.0';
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

function buildOnlyCspPlugin(): Plugin {
  return {
    name: 'build-only-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '    <link rel="canonical"',
        '    <meta http-equiv="Content-Security-Policy" content="default-src \'self\'; connect-src \'none\';" />\n    <link rel="canonical"'
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), buildOnlyCspPlugin()],
  // Relative paths so both custom domains and subpath self-hosting work
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(getAppVersion()),
    __COMMIT_HASH__: JSON.stringify(getCommitHash()),
  },
});
