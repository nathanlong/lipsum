# Visual Design

**Direction:** the app is a small hardware instrument, not a web page. It is in the spirit of teenage engineering: anodized aluminum, chunky keycaps you want to press, a black display, one loud accent color. The layout follows Scandinavian restraint: lots of air, lowercase labels, nothing decorative that doesn't also do a job. A few whimsical details reward people who play with it.

Reference images are in `jk-src/` (OP-1 field, TP-7, EP-133, the TE website).

## Principles

1. **An object, not a page.** The UI is one device sitting on a soft gray surface. Every control looks like it could be manufactured.
2. **One light source.** Light comes from the top left. Every highlight, bevel and shadow agrees with it.
3. **Raised and recessed.** Keys sit in recessed trays; their caps protrude and cast shadows. Every press is physical: caps sink, shadows tighten, and they spring back. Nothing simply changes color.
4. **One accent.** The accent (signal orange by default) marks selection and action. Everything else is aluminum, cream, black and ink.
5. **Quiet type, loud display.** Labels are small, lowercase and gray, like silkscreen printing. The black display holds the text that matters.
6. **Whimsy in the details.** Small surprises only (see below). They never get in the way of copying text fast.

### Homage, not copy

Use the _feeling_ of these products, not their identity:

- No TE logo, product names or model-number naming in their pattern.
- Not their proprietary typeface.
- No pixel-for-pixel copies of OP-1, TP-7 or EP-133 layouts.

The product photos in `jk-src/` are copyrighted reference material. Keep them **out of the build** and out of the public repo (add `jk-src/*.webp` except the grain files to `.gitignore`, or move the grains to `src/assets/textures/` and ignore `jk-src/` entirely).

## Anatomy: how the existing UI becomes hardware

```
 ┌──────────────────────────────────────┐   ← aluminum chassis, screws in corners
 │ lipsum                 ◉ text ○ data │   ← silkscreen wordmark · tab = slide switch
 │ ┌──────────────────────────────────┐ │
 │ │ COPY 3 SENTENCES          [S 03] │ │   ← black display (status label)
 │ └──────────────────────────────────┘ │
 │  01   02   03   04   05              │   ← silkscreen numbering
 │ [▪]  [▪]  [▪]  [▪]  [▪]   words      │   ← 5 small square keycaps
 │ [═════════════════════]   sentences  │   ← 5 low, wide sentence keys
 │ [═════════════════════]              │
 │ [═════════════════════]              │
 │ [═════════════════════]              │
 │ [═════════════════════]              │
 │ [█████████████████████]   paragraphs │   ← 4 tall paragraph keys
 │ [█████████████████████]              │
 │ [█████████████████████]              │
 │ [█████████████████████]              │
 │                                      │
 │  ⚙              (●)                  │   ← prefs key · round orange copy key (touch only)
 │                 copy                 │   ← its label is printed on the chassis, not the key
 └──────────────────────────────────────┘
```

