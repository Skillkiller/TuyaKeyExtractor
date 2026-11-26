import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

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

export default defineConfig(({ command }) => ({
  plugins: [react()],
  // For GitHub Pages at https://Skillkiller.github.io/TuyaKeyExtractor/
  base: command === 'build' ? '/TuyaKeyExtractor/' : '/',
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '1.0.0'),
    __COMMIT_HASH__: JSON.stringify(getCommitHash()),
  },
}));
