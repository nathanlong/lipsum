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
 * - fitting to the viewport, input detection, the idle ticker and the screws;
 * - the case (spec/extras.md): a back shell under the front plate. When the
 *   screws are out (or from the keyboard-only "open the case" key) the plate
 *   slides away and shows the internals.
 *
 * The Data panel and the case's internals are separate chunks, loaded the
 * first time they're needed.
 */

import type { CaseApi } from './case/index.ts';
import { copyText } from './clipboard.ts';
import { CANONICAL_SENTENCE } from './corpus.ts';
import type { DataVoice } from './data/generators.ts';
import type { DataPanel } from './data/panel.ts';
import { GLYPHS } from './data/scramble.ts';
import { checkIcon, settingsIcon } from './icons.ts';
import type { FirmwarePref } from './prefs.ts';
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
/** The keyboard key turns out the remaining screws this far apart. */
export const SCREW_STAGGER_MS = 120;
/** How long the boot message names a saved secret firmware. */
export const BOOT_MS = 2500;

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
  /** The active firmware's data voice; undefined for lorem (or while it loads). */
  dataVoice(): DataVoice | undefined;
}

/** The secret firmwares, as the case and display see them (main.ts owns prefs and the chunk). */
export interface CaseFirmware {
  /** Start loading the firmware chunk (once); resolves whether it loaded. */
  load(): Promise<boolean>;
  ready(): boolean;
  /** lorem while locked. */
  current(): FirmwarePref;
  /** SW1: the next firmware, saved. The first press also unlocks. */
  step(): { firmware: FirmwarePref; firstUnlock: boolean };
}

/** "quest" → "Quest firmware". */
export const firmwareName = (firmware: FirmwarePref) =>
  `${firmware.charAt(0).toUpperCase()}${firmware.slice(1)} firmware`;

export interface DeviceOptions {
  /**
   * Must be synchronous: it runs inside the click/keypress (see clipboard.ts).
   * Null while the active firmware's chunk is still loading: nothing is copied.
   */
  generateText: (selection: Selection) => string | null;
  /** Keys went down or came back up (for key-click sounds). */
  onPress?: (phase: 'down' | 'up') => void;
  /** A screw turned one click, or fell out (for sounds). */
  onScrew?: (event: 'turn' | 'drop') => void;
  /** Loads the Data panel chunk (injectable for tests). */
  loadData?: () => Promise<typeof import('./data/panel.ts')>;
  /** Show this tab instead of the hash / stored one (icon renders). */
  tab?: Tab;
  /** The case's own sounds (the unlatch thunk, the closing clack). */
  onCase?: (event: 'unlatch' | 'close') => void;
  /** The secret firmwares. Without them the case can't open (icon renders). */
  firmware?: CaseFirmware;
  /** The active firmware's Data voice (undefined: plain US data). */
  dataVoice?: () => DataVoice | undefined;
  /** Shown on load for BOOT_MS when a saved secret firmware is active. */
  bootMessage?: string;
  /** The idle ticker's text: the active firmware's. */
  tickerText?: () => string | undefined;
  /** Loads the case chunk (injectable for tests). */
  loadCase?: () => Promise<typeof import('./case/index.ts')>;
}

/**
 * Scramble an element's text into `target`, like the data tapes redraw
 * (src/data/scramble.ts). Instant under reduced motion.
 */
export function scrambleInto(el: HTMLElement, target: string, duration = 360) {
  stopScramble(el);
  if (reducedMotion()) {
    el.textContent = target;
    return;
  }
  const start = performance.now();
  const frame = () => {
    const settled = Math.floor(((performance.now() - start) / duration) * target.length);
    let out = '';
    for (let i = 0; i < target.length; i++) {
      const ch = target[i] as string;
      out +=
        i < settled || ch === ' ' ? ch : (GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? ch);
    }
    el.textContent = out;
    if (settled >= target.length) stopScramble(el);
  };
  el.dataset.scrambleTimer = String(window.setInterval(frame, 45));
  frame();
}