| UI element (behavior.md / data.md) | Hardware treatment                                                                                                                                                                                                                                                                              |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Panel                              | **Chassis**: anodized aluminum plate with large radius corners (~28 px), a beveled edge, four tiny screw heads, a long soft shadow onto the "table".                                                                                                                                            |
| Status label                       | **Display**: inset black glass. White text in a monospaced or pixel face, uppercase. A small inverted tag shows unit + count (`S 03`), like a track counter. Dim gray secondary text for hints.                                                                                                 |
| Text / Data tabs                   | **Slide switch** in a recessed track with two printed positions, `text` and `data`. A small LED dot next to the active label. Still ARIA tabs underneath.                                                                                                                                       |
| Key construction | Each group sits in a **recessed tray**: a well cut into the chassis whose dark floor shows in the 2 px gaps between keys and outlines each one. Each key is a **flat tile** filling its tray cell, carrying a **raised cap** molded in two parts: a beveled **side wall** (bright top-left, shaded bottom-right) around a slightly dished **face** that rolls into the wall over a soft shoulder. The tile is the hit area; the cap is what lights and presses. Caps nearly fill their tiles, so keys feel chunky. |
| Word keys | Five square tiles in one tray, each with a **round cap**; numbered `01`–`05` in silkscreen above the tray. |
| Sentence / paragraph keys | Sentences: five low, wide tiles with a thin **pill cap**. Paragraphs: four taller tiles with a thick pill cap. Each group in its own tray. |
| Selection (cumulative) | Selected keys are **lit**: only the cap's **face** fills with the accent color, with a soft inner glow like a backlit insert. The cap's wall (bevel), shoulders and shadow stay exactly as at rest, and no glow spills outside the cap. Unlit caps are cream (silver) or dark gray (graphite). There is no end marker on any key: the display states the amount in text, so the selection isn't conveyed by color alone. Hover has no style of its own (the tile doesn't brighten): the lit caps are the only hover indication. |
| Click / Enter to copy | The **whole key presses as one rigid part**: tile, cap wall and face move together down into the tray. Seen from above it drops 1 px and shrinks to 98 % (further away), its edge highlight dims (~70 ms), then springs back. **All lit keys move together**, as one class change: down on mouse press or Enter/Space keydown, up on release (held at least 90 ms so a quick tap still reads). The cap keeps its shadow, so the button moves as a whole rather than the cap squishing. Nothing on the key moves independently. The display flashes `COPIED ✓`. |
| Touch copy key | A tile in its own small tray with a big **round cap** built like every other key (same bevel and shadow), whose face is always lit in the accent color, like a record button. It appears when a selection exists. The word `copy` is printed in silkscreen on the chassis **below** the tray, not on the cap, because small text on orange can't reach 4.5:1. The amount is on the display. |
| Data tab rows                      | Each row is a long flat key (no cap) in a tray, one tray per section. The type label is in small lowercase ink on the left (`email`); the value is in the display face on a black label-maker **tape** (display colors, inset) that fills the rest of the row, so a new value never changes the tape's width. Values wrap if long; company and job title always reserve two lines and the full address three (a street with a unit can wrap), so a rescramble doesn't move the rows below. A small LED on the right lights in the accent on hover/focus; click presses the whole row. |
| Shuffle all (Data tab only)        | A **knurled rotary knob**, shown only on the Data tab. Clicking it turns the knurled ring and the cap's indicator mark 90° with a ratchet-like stepped motion; its shadow, rim light and the cap's highlight stay fixed (one light source), and every row's value scrambles and resolves (see Whimsy).                                                                                                           |
| Preferences | A tile in its own small tray with a round cap carrying a slider pictogram. It opens a `<dialog>` styled as the device's **back panel**: brushed metal, toggles as physical slide switches, labels in silkscreen. |

## Materials

All surfaces are pure CSS gradients plus the two supplied grain tiles. There are no rendered images of hardware.

### Grain textures (supplied)

| File               | Content                                      | Use on                                              |
| ------------------ | -------------------------------------------- | --------------------------------------------------- |
| `grain-dark.webp`  | 174 × 174 px tile; black specks, alpha ≤ 7 % | Light surfaces (cream keys); both chassis           |
| `grain-light.webp` | 200 × 200 px tile; white specks, alpha ≤ 5 % | Dark surfaces (display, dark keys); both chassis    |

**Draw at device-pixel scale, never upscaled.** Each tile's `background-size` is its pixel size divided by the device pixel ratio (`--dpr`, set by `resolution` media queries in steps of 1 / 1.25 / 1.5 / 2 / 3). Each speck then lands on exactly one device pixel. Drawing tiles at 1 image px per CSS px, or scaling a layer up to hide the repeat, makes the grain blurry and blotchy on retina screens.

To hide the repeat, the chassis layers **both** tiles at native scale (dark specks plus a faint light sparkle). Their 174 and 200 px periods only realign every 8,700 px. Keys and the display use a single tile. Total cost is about 16 KB. Import them from `src/assets/textures/` so Vite fingerprints them and the PWA precaches them.

