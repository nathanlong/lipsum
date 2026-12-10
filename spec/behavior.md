# Behavior

## Layout

A single centered device: Text and Data side by side when the viewport fits both, otherwise a **text | data** tab switch at the top (data.md → Switching tabs). This document covers the **Text** tab; the Data tab is specified in [data.md](data.md), and the visual treatment in [design.md](design.md). The Text tab is modeled on Little Ipsum. The default (and for v1, fixed) layout is 5 words / 5 sentences / 4 paragraphs. Make the counts constants in one place so they can become configurable later ([future.md](future.md)).

```
  lipsum            ◉ text ○ data     ← wordmark · tab switch
  COPY 3 SENTENCES          [S 03]    ← display (status)
  01   02   03   04   05
  [▪]  [▪]  [▪]  [▪]  [▪]   words      ← 5 word keys (one row)
  [═════════════════════]   sentences  ← 5 sentence keys
  [═════════════════════]
  [═════════════════════]
  [═════════════════════]
  [═════════════════════]
  [█████████████████████]   paragraphs ← 4 paragraph keys
  [█████████████████████]
  [█████████████████████]
  [█████████████████████]
  ⚙            (●)                    ← preferences key · copy key (touch only)
               copy
```

- Selection is **cumulative within a group**: selecting word key 3 lights keys 1–3, and selecting paragraph key 2 lights paragraph keys 1–2. Only one group is selected at a time.
- **Display (status):**
  - Shows `Copy N Words|Sentences|Paragraphs`, singular when N = 1. With nothing selected it shows a neutral prompt: "Choose an amount".
  - Text is stored in sentence case and drawn uppercase with CSS `text-transform`, so screen readers don't spell it out letter by letter.
  - The `[S 03]` tag is decorative (`aria-hidden="true"`).
- After a copy, the display shows `Copied N Sentences ✓` for ~1.5 s (the ✓ is `aria-hidden`). The `[S 03]` tag hides during the confirmation, because the longest message (`COPIED 4 PARAGRAPHS ✓`) needs the display's full width. A new selection during that time replaces it immediately.

## Interaction

Input type comes from `PointerEvent.pointerType`, not a media query, so hybrid devices (touch laptops, iPads with trackpads) behave correctly for each input.

### Mouse / pen

| Action                             | Result                                                                                           |
| ---------------------------------- | ------------------------------------------------------------------------------------------------ |
| Hover over a key                   | Selects it (and the keys before it in its group); display updates                                |
| Move through the gaps between keys | Keeps the current selection; no flicker                                                          |
| Click                              | Copies the current selection; shows confirmation. A mouse press doesn't move focus into the grid, so leaving afterwards still clears |
| Pointer leaves the key grid        | Clears the selection, **unless** the grid has keyboard focus (then the keyboard selection stays) |

Pen input acts like a mouse only when it hovers (a `pointermove` without buttons pressed arrives before the press). Otherwise it follows the touch rules, so an Apple Pencil tap doesn't copy without a preview.

### Touch

| Action                        | Result                                                                                                                                                                                                                                              |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tap a key                     | Selects it; the display shows the amount. The round orange **copy** key rises out of the chassis below the grid. Its accessible name includes the amount ("Copy 3 sentences")                                                                       |
| Tap another key               | Changes the selection; the display and the copy key's accessible name update                                                                                                                                                                        |
| Drag a finger across the keys | Selection follows the finger (`pointermove` + `elementFromPoint`). The grid sets `touch-action: none`; that is safe only because the device always fits the viewport (see design.md → Responsive), so the page never needs to scroll under a finger |
| Tap **copy**                  | Copies and confirms. The selection stays so the user can copy again                                                                                                                                                                                 |
| Tap outside the grid          | Clears the selection and lowers the copy key                                                                                                                                                                                                        |

A tap on a key never copies directly.

- **Touch mode.** The copy key only exists in touch mode. The device starts in touch mode when the primary pointer is coarse (`(pointer: coarse)`), and switches to it on the first touch otherwise (hybrid laptops), for the rest of the visit.
- **Lowered copy key.** With nothing selected, the copy key sits lowered and unlit in its tray, `inert` (out of the tab order and the accessibility tree). A selection raises it and lights its face.
- **The copy key presses the lit keys too:** they go down together with it.
- Long-press callouts and text selection are suppressed on the keys.

### Keyboard & screen readers

Semantics are built in M3 together with the pointer UI, not added later.

