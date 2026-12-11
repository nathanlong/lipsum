# Development Plan

Each milestone should be shippable on its own. Deploy from the first milestone so the hosting path is proven early.

## M0 — Scaffold & deploy pipeline

- `git init`, create the GitHub repo `lipsum`.
- `npm create vite@latest . -- --template vanilla-ts`; strip the demo code.
- Add `.nvmrc`, Biome, Vitest, strict `tsconfig`.
- Set `base: '/lipsum/'` in `vite.config.ts`.
- Add `.github/workflows/deploy.yml` (main) and `ci.yml` (PRs); set Pages source to GitHub Actions.
- Add `.gitignore` covering `node_modules`, `dist`, and the reference photos in `jk-src/` (design.md).

**Done when:** a placeholder page loads at https://nathan-long.com/lipsum/ with its CSS/JS (no 404s from a wrong base path), and CI runs lint + test + build on PRs and on `main`.

## M1 — Text generator

- `corpus.ts`, `generator.ts` with an injected RNG.
- Unit tests (seeded RNG): exact word counts; Title Case for words; sentence/paragraph counts; capitalization and punctuation; the "Lorem ipsum" opening, including truncation for 1–4 words (`Lorem Ipsum` in words mode); HTML paragraph wrapping.

**Done when:** `npm test` covers every unit × option combination.

## M2 — Design system & material bench

- Move the grain tiles to `src/assets/textures/`; keep the product photos out of the repo (see design.md).
- `tokens.css` (silver + graphite), `materials.css` recipes: chassis, keycap (square / flat / tall / round), display, slide switch, knurled knob.
- Self-hosted, subset fonts (Jost + Departure Mono).
- Dev-only `bench.html` showing every component × state (rest, hover, selected, pressed, focus, disabled) × theme.
- The bench shows the measured contrast for every pair in design.md → Contrast requirements, for each theme × accent. It also shows the reduced-motion, increased-contrast and forced-colors variants.

**Done when:** the bench page looks like a convincing aluminum-and-keycap object in both themes, every pair in the contrast table passes (text 4.5:1, key outlines / lit-vs-unlit / focus 3:1), and the materials cost ≤ 60 KB in total (textures + fonts + CSS).

## M3 — Key grid: mouse, keyboard, clipboard

- Assemble the device from the M2 components: chassis, display, the 5/5/4 keys, fitted to the viewport (design.md → Responsive).
- `selection.ts` holds the state model (group, count) and the keyboard navigation model, with unit tests.
- **Semantics from the start:** listbox/groups/options, roving `tabindex`, the `role="status"` region, `:focus-visible` ring.
- Pointer hover selection, click to copy, "Copied" confirmation. Keyboard: arrows/Home/End/Enter/Space/Escape (behavior.md).
- `clipboard.ts` with fallback; generation stays synchronous inside the event handler.
- Playwright setup (`ci.yml`), with the first specs: hover → click → clipboard contents; keyboard → Enter → clipboard contents; an axe scan.

**Done when:** on desktop, both mouse and keyboard copy the right amount, the display matches what was copied, and e2e + axe pass in CI.

## M4 — Touch

- Branch on `pointerType`: tap selects; raise the round **copy** key; drag-to-select; tap outside clears; pen follows touch unless it hovers.
- Short-landscape two-column layout; check 24 px minimum targets at 320 × 568.
- E2E touch project (`hasTouch`): tap → copy key → clipboard.
- Test on a real iOS Safari and Android Chrome device as well as in devtools emulation.

**Done when:** on a phone (portrait and landscape) you can select an amount, see it on the display, and copy with the copy key. The page never scrolls or gets stuck while you drag across the keys.

## M5 — Accessibility audit

The semantics were built in M3. This milestone is the audit pass.

- VoiceOver on macOS (Safari) and iOS: names, roles, selection, copy announcements; no announcement spam on hover.
- Windows High Contrast / `forced-colors`, `prefers-contrast: more`, `prefers-reduced-motion`.
- 400 % zoom / 320 px reflow, text-spacing override, 24 px targets.
- Fix findings; add regression e2e specs where possible.

**Done when:** the whole flow works without a mouse and is announced correctly by VoiceOver; it stays usable in forced colors and at 400 % zoom; axe reports no violations.

## M6 — Preferences & themes

- `prefs.ts` (load/validate/save) with unit tests.
- `<dialog>` UI styled as the back panel; silver/graphite theme switching; the inline pre-paint theme script.
- Whimsy preferences: accent color (orange/navy/ochre, per-theme shades), key clicks (Web Audio, default on).
- E2E: a preference changes the copied output; axe scan of the open dialog; focus returns to ⚙ on close.
- Feed the preferences into `generate()`.

**Done when:** preferences persist across reloads, change the copied output, and switching themes has no flash.

## M7 — PWA

- `vite-plugin-pwa` config with the manifest and icons (192, 512, maskable, favicon.svg).
- Icons, favicons and the share image are rendered from a lit word key by `npm run icons` (architecture.md → Icons), so they follow the style and regenerate with one command.

**Done when:** Chrome reports no installability errors (Lighthouse's PWA audit has been retired; `e2e/pwa.spec.ts` asks Chrome directly), and with the network offline a reload still works and copying still works.

## M8 — Polish

- Fill any gaps in the e2e suite (each earlier milestone adds its own specs).
- Whimsy pass: idle display ticker (`aria-hidden`, stops on any input), loose screws (click to unscrew; they fall out), haptics on copy. Motion is disabled under reduced motion.
- Lighthouse pass (performance, a11y, best practices ≥ 95); check bundle size.
- Meta tags (title, description, Open Graph), README.

**Done when:** e2e passes in CI, and the Lighthouse targets are met on the deployed site.

## M9 — Tabs + Data tab (Person & contact, Address)

- `tabs.ts`: ARIA tab bar, `#text`/`#data` hash sync, last-used tab in `lipsum:ui`.
- Curate the word lists: names, area codes, ~150-place table, street parts, company and job-title parts.
- `src/data/generators.ts` with `makePerson` / `makeAddress` + the 12 single-value types (username was dropped).
- Unit tests, including the safety rules in data.md (reserved email domains and phone range, consistent city/state/ZIP).
- Layout change (decided at M9): when the viewport fits both (≥ 860 × 561), show Text and Data side by side with no switch; the switch only appears on smaller screens.
- Data list UI (long flat keys with tape-label values, slide-switch tabs, knurled shuffle knob with scramble-then-reveal): preview rows, click/tap to copy, refresh after copy, Shuffle all, keyboard (Up/Down/Home/End/Enter/R).
- Lazy-load the Data chunk with a loading/error state; check that the PWA precaches it.
- E2E: switch tabs, copy an email, assert the clipboard matches the preview and the row refreshes.

**Done when:** every v1 type copies correctly with mouse, touch and keyboard; `/lipsum/#data` opens the Data tab; it works offline; the Text tab's initial bundle hasn't grown beyond the tab bar.

## Beyond v1

M0–M9 is the initial build. Records and other ideas are collected in [future.md](future.md).

**M10 — Open the case** (easter egg: internals, secret firmwares) is specified in [extras.md](extras.md#m10--open-the-case).
