/**
 * Inline SVG pictograms. All decorative: callers give the surrounding
 * control its accessible name, so every icon is aria-hidden.
 */

const svg = (viewBox: string, body: string, className = '') =>
  `<svg class="${className}" viewBox="${viewBox}" aria-hidden="true" focusable="false">${body}</svg>`;

/** Pixel-art check mark, drawn on the display grid (Departure Mono has no ✓). */
const CHECK_PIXELS = [
  [6, 0],
  [5, 1],
  [6, 1],
  [4, 2],
  [5, 2],
  [0, 3],
  [3, 3],
  [4, 3],
  [0, 2],
  [1, 3],
  [1, 4],
  [2, 4],
  [3, 4],
  [2, 5],
] as const;

export const checkIcon = (className = 'display__check') =>
  svg(
    '0 0 7 6',
    CHECK_PIXELS.map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1"/>`).join(''),
    className,
  );

/** Preferences: three slider lines with knobs, like a hardware mixer. */
export const settingsIcon = (className = '') =>
  svg(
    '0 0 18 18',
    `<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
      <path d="M2 4h14M2 9h14M2 14h14"/>
    </g>
    <g fill="currentColor">
      <circle cx="6" cy="4" r="2.2"/><circle cx="12" cy="9" r="2.2"/><circle cx="8" cy="14" r="2.2"/>
    </g>`,
    className,
  );
