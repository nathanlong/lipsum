/**
 * The Text tab device: display + key grid, wired for mouse and keyboard
 * (spec/behavior.md). Touch arrives in M4.
 *
 * Semantics: the grid is a listbox of three groups of options. One tab stop
 * with a roving tabindex; DOM focus moves to the options and selection
 * follows focus. Only copy results are announced, through a status region.
 */
import { copyText } from './clipboard.ts';
import { checkIcon } from './icons.ts';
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

/** How long the "Copied" confirmation stays on the display. */
export const CONFIRM_MS = 1500;
/** Shortest time keys stay down, so even a quick tap reads as a press. */
const PRESS_MS = 90;

export interface DeviceOptions {
  /** Must be synchronous: it runs inside the click/keypress (see clipboard.ts). */
  generateText: (selection: Selection) => string;
}

const optionId = ({ unit, count }: Selection) => `key-${unit}-${count}`;

const screws = () =>
  ['tl', 'tr', 'bl', 'br']
    .map((c) => `<span class="screw screw--${c}" aria-hidden="true"></span>`)
    .join('');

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

export function deviceMarkup(): string {
  return `
    <div class="chassis device" data-device>
      ${screws()}
      <header class="device__header"><h1 class="wordmark">lipsum</h1></header>
      <div class="display" data-display>
        <span class="display__text" data-display-text></span>
        <span class="display__tag" aria-hidden="true" data-display-tag></span>
      </div>
      <div class="keys" role="listbox" aria-label="Amount to copy" aria-describedby="copy-hint" data-keys>
        ${UNITS.map(row).join('')}
      </div>
      <p id="copy-hint" class="visually-hidden">Press Enter to copy</p>
      <div class="manual-copy" data-manual hidden>
        <label class="silk" for="manual-copy-text">couldn’t copy: select and copy this text</label>
        <textarea id="manual-copy-text" class="manual-copy__text" readonly rows="4"></textarea>
      </div>
    </div>
    <div role="status" class="visually-hidden" data-status></div>`;
}

