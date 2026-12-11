/**
 * The Data panel (spec/data.md): one row per data type, each showing the exact
 * value it will copy. Click or tap copies and gives the row a fresh value;
 * the knob shuffles every row. Loaded lazily, as its own chunk.
 *
 * Semantics: two lists of native buttons under real headings, one tab stop
 * with a roving tabindex. Up/Down/Home/End move, Enter/Space copy, R gives the
 * focused row a new value without copying.
 */
import type { DisplayContent, PanelContext } from '../device.ts';
import { reducedMotion } from '../device.ts';
import { DATA_TYPES, type DataType } from './generators.ts';
import { SCRAMBLE_MS, scrambleFrame, settledAt } from './scramble.ts';

export interface DataPanel {
  describe(): DisplayContent | null;
  shuffle(): void;
  /** New values for every row if the firmware's data voice changed. */
  refresh(): void;
}

/** Shortest time a row stays down, so even a quick tap reads as a press. */
const PRESS_MS = 90;

const SECTIONS = [
  { id: 'person', title: 'person &amp; contact' },
  { id: 'address', title: 'address' },
] as const;

const spoken = (type: DataType, value: string) =>
  `${type.label[0]?.toUpperCase()}${type.label.slice(1)}, ${value.replace('\n', ', ')}`;

function rowMarkup(type: DataType, tabStop: boolean): string {
  return `<li><button type="button" class="key key--row" data-type="${type.id}" tabindex="${tabStop ? 0 : -1}" aria-describedby="data-hint">
      <span class="silk row__label">${type.label}</span>
      <span class="tape"><span class="tape__value"></span></span>
      <span class="led" aria-hidden="true"></span>
    </button></li>`;
}

