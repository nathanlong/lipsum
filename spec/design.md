# Visual Design

**Direction:** the app is a small hardware instrument, not a web page. It is in the spirit of teenage engineering: anodized aluminum, chunky keycaps you want to press, a black display, one loud accent color. The layout follows Scandinavian restraint: lots of air, lowercase labels, nothing decorative that doesn't also do a job. A few whimsical details reward people who play with it.

Reference images are in `jk-src/` (OP-1 field, TP-7, EP-133, the TE website).

## Principles

1. **An object, not a page.** The UI is one device sitting on a soft gray surface. Every control looks like it could be manufactured.
2. **One light source.** Light comes from the top left. Every highlight, bevel and shadow agrees with it.
3. **Every press is physical.** Keys travel down, shadows tighten, and they spring back. Nothing simply changes color.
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
| Word segments                      | Five small **square keycaps**, numbered `01`–`05` in silkscreen above them.                                                                                                                                                                                                                     |
| Sentence bars                      | Five low, wide **flat keys**.                                                                                                                                                                                                                                                                   |
| Paragraph bars                     | Four tall, wide **keycaps** with a slight concave dish.                                                                                                                                                                                                                                         |
| Selection (cumulative)             | Selected keys are **lit**: the keycap fills with the accent color, and a slight inner glow suggests a backlight. Unselected keys are cream (silver) or near-black (graphite). The **last** key in the selection also carries a small notch, so the selection is not shown by color alone.       |
| Click / Enter to copy              | All selected keys do a **press**: travel 2 px down, shadow tightens, ~70 ms. They spring back with a slight overshoot. The display flashes `COPIED ✓`.                                                                                                                                          |
| Touch copy key                     | A **round accent-colored key**, like a record button. It rises out of the chassis (scale + shadow) when a selection exists. The word `copy` is printed in silkscreen on the chassis **below** the key, not on it, because small text on orange can't reach 4.5:1. The amount is on the display. |
| Data tab rows                      | Each row is a long flat key. The type label is in small lowercase silkscreen on the left (`email`); the value is in the display face on the right, printed on an inset "tape label" strip. Hover/focus lights the row's LED; click presses it.                                                  |
| Shuffle all (Data tab only)        | A **knurled rotary knob**, shown only on the Data tab. Clicking it spins the knob 90° with a ratchet-like stepped motion, and every row's value rolls over like a split-flap display.                                                                                                           |
| Preferences                        | A square key with a gear pictogram. It opens a `<dialog>` styled as the device's **back panel**: brushed metal, toggles as physical slide switches, labels in silkscreen.                                                                                                                       |

## Materials

All surfaces are pure CSS gradients plus the two supplied grain tiles. There are no rendered images of hardware.

### Grain textures (supplied)

| File               | Content                                      | Use on                                              |
| ------------------ | -------------------------------------------- | --------------------------------------------------- |
| `grain-dark.webp`  | 174 × 174 px tile; black specks, alpha ≤ 7 % | Light surfaces: aluminum, cream keys                |
| `grain-light.webp` | 200 × 200 px tile; white specks, alpha ≤ 5 % | Dark surfaces: graphite chassis, display, dark keys |

Because the tile sizes differ (174 vs 200 px), layering the grain at two scales (or one grain over a fine `repeating-linear-gradient`) makes repeats essentially invisible. Total cost is about 16 KB. Import them from `src/assets/textures/` so Vite fingerprints them and the PWA precaches them.

### Recipes (sketch)

```css
/* Anodized aluminum: grain over light falloff over base */
.chassis {
  background:
    url(grain-dark.webp),
    url(grain-dark.webp) 87px 87px / 348px,
    /* second, scaled layer breaks the repeat */
    radial-gradient(120% 80% at 20% 0%, rgb(255 255 255 / 0.35), transparent 60%),
    linear-gradient(160deg, var(--metal-hi), var(--metal-lo));
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.7),
    /* top bevel highlight */ inset 0 -1px 0 rgb(0 0 0 / 0.15),
    /* bottom bevel */ 0 30px 60px -20px rgb(0 0 0 / 0.35),
    /* long cast shadow */ 0 2px 4px rgb(0 0 0 / 0.15);
}

/* Keycap at rest → pressed */
.key {
  background: url(grain-dark.webp), linear-gradient(180deg, var(--cap-hi), var(--cap-lo));
  box-shadow:
    0 0 0 1px var(--cap-edge),
    /* 3:1 key outline vs chassis */ inset 0 1px 0 rgb(255 255 255 / 0.8),
    0 2px 0 var(--cap-side),
    0 4px 6px rgb(0 0 0 / 0.18);
  transition:
    transform 70ms ease-out,
    box-shadow 70ms ease-out;
}
.key:active,
.key[data-pressed] {
  transform: translateY(2px);
  box-shadow:
    0 0 0 1px var(--cap-edge),
    inset 0 1px 0 rgb(255 255 255 / 0.6),
    0 0 0 var(--cap-side),
    0 1px 2px rgb(0 0 0 / 0.2);
}
```