export function mountDevice(root: HTMLElement, { generateText }: DeviceOptions) {
  root.innerHTML = deviceMarkup();
  const q = <T extends HTMLElement>(sel: string) => {
    const el = root.querySelector<T>(sel);
    if (!el) throw new Error(`missing ${sel}`);
    return el;
  };
  const device = q('[data-device]');
  const keys = q('[data-keys]');
  const display = q('[data-display]');
  const displayText = q('[data-display-text]');
  const displayTag = q('[data-display-tag]');
  const status = q('[data-status]');
  const manual = q('[data-manual]');
  const manualText = q<HTMLTextAreaElement>('#manual-copy-text');
  const options = [...keys.querySelectorAll<HTMLElement>('[role="option"]')];

  let state: NavState = initialState();
  /** Last non-null selection: where the tab stop and focus entry go. */
  let last: Selection | null = null;
  let confirmTimer: number | undefined;
  /** What made the selection: the end notch shows only for the keyboard. */
  let source: 'pointer' | 'keyboard' = 'keyboard';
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
      const current = sameSelection(s, sel);
      opt.classList.toggle('is-lit', lit);
      // The notch marks the end for keyboard users; under a mouse it's noise.
      opt.classList.toggle('is-end', current && source === 'keyboard');
      opt.classList.toggle('is-pressed', lit && pressing);
      opt.setAttribute('aria-selected', String(current));
      opt.tabIndex = sameSelection(s, stop) ? 0 : -1;
    }
  }

  function renderDisplay() {
    if (confirmTimer !== undefined) return; // the confirmation is showing
    display.removeAttribute('data-state');
    const sel = state.selection;
    if (sel) {
      displayText.className = 'display__text';
      displayText.textContent = `Copy ${amountLabel(sel)}`;
      displayTag.textContent = tagLabel(sel);
      displayTag.hidden = false;
    } else {
      displayText.className = 'display__text display__dim';
      displayText.textContent = 'Choose an amount';
      hideTag();
    }
  }

  function hideTag() {
    displayTag.hidden = true;
    displayTag.textContent = '';
  }

  function setSelection(next: Selection | null, from: typeof source = source) {
    if (sameSelection(next, state.selection) && from === source) return;
    source = from;
    state = select(state, next);
    if (next) {
      last = next;
      // A new selection replaces the confirmation immediately; clearing doesn't.
      endConfirmation();
    }
    renderKeys();
    renderDisplay();
  }

  function endConfirmation() {
    if (confirmTimer === undefined) return;
    clearTimeout(confirmTimer);
    confirmTimer = undefined;
  }

  /* ── Copy ──────────────────────────────────────────────────────────── */

  function announce(message: string) {
    // Clear first so repeating the same message is announced again.
    status.textContent = '';
    setTimeout(() => {
      status.textContent = message;
    }, 50);
  }

  /* All lit keys go down and come up together, as one class change. */
  function pressDown() {
    clearTimeout(releaseTimer);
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
      },
      Math.max(0, PRESS_MS - (performance.now() - pressedAt)),
    );
  }

  function copy(sel: Selection) {
    // Generate and start the clipboard write synchronously, inside the event.
    const text = generateText(sel);
    const result = copyText(text);
    result.then((ok) => (ok ? confirm(sel) : fail(text)));
  }

  function confirm(sel: Selection) {
    manual.hidden = true;
    endConfirmation();
    display.dataset.state = 'copied';
    displayText.className = 'display__text';
    displayText.innerHTML = `Copied ${amountLabel(sel)}${checkIcon()}`;
    hideTag();
    announce(`Copied ${amountLabel(sel)}`);
    confirmTimer = window.setTimeout(() => {
      confirmTimer = undefined;
      renderDisplay();
    }, CONFIRM_MS);
  }

  function fail(text: string) {
    endConfirmation();
    display.dataset.state = 'error';
    displayText.className = 'display__text';
    displayText.textContent = 'Couldn’t copy';
    hideTag();
    announce('Couldn’t copy');
    manualText.value = text;
    manual.hidden = false;
    manualText.focus();
    manualText.select();
  }

  // The manual-copy box closes when the user moves on.
  const closeManual = () => {
    manual.hidden = true;
  };
  manualText.addEventListener('blur', closeManual);
  manualText.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    closeManual();
    (optionFor(state.selection ?? entry(state, last)) ?? options[0])?.focus();
  });

  /* ── Pointer (mouse and pen; touch is M4) ──────────────────────────── */

  const isTouch = (e: PointerEvent | MouseEvent) =>
    'pointerType' in e && (e as PointerEvent).pointerType === 'touch';

  keys.addEventListener('pointerover', (e) => {
    if (isTouch(e)) return;
    const sel = selectionOf(e.target as Element);
    if (sel) setSelection(sel, 'pointer'); // gaps between keys keep the current selection
  });

  keys.addEventListener('pointerleave', (e) => {
    if (isTouch(e)) return;
    pressUp();
    // Keyboard focus in the grid keeps its selection; otherwise clear.
    setSelection(focusedSelection(), 'keyboard');
  });

  keys.addEventListener('pointerdown', (e) => {
    if (isTouch(e) || e.button !== 0) return;
    const sel = selectionOf(e.target as Element);
    if (!sel) return;
    setSelection(sel, 'pointer');
    pressDown();
  });

  for (const type of ['pointerup', 'pointercancel'] as const) {
    window.addEventListener(type, pressUp);
  }

  // A mouse press shouldn't move focus (so leaving the grid still clears).
  keys.addEventListener('mousedown', (e) => {
    if (selectionOf(e.target as Element)) e.preventDefault();
  });

  keys.addEventListener('click', (e) => {
    const sel = selectionOf(e.target as Element);
    if (!sel) return;
    setSelection(sel, 'pointer');
    if (isTouch(e)) return; // M4: a tap selects, the copy key copies
    copy(sel);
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

  /* ── Fit the device to the viewport (the page never scrolls) ──────── */

  const PAD = 16;
  function fitToViewport() {
    device.style.zoom = '1';
    const { width, height } = device.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const scale = Math.min(1, (vw - 2 * PAD) / width, (vh - 2 * PAD) / height);
    device.style.zoom = String(Math.max(0.1, scale));
  }
  window.addEventListener('resize', fitToViewport);
  fitToViewport();

  renderKeys();
  renderDisplay();
  return { fitToViewport };
}
