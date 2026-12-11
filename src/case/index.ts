/**
 * The case (spec/extras.md): the internals under the front plate, and
 * opening and closing it. Loaded the first time a screw turns (or from the
 * keyboard-only "open the case" key), so none of this is in the main chunk.
 *
 * The internals themselves (markup and placement) are in internals.ts;
 * `place()` here measures the front panel (unzoomed) and hands its boxes
 * over, so the parts re-place whenever the layout changes.
 */
import { type CaseFirmware, firmwareName, scrambleInto, stopScramble } from '../device.ts';
import { FIRMWARE_PREFS } from '../prefs.ts';
import { applyPlacement, type Box, caseMarkup, layoutCase } from './internals.ts';

/** Timings (spec/extras.md → Opening, Closing). */
export const CASE_TIMING = {
  beat: 150,
  lift: 250,
  slide: 450,
  close: 350,
  fade: 200,
} as const;
/** The plate's tilt as it slides away, in degrees (≤ 3). */
const TILT = 2.5;
const LIFT_SCALE = 1.03;

export interface CaseOptions {
  /** The zoomed wrapper holding both layers. */
  device: HTMLElement;
  front: HTMLElement;
  shell: HTMLElement;
  firmware: CaseFirmware;
  zoom: () => number;
  announce: (message: string) => void;
  sound: (event: 'unlatch' | 'close') => void;
  onOpenChange: (open: boolean) => void;
  /** The plate starts back (or snaps back): the screws go back in with it. */
  beforeClose: () => void;
  focusAfterClose: () => void;
}

export type CaseApi = ReturnType<typeof mountCase>;

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

/* ── Mount ──────────────────────────────────────────────────────────── */

