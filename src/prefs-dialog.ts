/**
 * The preferences dialog: the device's back panel (spec/behavior.md →
 * Preferences). A native <dialog> opened with showModal() gives the focus
 * trap, Escape and the inert background. Changes apply immediately.
 */
import { ACCENTS, FIRMWARE_PREFS, type Prefs, THEMES } from './prefs.ts';

export interface PrefsDialogOptions {
  /** The ⚙ key: opens the dialog and gets focus back when it closes. */
  opener: HTMLElement;
  prefs: Prefs;
  onChange: (prefs: Prefs) => void;
  /**
   * Whether the secret firmwares' chunk has loaded. The firmware row appears
   * only once unlocked and loaded (spec/extras.md → Preferences panel).
   */
  firmwaresReady?: () => boolean;
}

const toggle = (name: keyof Prefs, label: string, note = '') => `
  <label class="prefs__row">
    <span>${label}${note}</span>
    <span class="toggle">
      <input type="checkbox" role="switch" class="toggle__input" name="${name}" />
      <span class="toggle__thumb" aria-hidden="true"></span>
    </span>
  </label>`;

const choices = (
  name: 'theme' | 'accent' | 'firmware',
  legend: string,
  values: readonly string[],
  swatch = false,
) => `
  <fieldset class="prefs__choices">
    <legend class="silk">${legend}</legend>
    <div class="tray choices">
      ${values
        .map(
          (v) => `<label class="choice">
            <input type="radio" class="choice__input" name="${name}" value="${v}" />
            <span class="choice__mark" aria-hidden="true"></span>
            ${swatch ? `<span class="choice__swatch" data-accent="${v}" aria-hidden="true"></span>` : ''}
            <span>${v}</span>
          </label>`,
        )
        .join('')}
    </div>
  </fieldset>`;

export function prefsDialogMarkup(): string {
  return `
    <dialog class="prefs" aria-labelledby="prefs-title" data-prefs>
      <form class="prefs__panel chassis" method="dialog" data-prefs-form>
        <div class="prefs__head">
          <h2 id="prefs-title" class="wordmark prefs__title">preferences</h2>
          <div class="tray tray--single"><button type="submit" class="key key--text">close</button></div>
        </div>
        <section class="prefs__section" aria-labelledby="prefs-text">
          <h3 id="prefs-text" class="silk prefs__heading">text</h3>
          ${toggle('startWithLorem', 'Start with “Lorem ipsum dolor sit amet…”', ' <span class="prefs__note" data-lorem-only hidden>(lorem only)</span>')}
          ${toggle('htmlParagraphs', 'Wrap paragraphs in &lt;p&gt; tags')}
          <div data-firmware-row hidden>${choices('firmware', 'firmware', FIRMWARE_PREFS)}</div>
        </section>
        <section class="prefs__section" aria-labelledby="prefs-look">
          <h3 id="prefs-look" class="silk prefs__heading">look</h3>
          ${choices('theme', 'theme', THEMES)}
          ${choices('accent', 'accent', ACCENTS, true)}
        </section>
        <section class="prefs__section" aria-labelledby="prefs-sound">
          <h3 id="prefs-sound" class="silk prefs__heading">sound</h3>
          ${toggle('sounds', 'Key click sounds')}
        </section>
      </form>
    </dialog>`;
}

export function mountPrefsDialog(
  root: HTMLElement,
  { opener, prefs, onChange, firmwaresReady = () => false }: PrefsDialogOptions,
) {
  root.insertAdjacentHTML('beforeend', prefsDialogMarkup());
  const dialog = root.querySelector<HTMLDialogElement>('[data-prefs]');
  const form = root.querySelector<HTMLFormElement>('[data-prefs-form]');
  if (!dialog || !form) throw new Error('missing preferences dialog');

  let current = { ...prefs };
  const input = (name: string) => form.elements.namedItem(name);
  const firmwareRow = form.querySelector<HTMLElement>('[data-firmware-row]');
  const loremOnly = form.querySelector<HTMLElement>('[data-lorem-only]');

  function render() {
    // Not rendered at all while locked: no empty slot or disabled control gives it away.
    const firmwares = current.unlocked && firmwaresReady();
    if (firmwareRow) firmwareRow.hidden = !firmwares;
    if (loremOnly) loremOnly.hidden = !firmwares;
    for (const name of ['startWithLorem', 'htmlParagraphs', 'sounds'] as const) {
      const el = input(name);
      if (el instanceof HTMLInputElement) el.checked = current[name];
    }
    for (const name of ['theme', 'accent', 'firmware'] as const) {
      const group = input(name);
      if (group instanceof RadioNodeList) group.value = current[name];
    }
  }

  form.addEventListener('change', () => {
    const checked = (name: string) => (input(name) as HTMLInputElement).checked;
    const value = (name: string) => (input(name) as RadioNodeList).value;
    current = {
      startWithLorem: checked('startWithLorem'),
      htmlParagraphs: checked('htmlParagraphs'),
      theme: value('theme') as Prefs['theme'],
      accent: value('accent') as Prefs['accent'],
      sounds: checked('sounds'),
      unlocked: current.unlocked,
      firmware: current.unlocked ? (value('firmware') as Prefs['firmware']) : 'lorem',
    };
    onChange({ ...current });
  });

  opener.addEventListener('click', () => {
    render();
    dialog.showModal();
  });

  // A click on the backdrop (the dialog itself, outside the panel) closes it.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  // Not every browser restores focus on close (Safari doesn't focus buttons on click).
  dialog.addEventListener('close', () => opener.focus());

  render();
  return {
    dialog,
    /** Preferences changed elsewhere (SW1), or the firmwares finished loading. */
    update(next: Prefs) {
      current = { ...next };
      render();
    },
  };
}
