/**
 * The internals under the front plate (spec/extras.md → What's under what):
 * markup and placement. Ported from the design canvas mockups (Desktop and
 * Mobile): the logic board has two designs, `large` (the desktop board,
 * 300 × 330) and `small` (the phone board, 276 × 252), and every part on it
 * is placed at the mockup's coordinates, scaled to the board's real size.
 *
 * `layoutCase()` places the big parts from the front panel's boxes, so each
 * part sits under its counterpart in every layout:
 *   wide  — both panels: board under Text, battery under Data (Desktop mockup)
 *   tall  — tabs, portrait: board over battery, a side column (Mobile mockup)
 *   side  — tabs, short landscape: board and battery side by side
 * Styles are in src/styles/case.css.
 */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Mode = 'wide' | 'tall' | 'side';
export type Design = 'large' | 'small';

const box = (x: number, y: number, w: number, h: number): Box => ({
  x: Math.round(x),
  y: Math.round(y),
  w: Math.max(0, Math.round(w)),
  h: Math.max(0, Math.round(h)),
});
const NONE = box(0, 0, 0, 0);
const right = (b: Box) => b.x + b.w;
const bottom = (b: Box) => b.y + b.h;
const cx = (b: Box) => b.x + b.w / 2;
const cy = (b: Box) => b.y + b.h / 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

/* ── The two board designs (mockup coordinates) ──────────────────────── */

type Rect = readonly [x: number, y: number, w: number, h: number];
type Point = readonly [x: number, y: number];

interface BoardDesign {
  w: number;
  h: number;
  zif: Rect;
  /** Width of the display flex that lands on the ZIF connector. */
  flexW: number;
  u1: Rect;
  u1Label: Point;
  u1Text: string;
  u2: Rect;
  u2Label: Point;
  u3: Rect;
  u3Label: Point;
  y1: Rect;
  y1Label: Point;
  sw1: Rect;
  sw1Label: Point;
  led: Point;
  ledLabel: Point;
  sticker: Rect;
  spk: Rect;
  spkLabel: Point;
  bat: Rect;
  batLabel: Point;
  name: Point;
  nameText: string;
  traces: string;
  /** SMD part clusters: center x, center y, radius, count. */
  clusters: readonly (readonly [number, number, number, number])[];
}

export const DESIGNS: Readonly<Record<Design, BoardDesign>> = {
  large: {
    w: 300,
    h: 330,
    zif: [62, 4, 72, 12],
    flexW: 64,
    u1: [112, 58, 72, 72],
    u1Label: [112, 136],
    u1Text: 'U1<br>IPSUM<br>MCU<br><br>LRM 2612',
    u2: [208, 60, 62, 30],
    u2Label: [208, 96],
    u3: [214, 112, 46, 22],
    u3Label: [214, 140],
    y1: [28, 84, 40, 15],
    y1Label: [28, 104],
    sw1: [26, 186, 60, 60],
    sw1Label: [26, 252],
    led: [108, 208],
    ledLabel: [122, 208],
    sticker: [184, 184, 96, 46],
    spk: [218, 296, 30, 12],
    spkLabel: [218, 286],
    bat: [262, 272, 14, 30],
    batLabel: [258, 306],
    name: [24, 310],
    nameText: 'LIPSUM MAIN · REV C',
    traces:
      'M90 6 V40 H140 V64 M104 6 V30 H200 V62 M70 100 H110 M180 100 H200 M60 190 V170 H150 V130 M240 120 V180 H290 M150 140 V260 H250 V300 M20 150 H60 V200 M200 250 H286 M120 300 H220',
    clusters: [
      [148, 94, 52, 18],
      [48, 92, 30, 6],
      [56, 216, 44, 8],
      [240, 98, 44, 8],
      [130, 268, 30, 8],
    ],
  },
  small: {
    w: 276,
    h: 252,
    zif: [42, 4, 64, 12],
    flexW: 52,
    u1: [96, 44, 64, 64],
    u1Label: [96, 114],
    u1Text: 'U1<br>IPSUM<br>MCU',
    u2: [186, 44, 60, 28],
    u2Label: [186, 78],
    u3: [192, 92, 44, 20],
    u3Label: [192, 118],
    y1: [20, 64, 38, 14],
    y1Label: [20, 84],
    sw1: [22, 138, 56, 56],
    sw1Label: [22, 200],
    led: [98, 160],
    ledLabel: [112, 160],
    sticker: [160, 138, 96, 46],
    spk: [246, 22, 12, 26],
    spkLabel: [222, 30],
    bat: [84, 234, 30, 12],
    batLabel: [84, 224],
    name: [150, 234],
    nameText: 'LIPSUM MAIN · C',
    traces:
      'M70 6 V30 H120 V44 M84 6 V24 H200 V44 M60 72 H96 M160 76 H186 M50 140 V124 H128 V108 M236 100 V130 H270 M128 108 V220 H240 M14 110 H40 V140',
    clusters: [
      [128, 76, 46, 16],
      [40, 72, 26, 6],
      [50, 166, 40, 8],
      [216, 70, 40, 7],
      [140, 200, 18, 6],
    ],
  },
};

