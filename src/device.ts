/**
 * The device: chassis, display, Text | Data panels and footer, plus what the
 * panels share (spec/behavior.md, spec/data.md):
 *
 * - one display, written through `DisplayController` (each panel describes
 *   what it would show; the one used most recently wins);
 * - copying, with the "Copied …" confirmation, announcements and the
 *   manual-copy fallback;
 * - layout: both panels side by side when they fit (WIDE_QUERY), otherwise
 *   one at a time behind an ARIA tab switch, mirrored in the URL hash;
 * - fitting to the viewport, input detection, the idle ticker and the screws.
 *
 * The Data panel is a separate chunk, loaded the first time it's shown.
 */
import { copyText } from './clipboard.ts';
import { CANONICAL_SENTENCE } from './corpus.ts';
import type { DataPanel } from './data/panel.ts';
import { checkIcon, settingsIcon } from './icons.ts';
import type { Selection } from './selection.ts';
import {
  initialTab,
  loadTab,
  nextTab,
  saveTab,
  TABS,
  type Tab,
  tabFromHash,
  WIDE_QUERY,
} from './tabs.ts';
import { mountTextPanel, textPanelMarkup } from './text-panel.ts';

/** How long the "Copied" confirmation stays on the display. */
export const CONFIRM_MS = 1500;
/** No input for this long and the display scrolls its idle ticker. */
export const IDLE_MS = 30_000;
/** Each click on a screw turns it this far counter-clockwise (a range). */
export const SCREW_TURN = { min: 45, max: 75 } as const;
/** A screw falls out on one of these clicks (chosen per screw). */
export const SCREW_CLICKS = [5, 6] as const;
/** How long a falling screw takes to leave the panel. */
export const SCREW_FALL_MS = 650;

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface DisplayContent {
  text: string;
  /** The small inverted tag on the right (`S 03`, `R new`). */
  tag?: string;
  /** Dim gray, for hints and states rather than an action. */
  dim?: boolean;
}

export interface DisplayController {
  /** A panel is being used: it takes the display, ending any confirmation. */
  claim(panel: Tab): void;
  /** Something a panel describes changed. */
  render(): void;
  confirm(label: string): void;
}

/** What a panel gets from the device. */
export interface PanelContext {
  display: DisplayController;
  /** Start the clipboard write now (inside the event); confirms or falls back. */
  copy(text: string, label: string, returnFocus: () => void): Promise<boolean>;
  onPress?: (phase: 'down' | 'up') => void;
  /** Touch, or a pen that touched down without hovering first. */
  touchLike(e: Event): boolean;
  /** Whether the last press (pointerdown) was touch-like. */
  lastPressTouch(): boolean;
  /** Whether the panel is on screen (both are, in the wide layout). */
  isShown(panel: Tab): boolean;
  fit(): void;
}

export interface DeviceOptions {
  /** Must be synchronous: it runs inside the click/keypress (see clipboard.ts). */
  generateText: (selection: Selection) => string;
  /** Keys went down or came back up (for key-click sounds). */
  onPress?: (phase: 'down' | 'up') => void;
  /** A screw turned one click, or fell out (for sounds). */
  onScrew?: (event: 'turn' | 'drop') => void;
  /** Loads the Data panel chunk (injectable for tests). */
  loadData?: () => Promise<typeof import('./data/panel.ts')>;
  /** Show this tab instead of the hash / stored one (icon renders). */
  tab?: Tab;
}

const screws = () =>
  ['tl', 'tr', 'bl', 'br']
    .map(
      (c) =>
        `<span class="screw screw--${c}" aria-hidden="true"><span class="screw__head"><span class="screw__slot"></span></span></span>`,
    )
    .join('');

const tabButton = (tab: Tab) => {
  const led = '<span class="led" aria-hidden="true"></span>';
  return `<button type="button" role="tab" class="switch__option" id="tab-${tab}" aria-controls="panel-${tab}"
    aria-selected="false" tabindex="-1" data-tab="${tab}">${tab === 'text' ? led + tab : tab + led}</button>`;
};