An optional brushed-metal variant (preferences back panel) adds `repeating-linear-gradient(90deg, …)` hairlines at 2–3 % opacity.

## Tokens

Defined as CSS custom properties in `src/styles/tokens.css`, switched by `[data-theme]` and `[data-accent]`. All contrast ratios below were computed with the WCAG formula; re-check them on the bench after tuning.

| Token                                              | Silver (light)                    | Graphite (dark)                                          |
| -------------------------------------------------- | --------------------------------- | -------------------------------------------------------- |
| `--table` (page background)                        | `#e4e4e1`                         | `#161616`                                                |
| `--metal-hi` / `--metal-lo`                        | `#d9dad8` / `#b8b9b7`             | `#6c6d6f` / `#626365` (mid-gray aluminum)                |
| `--cap-hi` / `--cap-lo`                            | `#f4f2ec` / `#e3e0d7` (cream)     | `#1c1c1d` / `#121213` (near-black, like the dark EP-133) |
| `--cap-side` (key wall)                            | `#c9c5ba`                         | `#0a0a0b`                                                |
| `--cap-edge` (1 px key outline)                    | `#5e5d58`                         | `#0c0c0d`                                                |
| `--ink`                                            | `#1c1c1a`                         | `#f7f6f2`                                                |
| `--ink-silk` (labels on the chassis)               | `#44443f`                         | `#f7f6f2`                                                |
| `--focus`                                          | `= --ink`                         | `= --ink`                                                |
| `--display-bg` / `--display-ink` / `--display-dim` | `#0b0b0b` / `#f3f3f0` / `#8b8b88` | same                                                     |

The graphite chassis gradient is deliberately narrow (`#6c6d6f`–`#626365`). That band is where light silkscreen text still passes 4.5:1 _and_ near-black keys still stand out at 3:1. Highlights layered on top must not push it lighter where labels sit.

### Accent colors (per theme)

| `data-accent`      | Silver    | Graphite                                            |
| ------------------ | --------- | --------------------------------------------------- |
| `orange` (default) | `#d9440f` | `#ff6a2b`                                           |
| `navy`             | `#26386b` | `#6f8fdf` (lightened to stay visible on black keys) |
| `ochre`            | `#9c6a28` | `#d6a05f`                                           |

The silver orange is a deeper signal orange than a pure `#ff5a1f`, which is only 2.4:1 against cream keys. The inner glow can bring back some brightness without changing the measured fill.

### Contrast requirements (WCAG 2.2 AA)

| Pair                                               | Needed                | Silver                               | Graphite                             |
| -------------------------------------------------- | --------------------- | ------------------------------------ | ------------------------------------ |
| `--ink-silk` on chassis (darkest → lightest point) | 4.5:1                 | 4.97–6.98                            | 4.79–5.56                            |
| `--display-ink` / `--display-dim` on display       | 4.5:1                 | 17.7 / 5.76                          | same                                 |
| Key outline (`--cap-edge`) vs chassis              | 3:1 (1.4.11)          | 3.35–4.70                            | 3.25–3.78                            |
| Lit key vs unlit key, every accent                 | 3:1 (state)           | orange 3.33 · navy 8.55 · ochre 3.53 | orange 5.96 · navy 5.41 · ochre 7.34 |
| Focus ring (`--focus`) vs chassis                  | 3:1 (2.4.13 / 1.4.11) | ≥ 8.67                               | ≥ 4.79                               |

**Contrast is required, not aspirational.** Any token change must keep this table passing. M2's bench page shows the measured values.

### Other tokens

- Radii: chassis 28 px, keys 6–8 px, round keys 50 %.
- Motion: `--press: 70ms ease-out`, `--release: 180ms cubic-bezier(.3, 1.6, .5, 1)` (spring overshoot), `--display: 120ms steps(3)` (a slightly chunky, digital feel).