/** The mockups' seeded generator (Park–Miller), so the board looks the same every time. */
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const SMD_COLORS = ['#6b5a3a', '#2b2b2b', '#c9a24a', '#8a7556'];

function smdParts(design: BoardDesign): string {
  const rnd = seededRandom(7);
  const parts: string[] = [];
  for (const [x0, y0, r, n] of design.clusters) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.3;
      const turned = rnd() > 0.5;
      const color = SMD_COLORS[Math.floor(rnd() * SMD_COLORS.length)];
      const w = turned ? 6 : 3;
      const h = turned ? 3 : 6;
      parts.push(
        `<span class="int-smd" data-at="${Math.round(x0 + Math.cos(a) * r)},${Math.round(y0 + Math.sin(a) * r)},${w},${h}" style="background: ${color}"></span>`,
      );
    }
  }
  return parts.join('');
}

/** The serial sticker's dot code: a framed 10 × 10 grid. */
function dotCode(): string {
  const rnd = seededRandom(11);
  let cells = '';
  for (let i = 0; i < 100; i++) {
    const edge = i < 10 || i % 10 === 0;
    cells += `<span${edge || rnd() > 0.5 ? ' class="is-on"' : ''}></span>`;
  }
  return `<span class="int-sticker__code">${cells}</span>`;
}

const at = (r: Rect | Point) => r.join(',');

function boardDesign(name: Design): string {
  const d = DESIGNS[name];
  const silk = (p: Point, text: string) =>
    `<span class="int-silk" data-at="${at(p)}">${text}</span>`;
  return `
    <div class="int-board__design" data-design="${name}">
      <svg class="int-traces" viewBox="0 0 ${d.w} ${d.h}" preserveAspectRatio="none"><path d="${d.traces}" /></svg>
      <span class="int-zif" data-at="${at(d.zif)}"></span>
      ${smdParts(d)}
      <span class="int-chip int-chip--qfp" data-at="${at(d.u1)}">${d.u1Text}</span>
      ${silk(d.u1Label, 'U1')}
      <span class="int-chip int-chip--soic" data-at="${at(d.u2)}">CORPUS<br>16K ROM</span>
      ${silk(d.u2Label, 'U2')}
      <span class="int-chip int-chip--soic" data-at="${at(d.u3)}">ENTROPY</span>
      ${silk(d.u3Label, 'U3')}
      <span class="int-crystal" data-at="${at(d.y1)}">16.000</span>
      ${silk(d.y1Label, 'Y1')}
      ${silk(d.sw1Label, 'SW1 FIRMWARE')}
      <span class="int-led" data-at="${at(d.led)},9,6"></span>
      ${silk(d.ledLabel, 'LED1')}
      <span class="int-sticker" data-at="${at(d.sticker)}">${dotCode()}<span>SN 0000417<br>REV C<br>12/2026<br>QC 10</span></span>
      <span class="int-conn" data-at="${at(d.spk)}"></span>
      ${silk(d.spkLabel, 'SPK')}
      <span class="int-conn" data-at="${at(d.bat)}"></span>
      ${silk(d.batLabel, 'BAT')}
      ${silk(d.name, d.nameText)}
    </div>`;
}