export function deviceMarkup(): string {
  return `
    <div class="chassis device" data-device>
      ${screws()}
      <header class="device__header">
        <h1 class="wordmark">lipsum</h1>
        <div class="switch silk" role="tablist" aria-label="Mode" data-tablist>
          ${tabButton('text')}
          <span class="switch__track" aria-hidden="true" data-track><span class="switch__thumb"></span></span>
          ${tabButton('data')}
        </div>
      </header>
      <div class="display" data-display>
        <span class="display__text" data-display-text></span>
        <span class="display__tag" aria-hidden="true" data-display-tag></span>
      </div>
      <section class="panel panel--text" id="panel-text" data-panel="text">
        <h2 class="silk panel__title" id="title-text">text</h2>
        ${textPanelMarkup()}
      </section>
      <section class="panel panel--data" id="panel-data" data-panel="data">
        <h2 class="silk panel__title" id="title-data">data</h2>
        <div class="data" data-data-root></div>
      </section>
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
        <div class="knob-wrap" data-knob-wrap inert>
          <button type="button" class="knob" aria-label="Shuffle all values" data-knob><span class="knob__ridges"></span><span class="knob__cap"><span class="knob__mark"></span></span></button>
          <span class="silk" aria-hidden="true">shuffle</span>
        </div>
      </div>
      <div class="manual-copy" data-manual hidden>
        <label class="silk" for="manual-copy-text">couldn’t copy: select and copy this text</label>
        <textarea id="manual-copy-text" class="manual-copy__text" readonly rows="4"></textarea>
      </div>
    </div>
    <div role="status" class="visually-hidden" data-status></div>`;
}