export function mountCase(options: CaseOptions) {
  const { device, front, shell, firmware, announce } = options;
  shell.insertAdjacentHTML('beforeend', caseMarkup());
  const q = <T extends HTMLElement>(sel: string) => {
    const el = shell.querySelector<T>(sel);
    if (!el) throw new Error(`missing ${sel}`);
    return el;
  };
  const sw1 = q<HTMLButtonElement>('[data-sw1]');
  const closeButton = q<HTMLButtonElement>('[data-case-close]');
  const screenText = q('[data-case-text]');
  const screenTag = q('[data-case-tag]');
  const frontText = front.querySelector<HTMLElement>('[data-display-text]');
  let open = false;
  let busy = false;
  /** Escape or close case pressed while the plate was still sliding away. */
  let closeWhenOpen = false;
  /** Bumped by reset(), so an open or close in flight stops where it is. */
  let generation = 0;
  /** The arrangement the parts were last placed in (wide, tall or side). */
  let placedMode: string | null = null;

  /* Placement: measure the front panel at its current layout. */
  function place() {
    const outer = front.getBoundingClientRect();
    const scale = outer.width / front.offsetWidth || 1;
    const rel = (sel: string): Box | null => {
      const el = front.querySelector<HTMLElement>(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      // (Not a visibility check: the whole plate is visibility: hidden while
      // the case is open, and it must still measure.)
      if (r.width === 0 && r.height === 0) return null;
      return {
        x: (r.left - outer.left) / scale,
        y: (r.top - outer.top) / scale,
        w: r.width / scale,
        h: r.height / scale,
      };
    };
    const need = (sel: string) => rel(sel) ?? { x: 0, y: 0, w: 0, h: 0 };
    const layout = layoutCase({
      size: { w: front.offsetWidth, h: front.offsetHeight },
      header: need('.device__header'),
      tablist: rel('[data-tablist]'),
      display: need('[data-display]'),
      keys: rel('#panel-text [data-keys]') ?? need('[data-panel]:not([hidden])'),
      data: device.dataset.layout === 'wide' ? rel('#panel-data') : null,
      footer: need('[data-footer]'),
      prefs: need('[data-prefs-open]'),
      knob: rel('[data-knob]'),
    });
    // Crossing a breakpoint while open resets the case (closed, screws in):
    // the parts can't follow a panel that's no longer laid out the same way.
    if ((open || busy) && placedMode !== null && layout.mode !== placedMode) reset();
    placedMode = layout.mode;
    applyPlacement(shell, layout);
  }

  // In the tabs layout the Text keys are only measurable while the Text
  // panel shows; keep the last good placement otherwise.
  let placed = false;
  function placeIfMeasurable() {
    const keys = front.querySelector<HTMLElement>('#panel-text [data-keys]');
    if (!keys || keys.getBoundingClientRect().width === 0) {
      // Back in the tabs layout on the Data tab: nothing to place under.
      if (open || busy) reset();
      if (placed) return;
    }
    place();
    placed = true;
  }
  const resized = new ResizeObserver(() => placeIfMeasurable());
  resized.observe(front);
  new MutationObserver(() => placeIfMeasurable()).observe(device, {
    attributes: true,
    attributeFilter: ['data-layout', 'data-tab'],
  });
  placeIfMeasurable();

  /* The display module: the firmware name, and its place in the list. */
  function showFirmware(name: string, scramble: boolean) {
    const fw = firmware.current();
    screenTag.textContent = `${FIRMWARE_PREFS.indexOf(fw) + 1}/${FIRMWARE_PREFS.length}`;
    if (scramble) scrambleInto(screenText, name);
    else {
      stopScramble(screenText);
      screenText.textContent = name;
    }
  }

  function renderSw1() {
    if (firmware.ready()) sw1.removeAttribute('aria-disabled');
    else sw1.setAttribute('aria-disabled', 'true');
  }

  /* ── Open ── */

  async function openCase() {
    if (open || busy) return;
    busy = true;
    const gen = generation;
    placeIfMeasurable();
    const reduce = reducedMotion();
    // The module shows what the front display showed, then scrambles.
    screenText.textContent = frontText?.textContent ?? '';
    screenTag.textContent = '';
    if (!firmware.ready()) {
      renderSw1();
      void firmware.load().then((ok) => {
        renderSw1();
        if (!ok && open) {
          screenText.textContent = 'Couldn’t load firmware';
          announce('Couldn’t load firmware');
        }
      });
    }

    await wait(CASE_TIMING.beat);
    if (gen !== generation) return;
    options.sound('unlatch');
    front.inert = true;
    shell.inert = false;
    open = true;
    options.onOpenChange(true);
    showFirmware(firmwareName(firmware.current()), !reduce);

    const root = document.documentElement;
    if (reduce) {
      await front
        .animate([{ opacity: 1 }, { opacity: 0 }], { duration: CASE_TIMING.fade, fill: 'forwards' })
        .finished.catch(() => {});
    } else {
      root.style.overflow = 'clip';
      const lift = front.querySelector<HTMLElement>('.chassis__lift');
      lift?.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: CASE_TIMING.lift,
        fill: 'forwards',
      });
      await front
        .animate([{ transform: 'none' }, { transform: `scale(${LIFT_SCALE})` }], {
          duration: CASE_TIMING.lift,
          easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
          fill: 'forwards',
        })
        .finished.catch(() => {});
      await front
        .animate(
          [
            { transform: `scale(${LIFT_SCALE})` },
            {
              transform: `translateY(${dropDistance()}px) rotate(${TILT}deg) scale(${LIFT_SCALE})`,
            },
          ],
          {
            duration: CASE_TIMING.slide,
            easing: 'cubic-bezier(0.55, 0, 0.9, 0.5)',
            fill: 'forwards',
          },
        )
        .finished.catch(() => {});
      root.style.overflow = '';
    }
    if (gen !== generation) return;
    front.style.visibility = 'hidden';
    for (const a of front.getAnimations({ subtree: true })) a.cancel();
    front.style.opacity = '';
    device.dataset.case = 'open';
    busy = false;
    renderSw1();
    if (closeWhenOpen) {
      closeWhenOpen = false;
      void closeCase();
      return;
    }
    sw1.focus();
    announce('Case open. Press SW1 to change firmware.');
  }

  /** Far enough down that the plate clears the bottom of the viewport. */
  function dropDistance() {
    const top = front.getBoundingClientRect().top;
    return (document.documentElement.clientHeight - top) / (options.zoom() || 1) + 60;
  }

  /* ── Close ── */

  async function closeCase() {
    // Still opening (it's marked open once the plate is away): close after.
    if (open && busy && device.dataset.case !== 'open') closeWhenOpen = true;
    if (!open || busy) return;
    busy = true;
    const gen = generation;
    const reduce = reducedMotion();
    options.beforeClose();
    front.style.visibility = '';
    if (reduce) {
      await front
        .animate([{ opacity: 0 }, { opacity: 1 }], { duration: CASE_TIMING.fade })
        .finished.catch(() => {});
    } else {
      const root = document.documentElement;
      root.style.overflow = 'clip';
      await front
        .animate(
          [
            {
              transform: `translateY(${dropDistance()}px) rotate(${TILT}deg) scale(${LIFT_SCALE})`,
            },
            { transform: 'none' },
          ],
          // Up and settling with a little overshoot, like the --release spring.
          { duration: CASE_TIMING.close, easing: 'cubic-bezier(0.3, 1.25, 0.5, 1)' },
        )
        .finished.catch(() => {});
      root.style.overflow = '';
    }
    if (gen !== generation) return;
    options.sound('close');
    open = false;
    delete device.dataset.case;
    shell.inert = true;
    front.inert = false;
    busy = false;
    options.onOpenChange(false);
    options.focusAfterClose();
    announce('Case closed');
  }

  /**
   * Closed at once, with no animation or sound: for a breakpoint crossed
   * while the case is open (or opening, or closing).
   */
  function reset() {
    if (!open && !busy) return;
    generation++;
    const hadFocus = shell.contains(document.activeElement);
    for (const a of front.getAnimations({ subtree: true })) a.cancel();
    document.documentElement.style.overflow = '';
    front.style.visibility = '';
    front.style.opacity = '';
    options.beforeClose();
    open = false;
    busy = false;
    closeWhenOpen = false;
    delete device.dataset.case;
    shell.inert = true;
    front.inert = false;
    options.onOpenChange(false);
    if (hadFocus) options.focusAfterClose();
    announce('Case closed');
  }

  /* ── SW1 ── */

  sw1.addEventListener('click', () => {
    if (!open || !firmware.ready()) return;
    const { firmware: next, firstUnlock } = firmware.step();
    const name = firmwareName(next);
    showFirmware(name, !reducedMotion());
    announce(firstUnlock ? `Secret firmwares unlocked. ${name}.` : name);
  });

  closeButton.addEventListener('click', () => void closeCase());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) {
      e.preventDefault();
      void closeCase();
    }
  });

  return {
    open: openCase,
    close: closeCase,
    isOpen: () => open,
    reset,
    sw1,
  };
}
