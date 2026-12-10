import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import { THEME_COLORS } from './src/prefs.ts';

// Served from https://nathan-long.com/lipsum/ (and username.github.io/lipsum/),
// so every asset URL must be prefixed with /lipsum/. See spec/architecture.md.
export const BASE = '/lipsum/';

export default defineConfig({
  base: BASE,
  build: {
    // The Data chunk has no dependencies to preload, so skip Vite's preload
    // helper and polyfill (about 1 KB on the Text tab's first load).
    modulePreload: false,
  },
  plugins: [
    VitePWA({
      // A new version activates and reloads on its own: the app has no
      // in-page state worth keeping (preferences live in localStorage).
      registerType: 'autoUpdate',
      // The install icons are fetched by the browser when installing; keep them
      // (over 100 KB each) out of the offline precache.
      includeManifestIcons: false,
      manifest: {
        name: 'Lipsum',
        short_name: 'Lipsum',
        description: 'Copy lorem ipsum placeholder text with one click.',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        background_color: THEME_COLORS.silver,
        theme_color: THEME_COLORS.silver,
        // Generated from the real key by `npm run icons` (scripts/icons.ts).
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Precache everything the app needs offline, fonts and grain included
        // (the default js/css/html would leave them out).
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,ico}'],
        // Install icons and the share image are fetched by the browser itself,
        // not needed offline, and large.
        globIgnores: ['og-image.jpg', 'icons/icon-*.png', 'apple-touch-icon.png'],
      },
    }),
  ],
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
