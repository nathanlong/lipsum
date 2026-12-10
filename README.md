# Lipsum

Lorem ipsum and fake US data, one click away. A small client-side web app, built like a piece of hardware: hover a row of keys to choose 1–5 words, 1–5 sentences or 1–4 paragraphs and click to copy, or click a row to copy a fake name, email, phone number, company or address.

**https://nathan-long.com/lipsum/**

- **Mouse:** hover to choose, click to copy.
- **Keyboard:** Tab into the keys, arrows to choose, Enter to copy.
- **Touch:** tap to choose, then the round copy key.
- **Data:** every row previews the exact value it copies; the knob shuffles them all. Fake data is safe by design: `example.com` emails, `555-01xx` phone numbers, real city/state/ZIP combinations on invented streets.
- On a wide screen Text and Data sit side by side; smaller screens get a text | data switch (`#data` links straight to it).
- Preferences (⚙): start with “Lorem ipsum…”, wrap paragraphs in `<p>`, silver or graphite, three accent colors, key clicks.
- Works offline and installs as an app. No tracking, no network requests beyond its own files.

## Development

Requires Node `26.5.1` (pinned in `.nvmrc`).

```sh
npm install
npm run dev        # http://localhost:5173/lipsum/ — the app
                   # http://localhost:5173/lipsum/bench.html — material bench (every component × state × theme, live contrast)
```

| Script | |
| --- | --- |
| `npm run dev` | Vite dev server (no service worker) |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build, service worker included |
| `npm test` | Unit tests (Vitest) |
| `npm run e2e` | End-to-end tests (Playwright: desktop Chromium, Firefox, WebKit, plus two phones); builds and serves the app itself. First run: `npx playwright install` |
| `npm run lint` / `npm run format` | Biome |
| `npm run icons` | Regenerate every icon and the share image from the real key (see below) |

### Icons

The favicons, app icons and `og-image.jpg` aren't drawn by hand: `npm run icons` renders a lit word key (and, for the share image, the whole device) with the app's own CSS in headless Chromium and writes them into `public/`. After changing the look, rerun it and commit the results.

## How it's built

Vite and vanilla TypeScript, with no runtime dependencies. Styles are plain CSS with `light-dark()` tokens, and every color pair is checked for WCAG contrast in the unit tests. The plan, design and behavior live in [`spec/`](spec/README.md); start there.

Deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`. Pull requests run lint, unit tests, the build and the e2e suite (`ci.yml`).

## Credits

Fonts: [Jost](https://github.com/indestructible-type/Jost) by The Jost Project Authors and [Departure Mono](https://departuremono.com) by Helena Zhang, both under the SIL Open Font License (`src/assets/fonts/`).