/* ── Markup ─────────────────────────────────────────────────────────── */

const MARKER = `
  <svg class="int-marker" viewBox="0 0 64 22" aria-hidden="true">
    <path d="M7 9 C2 9 2 18 7 18 C12 18 12 9 7 9 Z M15 4 L14 19 M22 9 L15 13 L22 19 M28 12 L32 17 L41 4 M47 7 L49 6 L49 19 M58 7 C53 7 53 19 58 19 C63 19 63 7 58 7 Z M62.5 19 L63 19.2" />
  </svg>`;

/** The decorative internals (aria-hidden), the display module, SW1 and close case. */
export function caseMarkup(): string {
  return `
    <div class="int" aria-hidden="true" data-int>
      <span class="int-boss" style="left: 16px; top: 16px"></span>
      <span class="int-boss" style="right: 16px; top: 16px"></span>
      <span class="int-boss" style="left: 16px; bottom: 16px"></span>
      <span class="int-boss" style="right: 16px; bottom: 16px"></span>
      <span class="int-part int-engrave" data-part="engrave">LIPSUM · AL 6061 · CAV 3</span>

      <div class="int-part int-pocket" data-part="gap"></div>
      <div class="int-part int-pocket int-cross" data-part="cross"><span></span><span></span></div>
      <div class="int-part int-pocket int-speaker" data-part="speaker">
        <span class="int-speaker__basket"><span class="int-speaker__cone"></span><span class="int-speaker__cap"></span></span>
      </div>
      <div class="int-part int-pocket" data-part="slot-a"></div>
      <div class="int-part int-pocket" data-part="slot-b"></div>
      <div class="int-part int-pocket int-ribbed" data-part="ribbed"><span></span></div>

      <div class="int-part int-pcb int-board" data-part="board">
        <span class="int-hole" style="left: 6px; top: 6px"></span>
        <span class="int-hole" style="right: 6px; top: 6px"></span>
        <span class="int-hole" style="left: 6px; bottom: 6px"></span>
        <span class="int-hole" style="right: 6px; bottom: 6px"></span>
        ${boardDesign('large')}${boardDesign('small')}
      </div>
      <div class="int-part int-flex int-flex--display" data-part="flex-display"></div>

      <div class="int-part int-battery" data-part="battery">
        <span class="int-battery__seal"></span>
        <div class="int-battery__label">
          <span class="int-label">LI-PO CELL · 3.7 V · 2000 mAh<br>DO NOT PUNCTURE<br>DO NOT LIFT BY THE FLEX<br>KEEP AWAY FROM SHARP PROSE</span>
          ${MARKER}
        </div>
      </div>
      <span class="int-part int-tape" data-part="tape-a"></span>
      <span class="int-part int-tape" data-part="tape-b"></span>

      <div class="int-part int-pcb int-enc" data-part="encoder">
        <span class="int-hole int-enc__hole"></span>
        <span class="int-enc__body"><span class="int-enc__shaft"><span></span></span></span>
        <span class="int-silk int-enc__silk">ENC1<br><span class="int-enc__name">SHUFFLE</span></span>
      </div>
      <div class="int-part int-pcb int-dipboard" data-part="dip">
        <span class="int-dip">${[true, true, false, false].map((on) => `<span class="int-dip__way"><span class="int-dip__lever${on ? ' is-on' : ''}"></span></span>`).join('')}</span>
        <span class="int-silk int-dip__on">ON</span>
        <span class="int-silk int-dip__label">SW2 <span class="int-dip__numbers"><span>1</span><span>2</span><span>3</span><span>4</span></span></span>
      </div>

      <div class="int-part int-flex int-flex--h" data-part="flex-h"><span>— LOREM IPSUM DOLOR SIT AMET · DO NOT FOLD PAST THIS LINE —</span></div>
      <div class="int-part int-flex int-flex--v" data-part="flex-v"><span>IF YOU'VE READ THIS FAR, PRESS SW1</span></div>
      <span class="int-part int-tape int-tape--flex" data-part="flex-tape"></span>

      <svg class="int-part int-wires" data-part="wires"></svg>
      <div class="int-part int-dispmod" data-part="display"></div>
    </div>
    <div class="int-part case-display display" data-part="screen">
      <span class="display__text" data-case-text></span>
      <span class="display__tag" aria-hidden="true" data-case-tag></span>
    </div>
    <button type="button" class="int-part sw1" data-part="sw1" data-sw1 aria-label="SW1: next firmware"><span class="sw1__ring"></span><span class="sw1__cap"></span></button>
    <button type="button" class="int-part case-close silk" data-part="close" data-case-close>close case</button>`;
}