/** Stop a scramble in progress (before writing the element's text directly). */
export function stopScramble(el: HTMLElement) {
  const timer = Number(el.dataset.scrambleTimer);
  if (timer) clearInterval(timer);
  delete el.dataset.scrambleTimer;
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
    <div class="case" data-device>
    <div class="shell" data-shell inert><div class="shell__floor"></div></div>
    <div class="chassis device" data-front>
      <span class="chassis__lift" aria-hidden="true"></span>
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
      <button type="button" class="case-key silk" data-case-key>open the case<span aria-hidden="true"> ↵</span></button>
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
  /** The case: the element that's zoomed to fit, holding the shell and the front plate. */
  const device = q('[data-device]');
  const front = q('[data-front]');
  const shell = q('[data-shell]');
  const caseKey = q<HTMLButtonElement>('[data-case-key]');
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
  /** The boot message is showing (spec/extras.md → Boot message). */
  let booting = options.bootMessage !== undefined;
  /** The active secret firmware's chunk: loading keeps the Text keys from copying. */
  let firmwareStatus: 'ready' | 'loading' | 'error' = 'ready';
  let caseOpen = false;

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
    stopScramble(displayText);
    display.removeAttribute('data-state');
    display.querySelector('.display__ticker')?.remove();
    if (booting && options.bootMessage) {
      displayText.className = 'display__text';
      displayText.textContent = options.bootMessage;
      showTag(undefined);
      return;
    }
    if (firmwareStatus === 'loading') {
      displayText.className = 'display__text display__dim';
      displayText.textContent = 'Loading…';
      showTag(undefined);
      return;
    }
    const content = current();
    if (content) {
      displayText.className = content.dim ? 'display__text display__dim' : 'display__text';
      displayText.textContent = content.text;
      showTag(content.tag);
      return;
    }
    displayText.className = 'display__text display__dim';
    displayText.textContent = firmwareStatus === 'error' ? 'Couldn’t load firmware' : hint();
    showTag(undefined);
    if (idle) {
      // Screensaver: the readable text stays (visually hidden) for screen
      // readers; the ticker is decoration only.
      display.dataset.state = 'idle';
      const ticker = document.createElement('span');
      ticker.className = 'display__ticker';
      ticker.setAttribute('aria-hidden', 'true');
      ticker.textContent = options.tickerText?.() ?? `${CANONICAL_SENTENCE} ${CANONICAL_SENTENCE}`;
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
    stopScramble(displayText);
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
    dataVoice: () => options.dataVoice?.(),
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
      caseOpen ||
      booting ||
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

  // Boot message: names a saved secret firmware for BOOT_MS, then scrambles to
  // the resting prompt. Only deliberate input skips it; a stray mouse movement
  // shouldn't hide it before anyone reads it.
  function endBoot() {
    if (!booting) return;
    booting = false;
    clearTimeout(bootTimer);
    for (const type of BOOT_SKIP) document.removeEventListener(type, endBoot, true);
    render();
    if (confirmTimer === undefined && !idle)
      scrambleInto(displayText, displayText.textContent ?? '');
  }
  const BOOT_SKIP = ['pointerdown', 'keydown', 'touchstart'] as const;
  const bootTimer = booting ? window.setTimeout(endBoot, BOOT_MS) : undefined;
  if (booting) {
    for (const type of BOOT_SKIP) document.addEventListener(type, endBoot, true);
  }

  // Click a screw and it turns counter-clockwise, backing out a little each
  // time; on its 5th or 6th click it pops out and falls off the panel, leaving
  // an empty hole. With all four out the case opens; closing it puts them back.
  // Mouse and touch only, never a tab stop (the keyboard has its own key).
  const allScrews = [...front.querySelectorAll<HTMLElement>('.screw')];
  /** Each screw's progress: reset when the case closes and they go back in. */
  const screwState = new Map<HTMLElement, { needed: number; clicks: number; turn: number }>();
  const freshScrew = () => ({
    needed: SCREW_CLICKS[Math.floor(Math.random() * SCREW_CLICKS.length)] ?? 5,
    clicks: 0,
    turn: 0,
  });
  for (const screw of allScrews) {
    const head = screw.querySelector<HTMLElement>('.screw__head');
    if (!head) continue;
    screwState.set(screw, freshScrew());
    screw.addEventListener('pointerdown', (e) => {
      const state = screwState.get(screw);
      if (e.button !== 0 || !state || screw.dataset.out !== undefined) return;
      e.preventDefault(); // no focus change, no text selection
      prepareCase(); // load the internals and firmwares while the screws come out
      state.clicks++;
      state.turn -= SCREW_TURN.min + Math.random() * (SCREW_TURN.max - SCREW_TURN.min);
      screw.dataset.turn = state.turn.toFixed(1);
      head.style.setProperty('--turn', `${state.turn.toFixed(1)}deg`);
      head.style.setProperty('--out', String(state.clicks / state.needed));
      if (state.clicks < state.needed) {
        onScrew?.('turn');
        return;
      }
      removeScrew(screw);
    });
  }

  /** All four back in, done up: the plate is going back on. */
  function replaceScrews() {
    for (const screw of allScrews) {
      const head = screw.querySelector<HTMLElement>('.screw__head');
      if (!head) continue;
      for (const a of head.getAnimations({ subtree: true })) a.cancel();
      head.hidden = false;
      head.style.removeProperty('--turn');
      head.style.removeProperty('--out');
      delete screw.dataset.out;
      delete screw.dataset.turn;
      screwState.set(screw, freshScrew());
    }
  }

  /** Out it comes: the drop sound and tumble. The case opens once all four are out. */
  function removeScrew(screw: HTMLElement) {
    const head = screw.querySelector<HTMLElement>('.screw__head');
    if (!head || screw.dataset.out !== undefined) return;
    screw.dataset.out = '';
    onScrew?.('drop');
    dropScrew(screw, head);
    if (allScrews.every((s) => s.dataset.out !== undefined)) {
      window.setTimeout(() => void openCase(), reducedMotion() ? 150 : SCREW_FALL_MS);
    }
  }

  /* ── The case (spec/extras.md) ─────────────────────────────────────── */

  const loadCase = options.loadCase ?? (() => import('./case/index.ts'));
  let caseApi: CaseApi | null = null;
  let casePromise: Promise<CaseApi | null> | null = null;

  /** Start loading the case and the firmwares (once). Null if the case can't load. */
  function prepareCase(): Promise<CaseApi | null> {
    const firmware = options.firmware;
    if (!firmware) return Promise.resolve(null);
    void firmware.load();
    casePromise ??= loadCase().then(
      (module) => {
        caseApi = module.mountCase({
          device,
          front,
          shell,
          firmware,
          zoom: () => Number(device.style.zoom) || 1,
          announce,
          sound: (event) => options.onCase?.(event),
          beforeClose: replaceScrews,
          onOpenChange(open) {
            caseOpen = open;
            if (open) {
              manual.hidden = true;
              endConfirmation();
              booting = false;
              idle = false;
              render();
            } else {
              scheduleIdle();
            }
          },
          focusAfterClose() {
            const panel = wide ? panels.text : panels[tab];
            const stop = panel.querySelector<HTMLElement>('[tabindex="0"]');
            (stop ?? (wide ? null : tabs[tab]))?.focus();
          },
        });
        return caseApi;
      },
      () => {
        casePromise = null; // try again next time
        return null;
      },
    );
    return casePromise;
  }

  /** Open the case, if it loads (otherwise the screws are simply out, as before). */
  async function openCase() {
    const api = await prepareCase();
    if (api && !caseOpen) await api.open();
  }

  // Keyboard-only: shown only while focused (like a skip link), last in the
  // front plate's tab order. Turns out the remaining screws, then opens.
  caseKey.hidden = !options.firmware;
  caseKey.addEventListener('click', () => {
    prepareCase();
    const left = allScrews.filter((s) => s.dataset.out === undefined);
    if (left.length === 0) {
      void openCase();
      return;
    }
    left.forEach((screw, i) => {
      window.setTimeout(() => removeScrew(screw), reducedMotion() ? 0 : i * SCREW_STAGGER_MS);
    });
  });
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

  const keysList = q('[data-keys]');
  return {
    fitToViewport,
    prefsButton,
    knob,
    shell,
    selectText: text.select,
    /**
     * The active secret firmware (null for lorem): the Text keys' accessible
     * name says so, since the boot message isn't announced.
     */
    setFirmware(firmware: FirmwarePref | null) {
      keysList.setAttribute(
        'aria-label',
        firmware && firmware !== 'lorem'
          ? `Amount to copy, ${firmware} firmware`
          : 'Amount to copy',
      );
      data?.refresh(); // the Data rows switch voice
    },
    /** Whether the active firmware's chunk is loading, loaded, or failed. */
    setFirmwareStatus(next: 'ready' | 'loading' | 'error') {
      if (next === firmwareStatus) return;
      firmwareStatus = next;
      if (next === 'loading') keysList.setAttribute('aria-disabled', 'true');
      else keysList.removeAttribute('aria-disabled');
      if (next === 'error') announce('Couldn’t load firmware');
      if (next === 'ready') data?.refresh(); // its voice has arrived
      render();
    },
    /** Open the case (tests, and the keyboard key). */
    openCase,
  };
}