export function mountDataPanel(root: HTMLElement, ctx: PanelContext): DataPanel {
  root.innerHTML = `${SECTIONS.map(
    (section, i) => `
      <div class="data__section">
        <h3 class="silk data__heading">${section.title}</h3>
        <ul class="tray data__rows">
          ${DATA_TYPES.filter((t) => t.section === section.id)
            .map((t) => rowMarkup(t, i === 0 && t === DATA_TYPES[0]))
            .join('')}
        </ul>
      </div>`,
  ).join('')}
    <p id="data-hint" class="visually-hidden">Enter to copy. R for a new value.</p>`;

  const rows = [...root.querySelectorAll<HTMLButtonElement>('.key--row')];
  const typeOf = new Map(
    rows.map((row) => [row, DATA_TYPES.find((t) => t.id === row.dataset.type) as DataType]),
  );
  /** The value each row will copy; the tape catches up once it settles. */
  const values = new Map<HTMLButtonElement, string>();
  /** The latest scramble per row; an older one stops when it sees a newer. */
  const runs = new Map<HTMLButtonElement, number>();

  /** The voice the rows were last filled in (spec/data.md → Firmware voices). */
  let voice = ctx.dataVoice();
  let hovered: HTMLButtonElement | null = null;
  let focused: HTMLButtonElement | null = null;
  let pressed: HTMLButtonElement | null = null;
  let pressedAt = 0;
  let releaseTimer: number | undefined;

  const rowOf = (el: EventTarget | null) =>
    el instanceof Element ? el.closest<HTMLButtonElement>('.key--row') : null;

  /* ── Values ────────────────────────────────────────────────────────── */

  function setValue(row: HTMLButtonElement, delay = 0) {
    const type = typeOf.get(row);
    if (!type) return;
    const value = type.generate(Math.random, voice);
    values.set(row, value);
    row.setAttribute('aria-label', spoken(type, value));
    const tape = row.querySelector<HTMLElement>('.tape__value');
    if (!tape) return;
    const run = (runs.get(row) ?? 0) + 1; // a newer value cancels this one
    runs.set(row, run);
    if (!tape.textContent || reducedMotion()) {
      tape.textContent = value;
      return;
    }
    // Scramble, then reveal left to right. The tape itself never moves.
    const start = performance.now() + delay;
    let lastTick = -Infinity;
    const frame = (now: number) => {
      if (runs.get(row) !== run) return;
      const elapsed = now - start;
      if (elapsed >= SCRAMBLE_MS.hold + SCRAMBLE_MS.reveal) {
        tape.textContent = value;
        return;
      }
      if (elapsed >= 0 && now - lastTick >= SCRAMBLE_MS.tick) {
        lastTick = now;
        tape.textContent = scrambleFrame(value, settledAt(elapsed, value.length), Math.random);
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  function refresh() {
    const next = ctx.dataVoice();
    if (next === voice) return;
    voice = next;
    shuffle();
  }

  function shuffle() {
    rows.forEach((row, i) => {
      setValue(row, i * SCRAMBLE_MS.stagger);
    });
  }

  /* ── Rendering ─────────────────────────────────────────────────────── */

  function render() {
    for (const row of rows) {
      row.classList.toggle('is-lit', row === hovered || row === focused);
      row.classList.toggle('is-pressed', row === pressed);
    }
  }

  function describe(): DisplayContent | null {
    const row = hovered ?? focused;
    const type = row && typeOf.get(row);
    if (!type) return null;
    return { text: `Copy ${type.label}`, tag: row === focused ? 'R new' : undefined };
  }

  function update(claim: boolean) {
    render();
    if (claim && (hovered || focused)) ctx.display.claim('data');
    else ctx.display.render();
  }

  /* ── Press and copy ────────────────────────────────────────────────── */

  function pressDown(row: HTMLButtonElement) {
    clearTimeout(releaseTimer);
    if (!pressed) ctx.onPress?.('down');
    pressed = row;
    pressedAt = performance.now();
    render();
  }

  function pressUp() {
    if (!pressed) return;
    clearTimeout(releaseTimer);
    releaseTimer = window.setTimeout(
      () => {
        pressed = null;
        render();
        ctx.onPress?.('up');
      },
      Math.max(0, PRESS_MS - (performance.now() - pressedAt)),
    );
  }

  function copy(row: HTMLButtonElement) {
    const type = typeOf.get(row);
    const value = values.get(row);
    if (!type || value === undefined) return;
    // The value was made before the click, so the write starts inside it.
    ctx
      .copy(value, type.label, () => row.focus())
      .then((ok) => {
        if (ok) setValue(row); // a fresh value for the next click
      });
  }

  /* ── Pointer ───────────────────────────────────────────────────────── */

  root.addEventListener('pointerover', (e) => {
    if (ctx.touchLike(e)) return;
    const row = rowOf(e.target);
    if (row && row !== hovered) {
      hovered = row;
      update(true);
    }
  });

  root.addEventListener('pointerout', (e) => {
    if (ctx.touchLike(e) || !hovered) return;
    if (rowOf(e.relatedTarget) === hovered) return;
    hovered = null;
    update(false);
  });

  root.addEventListener('pointerdown', (e) => {
    const row = rowOf(e.target);
    if (row && e.button === 0) pressDown(row);
  });
  for (const type of ['pointerup', 'pointercancel'] as const) {
    window.addEventListener(type, pressUp);
  }

  // A mouse press shouldn't move focus: the display follows the pointer, and
  // a focused row would keep it after the pointer leaves.
  root.addEventListener('mousedown', (e) => {
    if (rowOf(e.target)) e.preventDefault();
  });

  root.addEventListener('click', (e) => {
    const row = rowOf(e.target);
    if (row) copy(row); // touch too: the preview is the confirmation
  });

  /* ── Keyboard ──────────────────────────────────────────────────────── */

  function moveTo(row: HTMLButtonElement | undefined) {
    if (!row) return;
    for (const r of rows) r.tabIndex = r === row ? 0 : -1;
    row.focus();
  }

  root.addEventListener('focusin', (e) => {
    const row = rowOf(e.target);
    if (!row) return;
    for (const r of rows) r.tabIndex = r === row ? 0 : -1;
    focused = row;
    update(true);
  });

  root.addEventListener('focusout', (e) => {
    if (rowOf(e.relatedTarget)) return; // moving between rows
    focused = null;
    pressUp();
    update(false);
  });

  root.addEventListener('keydown', (e) => {
    const row = rowOf(e.target);
    if (!row || e.altKey || e.ctrlKey || e.metaKey) return;
    const i = rows.indexOf(row);
    const go: Record<string, number> = {
      ArrowDown: Math.min(rows.length - 1, i + 1),
      ArrowUp: Math.max(0, i - 1),
      Home: 0,
      End: rows.length - 1,
    };
    const target = go[e.key];
    if (target !== undefined) {
      e.preventDefault();
      moveTo(rows[target]);
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      setValue(row);
    } else if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
      pressDown(row); // the native button click copies
    }
  });

  root.addEventListener('keyup', (e) => {
    if (e.key === 'Enter' || e.key === ' ') pressUp();
  });

  for (const row of rows) setValue(row);
  render();
  return { describe, shuffle, refresh };
}
