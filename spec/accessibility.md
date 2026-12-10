# Accessibility audit (M5)

The semantics are specified in [behavior.md](behavior.md) → Keyboard & screen readers and [design.md](design.md) → Accessibility & preferences. This page records what is checked automatically, what was found, and the manual screen-reader script.

## Automated (`e2e/a11y.spec.ts`, every PR)

| Check | How |
| --- | --- |
| axe (WCAG 2.2 A/AA), light and dark, idle and with a selection | `@axe-core/playwright`, desktop and phone projects |
| Accessibility tree: heading, listbox "Amount to copy", three labelled groups, 14 named options, one tab stop, "Press Enter to copy" description | ARIA snapshot |
| Hover is silent: the display isn't a live region; the status region stays empty until a copy | hover five keys, then copy |
| Forced colors: lit cap faces use `Highlight`, unlit ones don't; axe passes | `forcedColors: 'active'` |
| Reduced motion: every key and cap transition is `0s` | `reducedMotion: 'reduce'` |
| More contrast: no grain texture behind text | `contrast: 'more'` |
| 200 % zoom on 1280 × 800 (640 × 400): fits **unscaled** | viewport + device zoom = 1 |
| 400 % zoom (320 × 200) and 320 × 256 reflow: no scrolling, nothing clipped | viewport |
| Text spacing (1.4.12): "Copied 4 paragraphs ✓" wraps, nothing clipped, device refits | injected override CSS |
| Targets ≥ 24 px, portrait and landscape, at 320 × 568 | `e2e/touch.spec.ts` |
| Idle ticker (2.2.2): starts after 30 s idle, `aria-hidden`, real text kept for screen readers, nothing announced, any input stops it; never under reduced motion | `e2e/polish.spec.ts`, Playwright's fake clock |

## Findings fixed in M5

- **Text spacing clipped the display** ("COPIED 4 PARAGRAPH…"). The display text now wraps, and the device refits when the display changes height.
- **Text didn't reach 200 % at 200 % zoom.** The short-landscape layout scaled itself to 0.91 at 640 × 400. It was resized to fit unscaled.
- **Reduced motion missed the copy key's rise.** Its own transition outranked the reduced-motion rule, which is now `!important`.
- **The "paragraphs" label overflowed** its fixed 64 px column under text spacing. The column now grows.
- **Screen-reader activation on touch:** an iOS VoiceOver double-tap sends a click without a pointerdown. A click now always selects, so VoiceOver can select an amount and then use the copy key.

## Manual: VoiceOver (macOS Safari, iOS Safari)

Run on the deployed site (HTTPS, so the real clipboard path is used). Expected speech is approximate.

**macOS (VO = Control + Option):**

1. Load the page. VO+A reads: heading "lipsum", "Choose an amount", then the listbox.
2. Tab into the grid: "1 word, selected, 1 of 5, Amount to copy, list box … Press Enter to copy" (the description may come after a pause).
3. Right arrow twice: "3 words, selected". Down: "1 sentence, selected". End: "4 paragraphs, selected". There should be **no other speech** between moves, in particular no display text.
4. Enter: "Copied 4 paragraphs" is announced once. Paste somewhere and check there are 4 paragraphs.
5. Press Enter again on the same option: the announcement repeats.
6. Escape: the option reads as not selected; focus stays.
7. Move the mouse across the keys with VO running: **nothing is announced**.
8. VO+Space on an option (VO's own activation) copies that amount.

**iOS:**

1. Swipe through: heading, display text, then the options, each named "N words/sentences/paragraphs".
2. Double-tap "3 sentences": it becomes selected and the **"Copy 3 sentences"** button appears after the grid.
3. Swipe to it and double-tap: "Copied 3 sentences" is announced once; paste to check.
4. Before any selection, the copy key must not be reachable by swiping.

Record any mismatch here, with the browser and OS version.

### Results

| Date | Result |
| --- | --- |
| 2026-12-10 | VoiceOver script passed (reported by Nathan). No mismatches. |