export function mountDevice(root: HTMLElement, options: DeviceOptions) {
  const { onPress, onScrew } = options;
  const loadData = options.loadData ?? (() => import('./data/panel.ts'));
  root.innerHTML = deviceMarkup();
  const q = <T extends HTMLElement>(sel: string) => {
    const el = root.querySelector<T>(sel);
    if (!el) throw new Error(`missing ${sel}`);
    return el;
  };
  const device = q('[data-device]');
  const display = q('[data-display]');
  const displayText = q('[data-display-text]');
  const displayTag = q('[data-display-tag]');
  const status = q('[data-status]');
  const manual = q('[data-manual]');
  const manualText = q<HTMLTextAreaElement>('#manual-copy-text');
  const prefsButton = q<HTMLButtonElement>('[data-prefs-open]');
  const tablist = q('[data-tablist]');
  const knob = q<HTMLButtonElement>('[data-knob]');
  const knobWrap = q('[data-knob-wrap]');
  const dataRoot = q('[data-data-root]');
  const panels = { text: q('#panel-text'), data: q('#panel-data') };
  const tabs = { text: q<HTMLButtonElement>('#tab-text'), data: q<HTMLButtonElement>('#tab-data') };

  let wide = false;
  let tab: Tab = options.tab ?? initialTab(location.hash, loadTab());
  const isShown = (panel: Tab) => wide || panel === tab;

  /* ── Display ───────────────────────────────────────────────────────── */

  const describers: Partial<Record<Tab, () => DisplayContent | null>> = {};
  /** The panel used most recently: its description wins. */
  let active: Tab = tab;
  let confirmTimer: number | undefined;
  let idle = false;

  const describe = (panel: Tab) => (isShown(panel) ? (describers[panel]?.() ?? null) : null);
  const current = () => describe(active) ?? describe(active === 'text' ? 'data' : 'text');

  function hint(): string {
    if (wide) return 'Choose an amount or a value';
    return tab === 'text' ? 'Choose an amount' : 'Choose a value';
  }

  function showTag(tag: string | undefined) {
    displayTag.hidden = !tag;
    displayTag.textContent = tag ?? '';
  }

  function render() {
    if (confirmTimer !== undefined) return; // the confirmation is showing
    display.removeAttribute('data-state');
    display.querySelector('.display__ticker')?.remove();
    const content = current();
    if (content) {
      displayText.className = content.dim ? 'display__text display__dim' : 'display__text';
      displayText.textContent = content.text;
      showTag(content.tag);
      return;
    }
    displayText.className = 'display__text display__dim';
    displayText.textContent = hint();
    showTag(undefined);
    if (idle) {
      // Screensaver: the readable text stays (visually hidden) for screen
      // readers; the ticker is decoration only.
      display.dataset.state = 'idle';
      const ticker = document.createElement('span');
      ticker.className = 'display__ticker';
      ticker.setAttribute('aria-hidden', 'true');
      ticker.textContent = `${CANONICAL_SENTENCE} ${CANONICAL_SENTENCE}`;
      display.append(ticker);
    }
  }

  function endConfirmation() {
    if (confirmTimer === undefined) return;
    clearTimeout(confirmTimer);
    confirmTimer = undefined;
  }

  function announce(message: string) {
    // Clear first so repeating the same message is announced again.
    status.textContent = '';
    setTimeout(() => {
      status.textContent = message;
    }, 50);
  }

  function confirm(label: string) {
    // A tiny tick on phones that support it (Android); elsewhere a no-op.
    if ('vibrate' in navigator) navigator.vibrate(8);
    manual.hidden = true;
    endConfirmation();
    display.querySelector('.display__ticker')?.remove();
    display.dataset.state = 'copied';
    displayText.className = 'display__text';
    displayText.innerHTML = `Copied ${label}${checkIcon()}`;
    showTag(undefined);
    announce(`Copied ${label}`);
    confirmTimer = window.setTimeout(() => {
      confirmTimer = undefined;
      render();
    }, CONFIRM_MS);
  }

  const displayController: DisplayController = {
    claim(panel) {
      active = panel;
      if (describe(panel)) endConfirmation();
      render();
    },
    render,
    confirm,
  };

  /* ── Copy ──────────────────────────────────────────────────────────── */

  let returnFocus: () => void = () => {};

  function copy(text: string, label: string, focusBack: () => void) {
    // Start the clipboard write synchronously, inside the event.
    const result = copyText(text);
    result.then((ok) => (ok ? confirm(label) : fail(text, focusBack)));
    return result;
  }

  function fail(text: string, focusBack: () => void) {
    endConfirmation();
    display.dataset.state = 'error';
    displayText.className = 'display__text';
    displayText.textContent = 'Couldn’t copy';
    showTag(undefined);
    announce('Couldn’t copy');
    returnFocus = focusBack;
    manualText.value = text;
    manual.hidden = false;
    manualText.focus();
    manualText.select();
  }

  // The manual-copy box closes when the user moves on.
  manualText.addEventListener('blur', () => {
    manual.hidden = true;
  });
  manualText.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    manual.hidden = true;
    returnFocus();
  });

  /* ── Input: mouse, touch, pen ──────────────────────────────────────── */

  /** A pen that hovers acts like a mouse; one that only touches down, like a finger. */
  let penHovering = false;
  let lastPressTouch = false;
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
  // Any touch shows the touch layout (hybrid devices switch on first touch).
  document.addEventListener(
    'pointerdown',
    (e) => {
      lastPressTouch = touchLike(e);
      if (lastPressTouch) setInput('touch');
    },
    { capture: true },
  );
  for (const type of ['pointerup', 'pointercancel'] as const) {
    window.addEventListener(type, (e) => {
      if (e.pointerType === 'pen') penHovering = false;
    });
  }

  function setInput(input: 'touch' | 'mouse') {
    if (device.dataset.input === input) return;
    device.dataset.input = input;
    fitToViewport();
  }

  /* ── Panels ────────────────────────────────────────────────────────── */

  const context: PanelContext = {
    display: displayController,
    copy,
    onPress,
    touchLike,
    lastPressTouch: () => lastPressTouch,
    isShown,
    fit: () => fitToViewport(),
  };

  const text = mountTextPanel(panels.text, context, {
    generateText: options.generateText,
    copyWrap: q('[data-copy-wrap]'),
    copyButton: q<HTMLButtonElement>('[data-copy]'),
  });
  describers.text = text.describe;

  // Data: loaded on first show. While loading (or if loading failed) the
  // panel shows a placeholder, and in the tab layout the display says so.
  let data: DataPanel | null = null;
  let dataState: 'unloaded' | 'loading' | 'error' | 'ready' = 'unloaded';
  describers.data = () => {
    if (data) return data.describe();
    if (wide) return null;
    if (dataState === 'loading') return { text: 'Loading…', dim: true };
    if (dataState === 'error') return { text: 'Couldn’t load' };
    return null;
  };

  function ensureData() {
    if (dataState === 'loading' || dataState === 'ready') return;
    dataState = 'loading';
    dataRoot.innerHTML = '<p class="silk data__note" tabindex="-1">loading…</p>';
    render();
    loadData().then(
      (module) => {
        dataState = 'ready';
        data = module.mountDataPanel(dataRoot, context);
        knobWrap.inert = false;
        render();
        fitToViewport();
      },
      () => {
        dataState = 'error';
        dataRoot.innerHTML = `<div class="data__note">
          <p class="silk">couldn’t load the data</p>
          <div class="tray tray--single"><button type="button" class="key key--text" data-retry>retry</button></div></div>`;
        dataRoot.querySelector('[data-retry]')?.addEventListener('click', () => {
          ensureData();
          panels.data.querySelector<HTMLElement>('.data__note')?.focus();
        });
        render();
      },
    );
  }

  knob.addEventListener('click', () => {
    if (!data) return;
    const turn = (Number(knob.dataset.turn) || 0) + 90;
    knob.dataset.turn = String(turn);
    knob.style.setProperty('--turn', `${turn}deg`);
    data.shuffle();
  });

  /* ── Layout and tabs ───────────────────────────────────────────────── */

  const wideQuery = matchMedia(WIDE_QUERY);

  function applyLayout() {
    wide = wideQuery.matches;
    device.dataset.layout = wide ? 'wide' : 'tabs';
    device.dataset.tab = tab;
    tablist.hidden = wide;
    tablist.dataset.value = tab === 'text' ? '1' : '2';
    for (const t of TABS) {
      const panel = panels[t];
      const selected = t === tab;
      tabs[t].setAttribute('aria-selected', String(selected));
      tabs[t].tabIndex = selected ? 0 : -1;
      if (wide) {
        // Side by side: two labelled regions, no tabs.
        panel.removeAttribute('role');
        panel.setAttribute('aria-labelledby', `title-${t}`);
        panel.hidden = false;
      } else {
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', `tab-${t}`);
        panel.hidden = !selected;
      }
    }
    if (isShown('data')) ensureData();
    // Focus can't stay in a panel that was just hidden.
    if (!wide && panels[tab === 'text' ? 'data' : 'text'].contains(document.activeElement)) {
      tabs[tab].focus();
    }
    if (!isShown(active)) active = tab;
    render();
    fitToViewport();
  }

  function setTab(next: Tab, { fromUser = false } = {}) {
    if (next !== tab) {
      tab = next;
      active = next;
      applyLayout();
    }
    if (fromUser) {
      saveTab(tab);
      // Replace, so flipping tabs doesn't fill the back history.
      history.replaceState(null, '', `#${tab}`);
    }
  }

  for (const t of TABS) {
    tabs[t].addEventListener('click', () => setTab(t, { fromUser: true }));
  }
  // The track itself flips the switch too (mouse and touch).
  q('[data-track]').addEventListener('click', () =>
    setTab(tab === 'text' ? 'data' : 'text', { fromUser: true }),
  );
  tablist.addEventListener('keydown', (e) => {
    const next = nextTab(tab, e.key);
    if (!next) return;
    e.preventDefault();
    setTab(next, { fromUser: true }); // automatic activation
    tabs[next].focus();
  });
  window.addEventListener('hashchange', () => {
    const fromHash = tabFromHash(location.hash);
    if (fromHash) setTab(fromHash);
  });
  wideQuery.addEventListener('change', applyLayout);

  /* ── Whimsy: idle ticker, loose screws ─────────────────────────────── */

  // After 30 s with no input and nothing described, the display scrolls a
  // slow lorem ipsum ticker. Any input wakes it (WCAG 2.2.2). Never under
  // reduced motion, during a confirmation, or with the preferences open.
  let idleTimer: number | undefined;
  function scheduleIdle() {
    clearTimeout(idleTimer);
    idleTimer = window.setTimeout(goIdle, IDLE_MS);
  }
  function goIdle() {
    const busy =
      current() !== null ||
      confirmTimer !== undefined ||
      !manual.hidden ||
      document.querySelector('dialog[open]') !== null;
    if (busy || reducedMotion()) return scheduleIdle();
    idle = true;
    render();
  }
  function wake() {
    if (idle) {
      idle = false;
      render();
    }
    scheduleIdle();
  }
  for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'focusin']) {
    document.addEventListener(type, wake, { capture: true, passive: true });
  }
  scheduleIdle();

  // Click a screw and it turns counter-clockwise, backing out a little each
  // time; on its 5th or 6th click it pops out and falls off the panel, leaving
  // an empty hole. Decoration only: mouse and touch, never a tab stop.
  for (const screw of device.querySelectorAll<HTMLElement>('.screw')) {
    const head = screw.querySelector<HTMLElement>('.screw__head');
    if (!head) continue;
    const needed = SCREW_CLICKS[Math.floor(Math.random() * SCREW_CLICKS.length)] ?? 5;
    let clicks = 0;
    let turn = 0;
    screw.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || screw.dataset.out !== undefined) return;
      e.preventDefault(); // no focus change, no text selection
      clicks++;
      turn -= SCREW_TURN.min + Math.random() * (SCREW_TURN.max - SCREW_TURN.min);
      screw.dataset.turn = turn.toFixed(1);
      head.style.setProperty('--turn', `${turn.toFixed(1)}deg`);
      head.style.setProperty('--out', String(clicks / needed));
      if (clicks < needed) {
        onScrew?.('turn');
        return;
      }
      screw.dataset.out = '';
      onScrew?.('drop');
      dropScrew(screw, head);
    });
  }
  function dropScrew(screw: HTMLElement, head: HTMLElement) {
    const gone = () => {
      head.hidden = true;
    };
    if (reducedMotion()) {
      head.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150 }).finished.then(gone, gone);
      return;
    }
    // Pops toward you, then drops with gravity past the panel's edge. The
    // head moves (its light and shadow stay put); the slot tumbles.
    const drift =
      (screw.className.includes('--tl') || screw.className.includes('--bl') ? -1 : 1) * 14;
    const spin = -200 - Math.random() * 160;
    const timing = { duration: SCREW_FALL_MS, fill: 'forwards' } as const;
    head
      .querySelector('.screw__slot')
      ?.animate(
        [
          { transform: 'rotate(0deg)', easing: 'ease-out' },
          { transform: 'rotate(-40deg)', offset: 0.18, easing: 'cubic-bezier(0.5, 0, 1, 1)' },
          { transform: `rotate(${spin}deg)` },
        ],
        timing,
      );
    head
      .animate(
        [
          { transform: 'scale(1.15)', opacity: 1, easing: 'ease-out' },
          {
            transform: `translate(${drift * 0.2}px, -6px) scale(1.35)`,
            opacity: 1,
            offset: 0.18,
            easing: 'cubic-bezier(0.5, 0, 1, 1)',
          },
          { transform: `translate(${drift}px, 140px) scale(1.25)`, opacity: 0 },
        ],
        timing,
      )
      .finished.then(gone, gone);
  }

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
  applyLayout();
  // Web fonts change the device's height; refit once they've loaded.
  document.fonts?.ready.then(fitToViewport);
  // So does content wrapping (user text spacing, text-only zoom, a long data
  // value). Zoom changes alone don't change offsetHeight, so they don't count.
  const heights = new Map<Element, number>();
  const resized = new ResizeObserver((entries) => {
    let changed = false;
    for (const { target } of entries) {
      const h = (target as HTMLElement).offsetHeight;
      if (heights.get(target) !== h) changed = heights.has(target) || changed;
      heights.set(target, h);
    }
    if (changed) fitToViewport();
  });
  for (const el of [display, panels.text, panels.data]) resized.observe(el);

  return { fitToViewport, prefsButton, knob, selectText: text.select };
}
