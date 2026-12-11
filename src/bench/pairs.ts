/**
 * The contrast requirements from spec/design.md → Contrast requirements.
 * Shared by the unit test (reads tokens.css) and the bench (reads live CSS).
 */
export interface Pair {
  label: string;
  fg: string;
  bg: string;
  min: number;
  /** Depends on the accent, so it's checked for every accent. */
  accent?: boolean;
}

export const ACCENTS = ['orange', 'navy', 'ochre'] as const;
export type Accent = (typeof ACCENTS)[number];
export const THEMES = ['silver', 'graphite'] as const;
export type Theme = (typeof THEMES)[number];

export const PAIRS: readonly Pair[] = [
  { label: 'Ink on chassis (light end)', fg: '--ink', bg: '--metal-hi', min: 4.5 },
  { label: 'Ink on chassis (dark end)', fg: '--ink', bg: '--metal-lo', min: 4.5 },
  { label: 'Silkscreen on chassis (light end)', fg: '--ink-silk', bg: '--metal-hi', min: 4.5 },
  { label: 'Silkscreen on chassis (dark end)', fg: '--ink-silk', bg: '--metal-lo', min: 4.5 },
  { label: 'Display text', fg: '--display-ink', bg: '--display-bg', min: 4.5 },
  { label: 'Display dim text', fg: '--display-dim', bg: '--display-bg', min: 4.5 },
  // Preferences: choice labels are printed on key tiles.
  { label: 'Ink on key tile (light end)', fg: '--ink', bg: '--tile-hi', min: 4.5 },
  { label: 'Ink on key tile (dark end)', fg: '--ink', bg: '--tile-lo', min: 4.5 },
  // The dark tray floor showing in the 2px gaps is what outlines each key.
  { label: 'Key tile vs tray floor (light end)', fg: '--tile-hi', bg: '--tray-floor', min: 3 },
  { label: 'Key tile vs tray floor (dark end)', fg: '--tile-lo', bg: '--tray-floor', min: 3 },
  // Key focus rings are drawn inside the tile; switch/knob rings sit on the chassis.
  { label: 'Focus ring on key tile (light end)', fg: '--focus', bg: '--tile-hi', min: 3 },
  { label: 'Focus ring on key tile (dark end)', fg: '--focus', bg: '--tile-lo', min: 3 },
  { label: 'Focus ring vs chassis (light end)', fg: '--focus', bg: '--metal-hi', min: 3 },
  { label: 'Focus ring vs chassis (dark end)', fg: '--focus', bg: '--metal-lo', min: 3 },
  // The case (spec/extras.md → Controls): close case is printed in a pocket.
  { label: 'Close case label on pocket', fg: '--ink-silk', bg: '--pocket', min: 4.5 },
  { label: 'Lit vs unlit cap (cap top)', fg: '--accent', bg: '--cap-hi', min: 3, accent: true },
  { label: 'Lit vs unlit cap (cap bottom)', fg: '--accent', bg: '--cap-lo', min: 3, accent: true },
];