/* ── Layout ─────────────────────────────────────────────────────────── */

/** The front panel's boxes (unzoomed px, relative to the front plate). */
export interface FrontBoxes {
  size: { w: number; h: number };
  header: Box;
  tablist: Box | null;
  display: Box;
  keys: Box;
  data: Box | null;
  footer: Box;
  prefs: Box;
  knob: Box | null;
}

export interface Wire {
  d: string;
  color: 'red' | 'black';
}

export interface CaseLayout {
  mode: Mode;
  design: Design;
  /** The encoder and DIP boards: the desktop mockup's (large) or the phone's (small). */
  kit: Design;
  /** Battery seal along its left edge (tall pouch) or top edge (wide pouch). */
  seal: 'left' | 'top';
  parts: Record<string, Box>;
  wires: Wire[];
}

/** A mockup rect on the board, at the board's real size (sizes stay fixed). */
function onBoard(board: Box, d: BoardDesign, r: Rect | Point): Box {
  const [x, y, w = 0, h = 0] = r;
  const px = clamp(Math.round((x * board.w) / d.w), 2, board.w - w - 2);
  const py = clamp(Math.round((y * board.h) / d.h), 2, board.h - h - 2);
  return box(board.x + px, board.y + py, w, h);
}

/** Two leads (red, black) from a connector to a point, curving like loose wire. */
function leads(from: Box, to: { x: number; y: number }): Wire[] {
  const ax = cx(from);
  const ay = cy(from);
  const dx = to.x - ax;
  const dy = to.y - ay;
  const len = Math.hypot(dx, dy) || 1;
  // Perpendicular offset, so the two leads run side by side.
  const ox = (-dy / len) * 4;
  const oy = (dx / len) * 4;
  const horizontal = Math.abs(dx) > Math.abs(dy);
  const path = (k: number) => {
    const x1 = ax + ox * k;
    const y1 = ay + oy * k;
    const x2 = to.x + ox * k;
    const y2 = to.y + oy * k;
    const c1 = horizontal ? [x1 + dx * 0.45, y1 + dy * 0.1] : [x1 + dx * 0.1, y1 + dy * 0.45];
    const c2 = horizontal ? [x2 - dx * 0.4, y2 + dy * 0.1] : [x2 + dx * 0.1, y2 - dy * 0.4];
    const n = (v: number) => Math.round(v * 10) / 10;
    return `M${n(x1)} ${n(y1)} C${n(c1[0] ?? 0)} ${n(c1[1] ?? 0)} ${n(c2[0] ?? 0)} ${n(c2[1] ?? 0)} ${n(x2)} ${n(y2)}`;
  };
  return [
    { d: path(-1), color: 'red' },
    { d: path(1), color: 'black' },
  ];
}

