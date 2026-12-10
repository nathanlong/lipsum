# Architecture & Setup

## Stack

| Concern            | Choice                                     | Why                                                                             |
| ------------------ | ------------------------------------------ | ------------------------------------------------------------------------------- |
| Build / dev server | **Vite** (`vanilla-ts` template)           | Instant dev server, optimized static build, first-class plugin ecosystem (PWA). |
| Language           | **TypeScript** (strict)                    | Catches errors in the selection/keyboard logic at low cost.                     |
| UI                 | **No framework**: DOM APIs + CSS           | The whole UI is one widget plus a dialog. A framework would outweigh the app.   |
| Unit tests         | **Vitest**                                 | Shares Vite config; tests the pure text generator and selection logic.          |
| E2E tests          | **Playwright**                             | Verifies hover/tap/keyboard → clipboard in real browsers.                       |
| Lint + format      | **Biome**                                  | A single fast tool in place of ESLint + Prettier.                               |
| PWA                | **vite-plugin-pwa** (Workbox `generateSW`) | Generates the manifest and a precaching service worker.                         |
| Package manager    | **npm**                                    | Nothing extra to install; Node version pinned in `.nvmrc` to an exact current-LTS release (`26.5.1`). It has to be exact: asdf's `legacy_version_file` reads `.nvmrc` literally, and a bare `26` fails.        |
| Hosting            | **GitHub Pages** via Actions               | Free, HTTPS (required by the Clipboard API and service workers).                |

There are no runtime dependencies (in particular, no Faker; see data.md). The initial bundle for the Text tab should stay well under 20 KB gzipped, excluding icons. The lazy-loaded Data chunk should stay under ~15 KB gzipped.

## Project layout

```
.
├── index.html
├── bench.html           # dev-only material bench (design.md); not in production build
├── src/
│   ├── main.ts          # bootstraps: load prefs, apply theme, mount grid
│   ├── corpus.ts        # lorem ipsum word list + canonical opening sentence
│   ├── generator.ts     # pure: generate(unit, count, opts, rng) → string
│   ├── rng.ts           # Rng type, seeded() PRNG, randInt/pick (shared with Data tab)
│   ├── selection.ts     # pure: selection state + keyboard navigation model
│   ├── grid.ts          # DOM: renders bars, wires pointer/keyboard events
│   ├── clipboard.ts     # writeText with execCommand fallback
│   ├── prefs.ts         # load/save/validate preferences (localStorage)
│   ├── prefs-dialog.ts  # <dialog> UI for preferences
│   ├── appearance.ts    # apply theme/accent to <html> and theme-color metas
│   ├── sound.ts         # synthesized key clicks (Web Audio)
│   ├── tabs.ts          # Text/Data tab bar, URL hash sync
│   ├── data/            # lazy-loaded Data tab chunk (see data.md)
│   │   ├── names.ts, places.ts, company.ts, …   # curated word lists
│   │   ├── generators.ts  # pure: makePerson, makeAddress, single-value types
│   │   └── data-list.ts   # DOM: preview rows, click-to-copy
│   ├── icons.ts         # inline SVG pictograms (settings, pixel check)
│   ├── bench/           # dev-only bench script, styles, contrast math + required pairs
│   ├── styles/          # main.css → fonts, tokens, base, materials, components (see design.md)
│   └── assets/
│       ├── textures/    # grain-dark.webp, grain-light.webp
│       └── fonts/       # self-hosted WOFF2 subsets + their OFL licenses
├── public/
│   └── icons/           # PWA icons (192, 512, maskable), favicon.svg
├── tests/               # Vitest unit tests (*.test.ts)
├── e2e/                 # Playwright specs
├── .github/workflows/
│   ├── ci.yml           # PRs: lint, unit tests, build, e2e
│   └── deploy.yml       # main: lint, unit tests, build, deploy
├── vite.config.ts
├── playwright.config.ts
├── biome.json
├── tsconfig.json
└── .nvmrc
```

Keep pure logic (`generator`, `selection`, `prefs` validation) free of DOM access so it can be unit tested without a browser.

## Configuration notes

### Base path

The site is served from `/lipsum/` on both `username.github.io` and `nathan-long.com`. In `vite.config.ts`:

```ts
export default defineConfig({
  base: '/lipsum/',
  plugins: [
    VitePWA({
      /* see below */
    }),
  ],
});
```

**This repo does not need a `CNAME` file.** The custom domain belongs to the user site repo (`username.github.io`), and project pages inherit it automatically.

### PWA

- `registerType: 'autoUpdate'`. A new version activates and reloads the page on its own. That's acceptable because the app has no in-page state worth keeping (preferences live in `localStorage`).
- **Precache everything:** set `workbox.globPatterns` to `['**/*.{js,css,html,svg,png,webp,woff2}']`. The default (`js,css,html`) would leave the fonts and grain textures out, so the app would break offline.
- Manifest: `name: "Lipsum"`, `start_url: '/lipsum/'`, `scope: '/lipsum/'`, `display: 'standalone'`, `background_color`/`theme_color` from the silver `--table` token.
- Because the manifest has only one theme color, `index.html` also has two `<meta name="theme-color">` tags with `media="(prefers-color-scheme: light|dark)"`, so the browser chrome matches each theme.
- The service worker scope is limited to `/lipsum/`, so it cannot interfere with the rest of nathan-long.com.

### Scripts

```jsonc
{
  "dev": "vite",
  "build": "tsc --noEmit && vite build",
  "preview": "vite preview",
  "test": "vitest run",
  "test:watch": "vitest",
  "e2e": "playwright test",
  "lint": "biome check .",
  "format": "biome format --write ."
}
```

`playwright.config.ts` runs against `vite preview` (production build, correct base path), with `webServer` configured to start it.

- Clipboard assertions run in Chromium with `permissions: ['clipboard-read', 'clipboard-write']`. Firefox and WebKit can't read the clipboard reliably in tests, so there they assert the confirmation UI instead.
- Touch specs (`e2e/touch.spec.ts`) run in two phone projects: `touch-chromium` (Pixel 7, reads the clipboard, drives finger drags through CDP) and `touch-webkit` (iPhone SE, 320 × 568, the smallest supported size). The axe scan runs in them too, so the touch layout and copy key are scanned. Desktop projects skip the touch spec.
- Include `@axe-core/playwright` scans of each tab and the open preferences dialog.

## Deployment

One-time repo setup: **Settings → Pages → Source: GitHub Actions**.

`.github/workflows/deploy.yml`:

1. Trigger on push to `main` (and `workflow_dispatch`).
2. **Build job**: checkout → `actions/setup-node` (reads `.nvmrc`, npm cache) → `npm ci` → `npm run lint` → `npm test` → `npm run build` → `actions/configure-pages` → `actions/upload-pages-artifact` (path `dist`).
3. **Deploy job**: `actions/deploy-pages`, with `pages: write` and `id-token: write` permissions and the `github-pages` environment.

`.github/workflows/ci.yml` runs on pull requests: the same lint/test/build steps, then the Playwright e2e suite. The suite lives only in CI on PRs, so a Playwright browser install doesn't slow down every deploy. It can move into the deploy gate later if that turns out to be worth it.

## Browser support

Recent versions of evergreen browsers (Chrome, Edge, Firefox, Safari, iOS Safari). The app depends on: Pointer Events, `navigator.clipboard.writeText` (with fallback), `<dialog>`, CSS custom properties, `prefers-color-scheme`, dynamic viewport units (`dvh`).