### Recipes (sketch)

```css
/* Anodized aluminum: two grain tiles at device-pixel scale over light falloff over base */
.chassis {
  background:
    var(--grain-dark) 0 0 / var(--grain-dark-size),          /* 174px / --dpr */
    var(--grain-light) 37px 53px / var(--grain-light-size),  /* 200px / --dpr; breaks the repeat */
    radial-gradient(120% 80% at 20% 0%, var(--sheen), transparent 60%),
    linear-gradient(160deg, var(--metal-hi), var(--metal-lo));
  box-shadow:
    inset 0 1px 0 var(--bevel-hi),      /* top bevel highlight */
    inset 0 -1px 0 var(--bevel-lo),     /* bottom bevel */
    0 30px 60px -20px var(--cast),      /* long cast shadow */
    0 2px 4px var(--drop);
}

/* Tray (recessed) → tile (flat, fills its cell) → cap: wall + face (raised) */
.tray {
  gap: 2px;                             /* the dark floor shows through: each key's outline */
  padding: 2px;
  background: var(--tray-floor);
  box-shadow: inset 0 2px 4px var(--tray-shade), 0 -1px 0 var(--bevel-lo), 0 1px 0 var(--bevel-hi);
}
.key__cap {                             /* the side wall */
  background: linear-gradient(135deg, var(--cap-wall-hi), var(--cap-lo) 55%, var(--cap-wall-lo));
  box-shadow: inset 0 1px 0 var(--cap-rim), var(--cap-shadow);
}
.key__cap::before {                     /* the face */
  inset: var(--wall);
  background: radial-gradient(110% 110% at 35% 30%, var(--cap-hi), var(--cap-lo));
  box-shadow:
    -1px -1px calc(var(--wall) + 1px) var(--face-shoulder-hi),  /* soft shoulders */
    1px 1.5px calc(var(--wall) + 1px) var(--face-shoulder-lo),
    inset 1px 1.5px 2px var(--face-dish),                       /* slight dish */
    inset -1px -1px 1px var(--face-glint);
}
.key:active { transform: translateY(1px) scale(0.98); }   /* the whole key, rigid, drops into the tray */
```

An optional brushed-metal variant (preferences back panel) adds `repeating-linear-gradient(90deg, …)` hairlines at 2–3 % opacity.

## Tokens

Defined as CSS custom properties in `src/styles/tokens.css`. Each color is written once as `light-dark(silver, graphite)`, and `[data-theme]` sets `color-scheme` on any element, so one page can show both themes. Only images and shadow geometry need per-theme selectors. Accents switch with `[data-accent]`. `tests/tokens.test.ts` parses this file and enforces the contrast table below in CI.

| Token | Silver (light) | Graphite (dark) |
| --- | --- | --- |
| `--table` (page background) | `#e4e4e1` | `#161616` |
| `--metal-hi` / `--metal-lo` (chassis) | `#d9dad8` / `#b8b9b7` (aluminum) | `#3c3d40` / `#313235` (charcoal) |
| `--tray-floor` (recessed wells, key gaps) | `#2a2a27` | `#08080a` |
| `--tile-hi` / `--tile-lo` (key tiles) | `#efede6` / `#e2dfd6` (cream) | `#66676a` / `#5e5f62` (gray) |
| `--cap-hi` / `--cap-lo` (raised caps) | `#f6f4ee` / `#e3e0d7` (cream) | `#47484c` / `#3d3e42` (darker gray) |
| `--ink` | `#1c1c1a` | `#f7f6f2` |
| `--ink-silk` (labels on the chassis) | `#44443f` | `#e9e8e3` |
| `--focus` | `= --ink` | `= --ink` |
| `--display-bg` / `--display-ink` / `--display-dim` | `#0b0b0b` / `#f3f3f0` / `#8b8b88` | same |

Graphite follows the OP-XY: a charcoal body, **gray** tiles lighter than the body, and caps darker than their tiles. The dark caps are what let a lit orange cap stand out at ≥ 3:1. They still read as raised because of a bright rim and a light-catching lip on their top-left edge (`--cap-rim`, `--cap-lip`).