/** Where a lead from `from` lands on a rect: its nearest edge, a few px in. */
function landOnRect(from: Box, target: Box) {
  const x = clamp(cx(from), target.x + 10, right(target) - 10);
  const y = clamp(cy(from), target.y + 10, bottom(target) - 10);
  return { x, y };
}

export function layoutCase(f: FrontBoxes): CaseLayout {
  const { keys: K, footer: F, display } = f;
  const mode: Mode = f.data && f.data.w > 0 ? 'wide' : K.w > K.h * 1.1 ? 'side' : 'tall';
  const p: Record<string, Box> = {};

  p.display = box(display.x - 6, display.y - 6, display.w + 12, display.h + 12);
  p.screen = display;
  p.engrave = box(f.header.x + 6, f.header.y + 2, 220, 16);
  const closeAt = f.tablist ?? box(right(f.header) - 110, f.header.y, 110, f.header.h);
  p.close = box(right(closeAt) - 104, cy(closeAt) - 14, 104, 28);

  const prefsX = cx(f.prefs);
  const prefsY = cy(f.prefs);
  const knob = f.knob && f.knob.w > 0 ? f.knob : null;
  const fBottom = bottom(F);

  let board: Box;
  let batt: Box;
  if (mode === 'wide' && f.data) {
    // Desktop mockup: board under Text with a pocket beside it; the battery
    // under Data; the cross boss and speaker below the board; slots and a
    // ribbed pocket below the battery.
    const D = f.data;
    board = box(K.x, K.y, Math.min(300, K.w - 36), clamp(K.h * 0.72, 240, K.h));
    batt = box(D.x, K.y, D.w, clamp(K.h * 0.84, 240, K.h));
    p.gap = box(right(board) + 10, board.y - 4, Math.max(24, D.x - right(board) - 20), board.h);
    p.encoder = knob
      ? box(cx(knob) - 87, cy(knob) - 66, 116, 108)
      : box(right(F) - 116, fBottom - 108, 116, 108);
    p.dip = box(prefsX - 41, prefsY - 27, 104, 66);
    const y0 = bottom(board) + 18;
    const cross = Math.min(148, p.dip.y - 14 - y0);
    p.cross = cross >= 56 ? box(K.x + 2, y0, cross, cross) : NONE;
    const sp = clamp(fBottom - y0 - 8, 56, 136);
    p.speaker = box(
      Math.max(right(p.cross) + 22, K.x + K.w * 0.52),
      clamp(y0 + 60, y0, fBottom - sp - 4),
      sp,
      sp,
    );
    const slotsX = D.x - 36;
    const slotsMax = p.encoder.x - 16 - slotsX;
    p['slot-a'] = box(slotsX, bottom(batt) + 24, Math.min(260, slotsMax), 16);
    p['slot-b'] = box(slotsX, bottom(batt) + 54, Math.min(200, slotsMax), 16);
    const ribY = bottom(batt) + 88;
    p.ribbed = box(slotsX, ribY, Math.min(262, slotsMax), Math.min(84, fBottom - ribY));
    if (p.ribbed.h < 30) p.ribbed = NONE;
  } else if (mode === 'tall') {
    // Mobile mockup: board over battery, a side column with the speaker and
    // a ribbed pocket; the DIP, a small cross boss and slots in the footer.
    const side = Math.min(76, Math.round(K.w * 0.22));
    board = box(K.x, K.y, K.w - side - 4, Math.round(K.h * 0.52));
    batt = box(K.x, bottom(board) + 18, board.w, bottom(K) - bottom(board) - 18);
    p.gap = NONE;
    p.speaker = box(right(board) + 4, K.y, side, side);
    p.ribbed = box(right(board) + 12, K.y + side + 12, side - 16, 96);
    p.encoder = knob
      ? box(cx(knob) - 54, cy(knob) - 39, 84, 66)
      : box(right(F) - 84, cy(F) - 33, 84, 66);
    p.dip = box(prefsX - 39, prefsY - 25, 98, 62);
    p.cross = box(right(p.dip) + 14, p.dip.y, 64, 62);
    const slotsMax = p.encoder.x - 12 - (right(p.cross) + 12);
    p['slot-a'] = box(right(p.cross) + 12, p.dip.y + 8, Math.min(80, slotsMax), 14);
    p['slot-b'] = box(right(p.cross) + 12, p.dip.y + 32, Math.min(60, slotsMax), 14);
  } else {
    // Short landscape: board and battery side by side in the key column;
    // the DIP, speaker and encoder along the side column's footer.
    board = box(K.x, K.y, Math.round(K.w * 0.58), K.h);
    batt = box(right(board) + 14, K.y, K.w - board.w - 14, K.h);
    p.gap = NONE;
    p.ribbed = NONE;
    p.cross = NONE;
    p.encoder = knob
      ? box(cx(knob) - 54, cy(knob) - 39, 84, 66)
      : box(right(F) - 84, cy(F) - 33, 84, 66);
    p.dip = box(prefsX - 39, prefsY - 25, 98, 62);
    const gapStart = right(p.dip) + 10;
    const sp = clamp(Math.min(F.h + 10, p.encoder.x - 10 - gapStart), 0, 76);
    p.speaker = box((gapStart + p.encoder.x - 10) / 2 - sp / 2, cy(F) - sp / 2, sp, sp);
    p['slot-a'] = NONE;
    p['slot-b'] = NONE;
  }
  p.board = board;
  p.battery = batt;
  const design: Design = board.h >= 300 ? 'large' : 'small';
  const d = DESIGNS[design];

  // SW1 sits on the board, where the mockup puts it.
  p.sw1 = onBoard(board, d, d.sw1);

  // Display flex: from under the display module down onto the ZIF
  // connector. In short landscape the display is beside the board, so the
  // flex runs across instead.
  const zif = onBoard(board, d, d.zif);
  if (mode === 'side') {
    const y = clamp(cy(display) - 22, board.y + 10, bottom(board) - 54);
    p['flex-display'] = box(right(p.display) - 6, y, board.x + 8 - (right(p.display) - 6), 44);
  } else {
    const top = bottom(p.display) - 4;
    p['flex-display'] = box(cx(zif) - d.flexW / 2, top, d.flexW, zif.y + 8 - top);
  }

  // The long flex: board → encoder, across then down, with kapton tape.
  const enc = p.encoder;
  if (mode === 'wide') {
    const y = board.y + Math.round(board.h * 0.38);
    const vx = enc.x + 22;
    p['flex-v'] = box(vx, y, 44, enc.y + 18 - y);
    p['flex-h'] = box(right(board) - 28, y, vx + 44 - (right(board) - 28), 44);
    p['flex-tape'] = box(batt.x + batt.w * 0.345, y - 14, 58, 72);
    p['tape-a'] = box(batt.x + 6, batt.y + 20, 54, Math.min(150, batt.h * 0.4));
    p['tape-b'] = box(right(batt) - 62, batt.y + batt.h * 0.64, 56, Math.min(130, batt.h * 0.33));
  } else if (mode === 'tall') {
    const y = board.y + Math.round(board.h * 0.79);
    const vx = enc.x + 32;
    p['flex-v'] = box(vx, y, 40, enc.y + 12 - y);
    p['flex-h'] = box(right(board) - 22, y, vx + 40 - (right(board) - 22), 40);
    p['flex-tape'] = box(vx - 8, y + p['flex-v'].h * 0.43, 56, 50);
    p['tape-a'] = box(batt.x + 8, batt.y + 22, 44, Math.min(130, batt.h - 40));
    p['tape-b'] = NONE;
  } else {
    // The encoder is left of the board: out of the board's left edge below
    // the display module, across, then down.
    const y = Math.max(board.y + 26, bottom(p.display) + 16);
    const vx = enc.x + 22;
    p['flex-v'] = box(vx, y, 40, enc.y + 12 - y);
    p['flex-h'] = box(vx, y, board.x + 22 - vx, 40);
    p['flex-tape'] = box(vx - 8, y + p['flex-v'].h * 0.45, 56, 44);
    p['tape-a'] = box(batt.x + 6, batt.y + 20, 48, Math.min(140, batt.h * 0.4));
    p['tape-b'] = box(right(batt) - 56, batt.y + batt.h * 0.64, 50, Math.min(110, batt.h * 0.33));
  }

  // Leads: speaker → SPK, battery → BAT.
  const wires: Wire[] = [];
  const spk = onBoard(board, d, d.spk);
  const bat = onBoard(board, d, d.bat);
  if (p.speaker.w > 0) {
    const r = p.speaker.w * 0.36;
    const sx = cx(p.speaker);
    const sy = cy(p.speaker);
    const len = Math.hypot(cx(spk) - sx, cy(spk) - sy) || 1;
    wires.push(
      ...leads(spk, { x: sx + ((cx(spk) - sx) / len) * r, y: sy + ((cy(spk) - sy) / len) * r }),
    );
  }
  wires.push(...leads(bat, landOnRect(bat, batt)));
  p.wires = box(0, 0, f.size.w, f.size.h);

  const seal = batt.h > batt.w ? 'left' : 'top';
  return { mode, design, kit: mode === 'wide' ? 'large' : 'small', seal, parts: p, wires };
}