- **Structure:** the key grid is a `role="listbox"` labelled "Amount to copy", containing three `role="group"`s ("Words", "Sentences", "Paragraphs") of `role="option"`s. Each option's accessible name is its amount ("3 sentences"). The current option has `aria-selected="true"`.
- **One tab stop, roving `tabindex`:** DOM focus moves to the option itself, so the focus ring is drawn on the focused key. **Selection follows focus.**
- **Entering the grid:** on focus, the selection is restored to the last selection, or 1 word if there was none. The tab stop follows the last selection made by any input, so Tab after hovering 3 paragraphs lands on 3 paragraphs.
- **Up/Down:** move between rows in this order: the word row (one row), sentence keys 1–5, paragraph keys 1–4. Moving back up into the word row restores the last word count.
- **Left/Right:** in the word row, change the word count. In other rows they do nothing.
- **Home/End:** go to the first option (1 word) or the last (4 paragraphs).
- **Enter or Space:** copy. Because selection already follows focus, Space has no selecting job to do. A visually hidden hint attached with `aria-describedby` says "Press Enter to copy".
- **Escape:** clears the selection; focus stays on the grid.
- **Announcements:** a visually hidden `role="status"` region announces only copy results and errors ("Copied 3 sentences", "Couldn't copy"). The display itself is **not** a live region. Otherwise every mouse hover, and the idle ticker, would flood screen-reader users. Selection changes are announced through focus, by the option names.
- **Not by color alone:** lit keys use the accent fill, and there is no end marker on the keys. The selection is also stated in text: on the display ("Copy 3 sentences"), through the focused option's name for keyboard and screen-reader users, and in the copy key's name on touch. That text equivalent is what meets WCAG 1.4.1.
- **Touch copy key:** a native `<button>` with `aria-label` "Copy N <unit>". It is hidden from the accessibility tree while there is no selection.

## Text generation

`generate(unit, count, opts, rng)` lives in `src/generator.ts` and is pure. `rng` is injected, defaulting to `Math.random`, so tests can use a seeded generator.

- **Corpus**: the classic Cicero-derived lorem ipsum word list (~60–100 words).
- **Words**: `count` words separated by spaces, in Title Case (every word capitalized, e.g. `Lorem Ipsum Dolor`), no trailing punctuation.
- **Sentences**: 6–14 words each, first word capitalized, ends with `.` Occasionally (~1 in 4) a comma is inserted after a word in the middle. Sentences are joined by a single space.
- **Paragraphs**: 4–7 sentences each, joined by `\n\n`. With the HTML preference on, each paragraph is wrapped as `<p>…</p>` and the paragraphs are joined by `\n`.
- **Start with "Lorem ipsum" (preference)**: the output starts with the canonical text `Lorem ipsum dolor sit amet, consectetur adipiscing elit.`, truncated to fit when fewer words are requested. Words mode drops the punctuation and applies Title Case (2 words → `Lorem Ipsum`).
- Output is always plain text. HTML mode writes the markup as text, meant for pasting into code.

## Clipboard

`copy(text)` calls `navigator.clipboard.writeText`. If that is unavailable or rejects, it falls back to a hidden `<textarea>` + `document.execCommand('copy')`. If both fail, the display and the status region say "Couldn't copy", and the text appears in a selectable box so the user can copy it by hand. The box is overlaid on the bottom of the device (it must not shift the keys under the pointer), takes focus with its text selected, and closes on blur or Escape (focus returns to the grid).

**Keep the user activation.** Safari only allows clipboard writes during the click/keypress that triggered them. Text must be generated **synchronously** inside the event handler, and nothing may be awaited before `writeText` (no `await import()`, no timers). The Data tab already meets this because its values are generated before the click, as previews.

## Preferences

Opened from the ⚙ key (bottom left of the device, on every input type) into a native `<dialog>` with `showModal()`. That gives a focus trap, Escape to close and an inert background. It also closes from its **close** key or a click on the backdrop. When the dialog closes, focus returns to the ⚙ key (set explicitly, because Safari doesn't focus buttons on click). Changes apply **immediately**; there is no Save button.

- On/off settings are `<input type="checkbox" role="switch">`, drawn as slide switches: a tile-colored thumb in a recessed slot. The thumb's position is the state, and its accent LED is an extra cue.
- Theme and accent are radio groups, drawn as tiles in one tray. The selected tile latches down and its ring mark fills with ink. Accent tiles also show a swatch of that color.
- Key click sounds play on the press and release of the lit keys, the copy key, the ⚙ key and every control in the preferences panel (switches, theme and accent tiles, close), for pointer and keyboard presses alike.

Stored in `localStorage` under `lipsum:prefs` as `{ version: 1, ... }`. Invalid or missing data falls back to the defaults. All storage access is wrapped in `try/catch`, so the app still works (with defaults, not persisted) when storage is blocked.

| Preference                               | Type                                                        | Default  |
| ---------------------------------------- | ----------------------------------------------------------- | -------- |
| Start with "Lorem ipsum dolor sit amet…" | boolean                                                     | `false`   |
| Wrap paragraphs in `<p>` tags            | boolean                                                     | `false`  |
| Theme                                    | `system` \| `silver` (light) \| `graphite` (dark)           | `system` |
| Accent color                             | `orange` \| `navy` \| `ochre` (per-theme shades, design.md) | `orange` |
| Key click sounds                         | boolean                                                     | `true`   |

Theme and accent are applied by setting `data-theme` and `data-accent` on `<html>` before first paint (a small inline script in `index.html`), to avoid a flash of the wrong colors. A forced theme also sets both `<meta name="theme-color">` tags to that theme's page color; `system` restores one per color scheme. `src/appearance.ts` does the same at runtime when a preference changes, and `tests/prefs.test.ts` checks that the inline script's key, version, themes, accents and colors match `src/prefs.ts`.

## Offline / installable

- Every asset is precached by the service worker, so the app works with no network after the first visit.
- The app is installable (manifest + icons). Updates install automatically on the next load.
- No network requests at runtime besides the static assets.