### Light and shadow

- One light source, top left. Raised parts get a top-left rim highlight and cast shadows away from the light. Recessed parts (trays, switch track, display) are shaded on their inner top edge, with a chassis lip around them: shaded above, lit below.
- **Caps** are a side wall (`.key__cap`, a 135° gradient from `--cap-wall-hi` to `--cap-wall-lo`) around a face (`::before`, inset by `--wall`: 2 px on sentences, 3 px on words, 6 px on paragraphs). The face has soft outer shoulders whose blur scales with `--wall` (`--face-shoulder-hi/lo`), plus a slight dish (`--face-dish`, `--face-glint`).
- **Shadows follow the references per theme**, defined once as layered lists (`--cap-shadow`, `--cap-shadow-pressed`). Every layer's color is `light-dark()`, and layers that a theme doesn't use are transparent there:
  - **Silver** (OP-1 / calculator): a tight contact shadow plus a soft, wide ambient shadow falling down-right (`4px 8px 14px`).
  - **Graphite** (OP-XY): a dark 1 px halo all around the cap, plus a drop shadow heaviest underneath. Soft down-right falloff disappears on dark surfaces. A dark cap reads as raised because of the halo and a thin bright arc along its top rim (`--cap-rim`), with a dark wall (`--cap-wall-hi` only `#55565a`). A brighter wall makes dark caps look like rings or grooves.
- **Pressing moves the whole key.** A key (tile + cap) is one rigid molding. On press the key element itself transforms (`translateY(1px) scale(0.98)`), its tile rims flip to shade as it drops into the tray, and the cap keeps its full shadow (the cap is no closer to its own tile). `--cap-shadow-pressed` is only for the switch thumb and knob. The face never moves independently of the wall.

### Accent colors (per theme)

| `data-accent` | Silver | Graphite |
| --- | --- | --- |
| `orange` (default) | `#d9440f` | `#ff6a2b` |
| `navy` | `#26386b` | `#86a2ea` (lightened to stand out from the dark gray caps) |
| `ochre` | `#9c6a28` | `#d6a05f` |

The silver orange is a deeper signal orange than a pure `#ff5a1f`, which is only 2.4:1 against cream caps. The glow can bring back some brightness without changing the measured fill.

### Contrast requirements (WCAG 2.2 AA)

