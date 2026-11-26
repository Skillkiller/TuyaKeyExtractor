import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  plugins: [react()],
  // Für GitHub Pages unter https://<user>.github.io/TuyaKeyExtractor/
  base: command === 'build' ? '/TuyaKeyExtractor/' : '/',
}));
