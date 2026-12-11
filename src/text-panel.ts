/**
 * The Text panel: a key grid for words, sentences and paragraphs, wired for
 * mouse, keyboard and touch (spec/behavior.md). Mouse hover selects and click
 * copies; a tap only selects, and the round copy key copies.
 *
 * Semantics: the grid is a listbox of three groups of options. One tab stop
 * with a roving tabindex; DOM focus moves to the options and selection
 * follows focus. Only copy results are announced (by the device).
 */
import type { DisplayContent, PanelContext } from './device.ts';
import {
  amountLabel,
  COUNTS,
  entry,
  initialState,
  isNavKey,
  type NavState,
  navigate,
  type Selection,
  sameSelection,
  select,
  tagLabel,
  UNITS,
} from './selection.ts';

/** Shortest time keys stay down, so even a quick tap reads as a press. */
const PRESS_MS = 90;

const optionId = ({ unit, count }: Selection) => `key-${unit}-${count}`;

const VARIANT = { words: 'key--word', sentences: 'key--sentence', paragraphs: 'key--paragraph' };

function option(selection: Selection, tabStop: boolean): string {
  return `<div class="key ${VARIANT[selection.unit]}" role="option" id="${optionId(selection)}"
    aria-label="${amountLabel(selection)}" aria-selected="false" tabindex="${tabStop ? 0 : -1}"
    data-unit="${selection.unit}" data-count="${selection.count}"><span class="key__cap"></span></div>`;
}

function row(unit: (typeof UNITS)[number]): string {
  const keys = Array.from({ length: COUNTS[unit] }, (_, i) =>
    option({ unit, count: i + 1 }, unit === 'words' && i === 0),
  ).join('');
  const numbers =
    unit === 'words'
      ? `<div class="keys__numbers" aria-hidden="true">${Array.from(
          { length: COUNTS.words },
          (_, i) => `<span class="silk">${String(i + 1).padStart(2, '0')}</span>`,
        ).join('')}</div>`
      : '';
  return `<div class="keys__row keys__row--${unit}" role="group" aria-labelledby="label-${unit}">
      <div>${numbers}<div class="tray tray--${unit}">${keys}</div></div>
      <span class="silk keys__label" id="label-${unit}">${unit}</span>
    </div>`;
}

export function textPanelMarkup(): string {
  return `
    <div class="keys" role="listbox" aria-label="Amount to copy" aria-describedby="copy-hint" data-keys>
      ${UNITS.map(row).join('')}
    </div>
    <p id="copy-hint" class="visually-hidden">Press Enter to copy</p>`;
}

interface TextOptions {
  /**
   * Must be synchronous: it runs inside the click/keypress (see clipboard.ts).
   * Null while the active firmware is still loading: nothing is copied.
   */
  generateText: (selection: Selection) => string | null;
  /** The round touch copy key, which lives in the device footer. */
  copyWrap: HTMLElement;
  copyButton: HTMLButtonElement;
}

