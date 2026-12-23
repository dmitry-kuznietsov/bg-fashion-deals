import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Never copy the legacy public directory, which may contain a local price-history.json.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  publicDir: 'studio-public',
  base: process.env.GITHUB_ACTIONS ? '/bg-fashion-deals/' : './',
  build: mode === 'portable' ? {
    modulePreload: false,
    assetsInlineLimit: 12 * 1024 * 1024,
    cssCodeSplit: false,
    outDir: 'dist-portable',
  } : { assetsInlineLimit: 0 },
}));