## Typography

Self-hosted WOFF2, subset to Latin, preloaded (`<link rel="preload" as="font" crossorigin>`), `font-display: swap`. Metric-matched fallbacks (`size-adjust`) limit layout shift. No font CDN, so it works offline and makes no third-party requests.

- **Silkscreen / UI labels:** a geometric sans, lowercase: **Jost** (OFL; Futura-like geometry). Confirmed for the initial build. Use weight **400 or more** for anything under 16 px. Weight 300 only for the large wordmark, because thin small gray text hurts legibility even when the contrast ratio passes.
- **Display:** a monospaced pixel face for the retro LCD feel: **Departure Mono** (OFL). Confirmed for the initial build. CSS fallback stack: `ui-monospace, monospace`.
- Budget: ≤ 40 KB of fonts in total. Measure the subset files in M2. If Jost's variable file goes over, ship two static weights instead.

## Whimsy (small, optional to the task)

- **Screw heads** in the chassis corners turn a few degrees when the device is hovered for a while.
- **Display idle mode:** after 60 s of no interaction, the display scrolls a slow `lorem ipsum dolor…` ticker, like a screensaver. Any input wakes it, which satisfies WCAG 2.2.2 (pause, stop, hide). The ticker is `aria-hidden` and never sits in a live region.
- **Split-flap roll** when Data values regenerate.
- **Knurled shuffle knob** with a stepped spin.
- **Key clicks:** short synthesized clicks (Web Audio; no audio files). A preference that defaults to **off**.
- **Haptics:** `navigator.vibrate(8)` on copy where supported (Android). There is no iOS equivalent; that's fine.
- **Accent color preference:** choose orange (default), navy or ochre, shown as three little knobs.

## Responsive

**The device always fits the viewport; the page never scrolls.** That's what makes `touch-action: none` on the key grid safe (behavior.md → Touch).

- Size the device from both dimensions: its scale is the smaller of the width-fit and the height-fit (`100dvh`, using container query units or a CSS `min()`), up to a max of ~420 px wide on desktop, centered with lots of table around it.
- **Touch targets:** every key's hit area is at least **24 × 24 px** (WCAG 2.5.8 AA) at the smallest supported size (320 × 568 CSS px, iPhone SE portrait). Aim for 44 × 44 px wherever the viewport allows. Thin sentence keys extend their hit area into the gaps.
- **Short landscape viewports** (height < ~560 px): switch to two columns. The display and controls (tab switch, ⚙, copy key, knob) move to a side column next to the key grid, so the keys keep usable height.
- **Zoom/reflow:** at 400 % browser zoom (320 CSS px wide, WCAG 1.4.10) the device still fits without horizontal scrolling. Text-spacing overrides (WCAG 1.4.12) must not clip labels.
- On touch devices the round **copy** key appears under the key grid (see behavior.md).

## Accessibility & preferences

- `prefers-reduced-motion`: no overshoot, knob spin, split-flap, screw turn or idle ticker. Presses become an instant 1 px shift.
- `prefers-contrast: more`: drop the grain and glows, use solid `--ink` for labels, and thicken `--cap-edge` to 2 px. (`prefers-reduced-transparency` gets the same treatment, but browser support is thin, so `prefers-contrast` is the one that matters.)
- `forced-colors: active`: box-shadows disappear in this mode, so every key gets a real `1px solid ButtonText` border. The selected state uses `Highlight`/`HighlightText`, and focus uses `CanvasText`.
- **Focus ring:** `outline: 2px solid var(--focus)` with `outline-offset: 2px`, shown only on `:focus-visible`. The offset puts the ring over the chassis, where it measures ≥ 4.79:1 in both themes. It doesn't use the accent color: orange is only 1.6:1 on silver metal, and it would also blend into lit keys.
- The selected state never depends on color alone (notch on the last lit key).
- Page structure: `<html lang="en">`, a `<main>`, and the wordmark as the `<h1>`. Decorative screws, the grain and pictograms are `aria-hidden`.

## Implementation notes

- `src/styles/`: `tokens.css`, `materials.css` (chassis, key, display, knob, switch recipes), `components.css`.
- Animate only `transform`, `opacity` and (sparingly) `box-shadow` on small elements. The chassis shadow never animates.
- Build a dev-only **material bench** page (`bench.html`, excluded from the production build) that shows every component in every state and theme side by side, for tuning gradients and checking contrast.