| Pair | Needed | Silver | Graphite |
| --- | --- | --- | --- |
| `--ink` / `--ink-silk` on chassis | 4.5:1 | ≥ 8.67 / ≥ 4.97 | ≥ 10.04 / ≥ 8.85 |
| `--display-ink` / `--display-dim` on display | 4.5:1 | 17.7 / 5.76 | same |
| Key tile vs tray floor (the key's outline) | 3:1 (1.4.11) | ≥ 10.8 | ≥ 3.13 |
| Focus ring on key tile (drawn inside the tile) | 3:1 (2.4.13 / 1.4.11) | ≥ 12.8 | ≥ 5.23 |
| Focus ring vs chassis (switch, knob) | 3:1 | ≥ 8.67 | ≥ 10.04 |
| Lit vs unlit cap, every accent | 3:1 (state) | orange 3.33 · navy 8.55 · ochre 3.53 | orange 3.20 · navy 3.64 · ochre 3.94 |

**Contrast is required, not aspirational.** Any token change must keep this table passing. `tests/tokens.test.ts` enforces it, and the bench shows the measured values.

### Other tokens

- Radii: chassis 28 px, trays 10 px (tiles 7 px, so they nest inside the 2 px tray padding), display 10 px, caps fully rounded.
- Motion: `--press: 70ms ease-out`, `--release: 180ms cubic-bezier(.3, 1.6, .5, 1)` (spring overshoot), `--display: 120ms steps(3)` (a slightly chunky, digital feel).

## Typography

Self-hosted WOFF2, subset to Latin, preloaded (`<link rel="preload" as="font" crossorigin>`), `font-display: swap`. Metric-matched fallbacks (`size-adjust`) limit layout shift. No font CDN, so it works offline and makes no third-party requests.

- **Silkscreen / UI labels:** a geometric sans, lowercase: **Jost** (OFL; Futura-like geometry). Confirmed for the initial build. Use weight **400 or more** for anything under 16 px. Weight 300 only for the large wordmark, because thin small gray text hurts legibility even when the contrast ratio passes.
- **Display:** a monospaced pixel face for the retro LCD feel: **Departure Mono** (OFL). Confirmed for the initial build. CSS fallback stack: `ui-monospace, monospace`. It has no ✓ glyph, so the display's check is a pixel-grid SVG (`src/icons.ts`). Set it at 22 px (2 × its 11 px grid) so pixels stay crisp.
- Budget: ≤ 40 KB of fonts in total. Measured in M2: Jost (variable, weights 300–500, Latin subset) 22.3 KB + Departure Mono 6.0 KB = **28.3 KB**.

## Whimsy (small, optional to the task)

- **Loose screws:** click (or tap) a corner screw and it turns 45–75° counter-clockwise with a quick screwdriver twist, backing out a little each time (it grows slightly and casts a longer shadow, `--out`). On its 5th or 6th click (chosen per screw) it pops toward you and tumbles off the panel, leaving an empty hole (`--screw-hole`). Each turn plays a soft tick; the landing plays three fading metallic tinks (inharmonic sine partials, `screwDrop()`). The screws are `aria-hidden` decoration, never tab stops, with an invisible 26 px hit area; they come back on reload. Under reduced motion the turn is instant and a fallen screw just fades. The 10 px head has a dark cut slot (`--screw-slot`) so a turn is visible. Only the slot turns (and tumbles as it falls): the head's highlight, rim and shadow stay fixed, like the knob's.
- **Display idle mode:** after 30 s with no input and nothing selected, the display scrolls a slow, dimmed `Lorem ipsum dolor…` ticker, like a screensaver. Any input (pointer, key, wheel, touch, focus) wakes it, which satisfies WCAG 2.2.2 (pause, stop, hide). The ticker is `aria-hidden` and never sits in a live region; the display's real text ("Choose an amount") stays in the DOM, visually hidden, for screen readers. It doesn't start during a confirmation, with the manual-copy box or the preferences open, or under reduced motion.
- **Scramble-then-reveal** when Data values regenerate (copy, R, shuffle): the tape stays perfectly still while its characters cycle through random glyphs at an LCD-like 45 ms refresh, then the new value settles left to right (140 ms hold, 280 ms reveal; rows 30 ms apart on shuffle). Spaces and line breaks hold their places, so words keep their shape. `src/data/scramble.ts`.
- **Knurled shuffle knob** with a stepped spin.
- **Key clicks:** short synthesized clicks (Web Audio; no audio files, no dependencies): filtered noise bursts, a brighter tick on press and a softer one on release. Each click's pitch drifts randomly within ±8 % and its loudness within ±10 %, so repeated presses don't sound machine-identical. A preference that defaults to **on**; the first click happens inside a user gesture, so browsers allow the audio.
- **Haptics:** `navigator.vibrate(8)` on a successful copy where supported (Android). There is no iOS equivalent; that's fine.
- **Accent color preference:** choose orange (default), navy or ochre, shown as three tiles with color swatches in the preferences panel.

## Responsive

**The device always fits the viewport; the page never scrolls.** That's what makes `touch-action: none` on the key grid safe (behavior.md → Touch).

- **Side by side** (viewport ≥ 860 × 561 px): the chassis widens to two columns (336 px Text, 352 px Data, 36 px apart) under a full-width display; each column has a small silkscreen title, and the footer's controls sit under their panel (⚙ and the touch copy key left, the shuffle knob right). Smaller viewports use the 384 px single column with the slide switch in the header; in short landscape the switch stacks under the wordmark and the Data list scrolls inside the height the Text keys would take.
- Size the device from both dimensions: its scale is the smaller of the width-fit and the height-fit, centered with lots of table around it. `device.ts` measures the device at its natural width and sets CSS `zoom` (which, unlike `transform`, also scales layout and hit-testing) on load and resize, with a 16 px margin. It never scales **up**: the grain is drawn at device pixels, and enlarging it would blur it.
- **Touch targets:** every key's hit area is at least **24 × 24 px** (WCAG 2.5.8 AA) at the smallest supported size (320 × 568 CSS px, iPhone SE portrait). Aim for 44 × 44 px wherever the viewport allows. Thin sentence keys extend their hit area into the gaps.
- **Short landscape viewports** (`orientation: landscape` and height ≤ 560 px): switch to two columns. The display (20 px type, wrapping to two lines, tag below) and controls (tab switch, ⚙, copy key, knob) move to a 172 px side column next to a 392 px key column. Those sizes are chosen so 1280 × 800 at 200 % browser zoom (640 × 400 CSS px) fits **unscaled**: zoomed text then really reaches 200 % (WCAG 1.4.4). The key grid sits next to it, with the word row on top and the **sentence and paragraph trays side by side**, labels above, so the keys keep usable height. Sentence keys grow to 40 px there, for free, because the paragraph column sets the height.
- **Narrow portrait** (width ≤ 480 px): tighter chassis padding and gaps, a 48 px display, and 34 px sentence keys, so they stay ≥ 24 px after scaling at 320 × 568.
- Measured minimum target (`e2e/touch.spec.ts` checks ≥ 24 px in both orientations): 25.1 px at 320 × 568, 30.4 px at 568 × 320, ~30 px on current phones.
- **Zoom/reflow:** at 400 % browser zoom (320 CSS px wide, WCAG 1.4.10) the device still fits without horizontal scrolling. Text-spacing overrides (WCAG 1.4.12) must not clip labels: the display text wraps instead of clipping (the device refits when the display grows, via a `ResizeObserver`), and the group-label column grows past its 64 px minimum. `e2e/a11y.spec.ts` checks 200 %, 400 %, 320 px reflow and text spacing.
- On touch devices the round **copy** key appears under the key grid (see behavior.md).

## Accessibility & preferences

- `prefers-reduced-motion`: no overshoot, knob spin, value scramble, screw animation (turns are instant, a fallen screw fades) or idle ticker. Presses become instant (`transition: none !important`, so it beats component rules like the copy key's rise).
- `prefers-contrast: more`: drop the grain and glows, use solid `--ink` for labels, and add a 2 px tray-floor ring inside every tile. (`prefers-reduced-transparency` gets the same treatment, but browser support is thin, so `prefers-contrast` is the one that matters.)
- `forced-colors: active`: box-shadows disappear in this mode, so every tile and cap gets a real `1px solid ButtonText` border, and trays and the display get `CanvasText` borders. The selected state uses `Highlight`/`HighlightText`, and focus uses `CanvasText`.
- **Focus ring:** `outline: 2px solid var(--focus)`, shown only on `:focus-visible`. On keys it's drawn **inside** the tile (`outline-offset: -5px`), because the 2 px gaps between tiles are dark tray floor, where an outside ring would vanish. On the switch and knob it sits outside, over the chassis. It doesn't use the accent color: orange is only 1.6:1 on silver metal, and it would also blend into lit caps.
- The selected state never depends on color alone: the display states the amount in text, and keyboard focus adds the focus ring.
- Page structure: `<html lang="en">`, a `<main>`, and the wordmark as the `<h1>`. Decorative screws, the grain and pictograms are `aria-hidden`.

## Implementation notes

- `src/styles/`: `tokens.css`, `materials.css` (chassis, key, display, knob, switch recipes), `components.css`.
- Animate only `transform`, `opacity` and (sparingly) `box-shadow` on small elements. The chassis shadow never animates.
- Build a dev-only **material bench** page (`bench.html`, excluded from the production build) that shows every component in every state and theme side by side, for tuning gradients and checking contrast.
