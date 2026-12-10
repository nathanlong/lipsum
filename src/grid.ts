/**
 * The Text tab device: display + key grid, wired for mouse, keyboard and
 * touch (spec/behavior.md). Mouse hover selects and click copies; a tap only
 * selects, and the round copy key copies.
 *
 * Semantics: the grid is a listbox of three groups of options. One tab stop
 * with a roving tabindex; DOM focus moves to the options and selection
 * follows focus. Only copy results are announced, through a status region.
 */
import { copyText } from './clipboard.ts';
import { checkIcon, settingsIcon } from './icons.ts';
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
  /** Keys went down or came back up (for key-click sounds). */
  onPress?: (phase: 'down' | 'up') => void;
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
      <div class="device__footer" data-footer>
        <div class="tray tray--single prefs-key">
          <button type="button" class="key key--icon" aria-label="Preferences" aria-haspopup="dialog" data-prefs-open><span class="key__cap">${settingsIcon()}</span></button>
        </div>
        <div class="copy-key" data-copy-wrap inert>
          <div class="tray tray--single">
            <button type="button" class="key key--copy" aria-label="Copy" data-copy><span class="key__cap"></span></button>
          </div>
          <span class="silk" aria-hidden="true">copy</span>
        </div>
      </div>
      <div class="manual-copy" data-manual hidden>
        <label class="silk" for="manual-copy-text">couldn’t copy: select and copy this text</label>
        <textarea id="manual-copy-text" class="manual-copy__text" readonly rows="4"></textarea>
      </div>
    </div>
    <div role="status" class="visually-hidden" data-status></div>`;
}

export function mountDevice(root: HTMLElement, { generateText, onPress }: DeviceOptions) {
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
  const copyWrap = q('[data-copy-wrap]');
  const copyButton = q<HTMLButtonElement>('[data-copy]');
  const prefsButton = q<HTMLButtonElement>('[data-prefs-open]');
  const options = [...keys.querySelectorAll<HTMLElement>('[role="option"]')];

  let state: NavState = initialState();
  /** Last non-null selection: where the tab stop and focus entry go. */
  let last: Selection | null = null;
  let confirmTimer: number | undefined;
  /** What made the selection (mouse hover, touch or keyboard). */
  let source: 'pointer' | 'touch' | 'keyboard' = 'keyboard';
  /** Touch-like pointer currently dragging across the keys. */
  let dragId: number | null = null;
  /** A pen that hovers acts like a mouse; one that only touches down, like a finger. */
  let penHovering = false;
  /** Whether the last press was touch-like (a click comes after pen-up resets the pen state). */
  let lastPressTouch = false;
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

  /* The touch copy key rises when there's a selection, and is otherwise
     lowered and out of the accessibility tree and tab order. */
  function renderCopyKey() {
    const sel = state.selection;
    copyWrap.classList.toggle('is-raised', sel !== null);
    copyWrap.inert = sel === null;
    copyButton.setAttribute('aria-label', sel ? `Copy ${amountLabel(sel)}` : 'Copy');
  }

  function hideTag() {
    displayTag.hidden = true;
    displayTag.textContent = '';
  }

  function setSelection(next: Selection | null, from: typeof source = source) {
    const changed = !sameSelection(next, state.selection);
    if (!changed && from === source) return;
    source = from;
    state = select(state, next);
    if (next) last = next;
    // A new selection replaces the confirmation immediately; clearing doesn't.
    if (next && changed) endConfirmation();
    renderKeys();
    renderDisplay();
    renderCopyKey();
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
    if (!pressing) onPress?.('down');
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
        onPress?.('up');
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

  /* ── Pointer ───────────────────────────────────────────────────────── */

  /** Touch, or a pen that touched down without hovering first. */
  const touchLike = (e: Event) => {
    const type = (e as PointerEvent).pointerType;
    return type === 'touch' || (type === 'pen' && !penHovering);
  };

  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'pen' && e.buttons === 0) penHovering = true;
    },
    { capture: true },
  );

  // Any touch shows the copy key (hybrid devices switch on first touch).
  document.addEventListener(
    'pointerdown',
    (e) => {
      lastPressTouch = touchLike(e);
      if (!lastPressTouch) return;
      setInput('touch');
      // A tap outside the grid and the copy key clears the selection.
      const target = e.target as Node;
      if (!keys.contains(target) && !copyWrap.contains(target) && !manual.contains(target)) {
        setSelection(null, 'touch');
      }
    },
    { capture: true },
  );

  for (const type of ['pointerup', 'pointercancel'] as const) {
    window.addEventListener(type, (e) => {
      if (e.pointerType === 'pen') penHovering = false;
      if (e.pointerId === dragId) dragId = null;
      pressUp();
    });
  }

  keys.addEventListener('pointerover', (e) => {
    if (touchLike(e)) return;
    const sel = selectionOf(e.target as Element);
    if (sel) setSelection(sel, 'pointer'); // gaps between keys keep the current selection
  });

  keys.addEventListener('pointerleave', (e) => {
    if (touchLike(e)) return;
    pressUp();
    // Keyboard focus in the grid keeps its selection; otherwise clear.
    setSelection(focusedSelection(), 'keyboard');
  });

  keys.addEventListener('pointerdown', (e) => {
    const sel = selectionOf(e.target as Element);
    if (touchLike(e)) {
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
    if (lastPressTouch) {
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

  function setInput(input: 'touch' | 'mouse') {
    if (device.dataset.input === input) return;
    device.dataset.input = input;
    fitToViewport();
  }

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

  function fitToViewport() {
    // Read the layout viewport first: measuring at zoom 1 can overflow it,
    // and on mobile that changes the visual viewport (innerHeight).
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    // Small screens can't spare a wide margin: every pixel goes to the keys.
    const PAD = Math.min(vw, vh) < 600 ? 8 : 16;
    device.style.zoom = '1';
    const { width, height } = device.getBoundingClientRect();
    const scale = Math.min(1, (vw - 2 * PAD) / width, (vh - 2 * PAD) / height);
    device.style.zoom = String(Math.max(0.1, scale));
  }
  window.addEventListener('resize', fitToViewport);
  setInput(matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse');
  fitToViewport();
  // Web fonts change the device's height; refit once they've loaded.
  document.fonts?.ready.then(fitToViewport);
  // So does the display wrapping to two lines (user text spacing, text-only zoom).
  let displayHeight = display.offsetHeight;
  new ResizeObserver(() => {
    if (display.offsetHeight === displayHeight) return; // zoom changes alone don't count
    displayHeight = display.offsetHeight;
    fitToViewport();
  }).observe(display);

  renderKeys();
  renderDisplay();
  renderCopyKey();
  return { fitToViewport, prefsButton };
}