/* ── Placement ──────────────────────────────────────────────────────── */

/** Position every part in `shell` (also used by the bench). */
export function applyPlacement(shell: HTMLElement, layout: CaseLayout) {
  const { parts } = layout;
  const int = shell.querySelector<HTMLElement>('[data-int]');
  if (int) {
    int.dataset.mode = layout.mode;
    int.dataset.design = layout.design;
    int.dataset.kit = layout.kit;
    int.dataset.seal = layout.seal;
  }
  for (const el of shell.querySelectorAll<HTMLElement>('[data-part]')) {
    const b = parts[el.dataset.part as string];
    if (!b) continue;
    el.style.left = `${b.x}px`;
    el.style.top = `${b.y}px`;
    el.style.width = `${b.w}px`;
    el.style.height = `${b.h}px`;
    el.toggleAttribute('hidden', b.w === 0 || b.h === 0);
  }

  // The active board design, its parts at the mockup positions scaled to fit.
  const board = parts.board;
  const d = DESIGNS[layout.design];
  for (const design of shell.querySelectorAll<HTMLElement>('[data-design]')) {
    const active = design.dataset.design === layout.design;
    design.hidden = !active;
    if (!active || !board) continue;
    for (const el of design.querySelectorAll<HTMLElement>('[data-at]')) {
      const [x = 0, y = 0, w, h] = (el.dataset.at ?? '').split(',').map(Number);
      const r: Rect | Point = w === undefined || h === undefined ? [x, y] : [x, y, w, h];
      const b = onBoard(box(0, 0, board.w, board.h), d, r);
      el.style.left = `${b.x}px`;
      el.style.top = `${b.y}px`;
      if (w !== undefined && h !== undefined) {
        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
      }
    }
  }

  const svg = shell.querySelector<SVGSVGElement>('.int-wires');
  if (svg) {
    svg.setAttribute('viewBox', `0 0 ${parts.wires?.w ?? 0} ${parts.wires?.h ?? 0}`);
    svg.innerHTML = layout.wires
      .map((w) => `<path class="int-wire int-wire--${w.color}" d="${w.d}" />`)
      .join('');
  }
}