export function mountTextPanel(
  panel: HTMLElement,
  ctx: PanelContext,
  { generateText, copyWrap, copyButton }: TextOptions,
) {
  const keys = panel.querySelector<HTMLElement>('[data-keys]');
  if (!keys) throw new Error('missing [data-keys]');
  const options = [...keys.querySelectorAll<HTMLElement>('[role="option"]')];

  let state: NavState = initialState();
  /** Last non-null selection: where the tab stop and focus entry go. */
  let last: Selection | null = null;
  /** What made the selection (mouse hover, touch or keyboard). */
  let source: 'pointer' | 'touch' | 'keyboard' = 'keyboard';
  /** Touch-like pointer currently dragging across the keys. */
  let dragId: number | null = null;
  /** Lit keys are held down together while a press lasts. */
  let pressing = false;
  let pressedAt = 0;
  let releaseTimer: number | undefined;

  const selectionOf = (el: Element | null): Selection | null => {
    const opt = el?.closest<HTMLElement>('[role="option"]');
    if (!opt || !keys.contains(opt)) return null;
    return { unit: opt.dataset.unit as Selection['unit'], count: Number(opt.dataset.count) };
  };
  const optionFor = (s: Selection) => options.find((o) => o.id === optionId(s));
  const focusedSelection = () =>
    keys.contains(document.activeElement) ? selectionOf(document.activeElement) : null;

  /* ── Rendering ─────────────────────────────────────────────────────── */

  function renderKeys() {
    const sel = state.selection;
    const stop = sel ?? entry(state, last);
    for (const opt of options) {
      const s = selectionOf(opt);
      if (!s) continue;
      const lit = sel !== null && s.unit === sel.unit && s.count <= sel.count;
      opt.classList.toggle('is-lit', lit);
      opt.classList.toggle('is-pressed', lit && pressing);
      opt.setAttribute('aria-selected', String(sameSelection(s, sel)));
      opt.tabIndex = sameSelection(s, stop) ? 0 : -1;
    }
  }

  function describe(): DisplayContent | null {
    const sel = state.selection;
    return sel ? { text: `Copy ${amountLabel(sel)}`, tag: tagLabel(sel) } : null;
  }

  /* The touch copy key rises when there's a selection, and is otherwise
     lowered and out of the accessibility tree and tab order. */
  function renderCopyKey() {
    const sel = state.selection;
    copyWrap.classList.toggle('is-raised', sel !== null);
    copyWrap.inert = sel === null;
    copyButton.setAttribute('aria-label', sel ? `Copy ${amountLabel(sel)}` : 'Copy');
  }

  function setSelection(next: Selection | null, from: typeof source = source) {
    const changed = !sameSelection(next, state.selection);
    if (!changed && from === source) return;
    source = from;
    state = select(state, next);
    if (next) last = next;
    renderKeys();
    renderCopyKey();
    // A new selection takes the display (ending a confirmation); clearing doesn't.
    if (next && changed) ctx.display.claim('text');
    else ctx.display.render();
  }

  /* ── Copy ──────────────────────────────────────────────────────────── */

  /* All lit keys go down and come up together, as one class change. */
  function pressDown() {
    clearTimeout(releaseTimer);
    if (!pressing) ctx.onPress?.('down');
    pressing = true;
    pressedAt = performance.now();
    renderKeys();
  }

  function pressUp() {
    if (!pressing) return;
    clearTimeout(releaseTimer);
    releaseTimer = window.setTimeout(
      () => {
        pressing = false;
        renderKeys();
        ctx.onPress?.('up');
      },
      Math.max(0, PRESS_MS - (performance.now() - pressedAt)),
    );
  }

  function copy(sel: Selection) {
    // Generate and start the clipboard write synchronously, inside the event.
    const text = generateText(sel);
    if (text === null) return; // the firmware is loading; the display says so
    ctx.copy(text, amountLabel(sel), () =>
      (optionFor(state.selection ?? entry(state, last)) ?? options[0])?.focus(),
    );
  }

  /* ── Pointer ───────────────────────────────────────────────────────── */

  // A tap outside the grid and the copy key clears the selection.
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!ctx.touchLike(e)) return;
      const target = e.target as Element;
      if (
        !keys.contains(target) &&
        !copyWrap.contains(target) &&
        !target.closest?.('[data-manual]')
      ) {
        setSelection(null, 'touch');
      }
    },
    { capture: true },
  );

  for (const type of ['pointerup', 'pointercancel'] as const) {
    window.addEventListener(type, (e) => {
      if (e.pointerId === dragId) dragId = null;
      pressUp();
    });
  }

  keys.addEventListener('pointerover', (e) => {
    if (ctx.touchLike(e)) return;
    const sel = selectionOf(e.target as Element);
    if (sel) setSelection(sel, 'pointer'); // gaps between keys keep the current selection
  });

  keys.addEventListener('pointerleave', (e) => {
    if (ctx.touchLike(e)) return;
    pressUp();
    // Keyboard focus in the grid keeps its selection; otherwise clear.
    setSelection(focusedSelection(), 'keyboard');
  });

  keys.addEventListener('pointerdown', (e) => {
    const sel = selectionOf(e.target as Element);
    if (ctx.touchLike(e)) {
      // A tap selects; dragging a finger moves the selection with it.
      dragId = e.pointerId;
      if (sel) setSelection(sel, 'touch');
      return;
    }
    if (e.button !== 0 || !sel) return;
    setSelection(sel, 'pointer');
    pressDown();
  });

  keys.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dragId) return;
    // Touch pointers are captured by the key they started on, so look up
    // what's under the finger now. Gaps keep the current selection.
    const sel = selectionOf(document.elementFromPoint(e.clientX, e.clientY));
    if (sel) setSelection(sel, 'touch');
  });

  // A mouse press shouldn't move focus (so leaving the grid still clears).
  keys.addEventListener('mousedown', (e) => {
    if (selectionOf(e.target as Element)) e.preventDefault();
  });

  // Long-press would open the callout menu over the keys.
  keys.addEventListener('contextmenu', (e) => {
    if (selectionOf(e.target as Element)) e.preventDefault();
  });

  keys.addEventListener('click', (e) => {
    const sel = selectionOf(e.target as Element);
    if (!sel) return;
    // Screen readers activate with a bare click (no pointerdown), so a click
    // always selects too.
    if (ctx.lastPressTouch()) {
      setSelection(sel, 'touch'); // a tap only selects; the copy key copies
      return;
    }
    setSelection(sel, 'pointer');
    copy(sel);
  });

  /* ── Copy key (touch) ─────────────────────────────────────────────── */

  copyButton.addEventListener('pointerdown', () => {
    if (state.selection) pressDown(); // the lit keys go down with it
  });

  copyButton.addEventListener('click', () => {
    const sel = state.selection;
    if (sel) copy(sel); // the selection stays, to copy again
  });

  /* ── Keyboard ──────────────────────────────────────────────────────── */

  keys.addEventListener('focusin', (e) => {
    const sel = selectionOf(e.target as Element);
    if (sel) setSelection(sel, 'keyboard'); // selection follows focus
  });

  keys.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const focused = focusedSelection();
    if (isNavKey(e.key)) {
      e.preventDefault();
      const from = state.selection ?? focused;
      const next = navigate(select(state, from), e.key);
      optionFor(next)?.focus();
      setSelection(next, 'keyboard'); // also covers re-selecting after Escape
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (e.repeat) return;
      const sel = state.selection ?? focused;
      if (!sel) return;
      setSelection(sel, 'keyboard');
      pressDown();
      copy(sel);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setSelection(null, 'keyboard');
    }
  });

  keys.addEventListener('keyup', (e) => {
    if (e.key === 'Enter' || e.key === ' ') pressUp();
  });
  keys.addEventListener('focusout', pressUp);

  renderKeys();
  renderCopyKey();
  return { describe, select: (sel: Selection | null) => setSelection(sel, 'pointer') };
}
