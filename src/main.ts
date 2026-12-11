import './styles/main.css';
import { applyAppearance } from './appearance.ts';
import { type CaseFirmware, firmwareName, mountDevice } from './device.ts';
import type { FirmwareId } from './firmware/engine.ts';
import type { DATA_VOICES, FIRMWARES } from './firmware/index.ts';
import { generate } from './generator.ts';
import { FIRMWARE_PREFS, loadPrefs, type Prefs, savePrefs } from './prefs.ts';
import { mountPrefsDialog } from './prefs-dialog.ts';
import { caseClack, caseUnlatch, keyClick, screwDrop, wirePressSounds } from './sound.ts';

const root = document.querySelector<HTMLElement>('#app');
if (root) {
  let prefs = loadPrefs();
  applyAppearance(prefs); // the pre-paint script already did this; keeps them in step

  /* The secret firmwares (spec/extras.md): a lazy chunk, loaded at startup
     once unlocked, or from the first screw turn. */
  let firmwares: typeof FIRMWARES | null = null;
  let dataVoices: typeof DATA_VOICES | null = null;
  let firmwareLoad: Promise<boolean> | null = null;
  const loadFirmwares = () => {
    firmwareLoad ??= import('./firmware/index.ts').then(
      (module) => {
        firmwares = module.FIRMWARES;
        dataVoices = module.DATA_VOICES;
        dialog?.update(prefs); // shows the firmware row
        device?.setFirmwareStatus('ready');
        return true;
      },
      () => {
        firmwareLoad = null; // try again next time
        if (prefs.firmware !== 'lorem') device?.setFirmwareStatus('error');
        return false;
      },
    );
    return firmwareLoad;
  };
  const activeFirmware = () =>
    prefs.firmware === 'lorem' ? undefined : firmwares?.[prefs.firmware as FirmwareId];

  /** Save and show a change made outside the dialog (SW1). */
  const setPrefs = (next: Prefs) => {
    prefs = next;
    savePrefs(prefs);
    dialog?.update(prefs);
    device?.setFirmware(prefs.firmware);
  };

  const firmware: CaseFirmware = {
    load: loadFirmwares,
    ready: () => firmwares !== null,
    current: () => prefs.firmware,
    step() {
      const firstUnlock = !prefs.unlocked;
      const at = FIRMWARE_PREFS.indexOf(prefs.firmware);
      const next = FIRMWARE_PREFS[(at + 1) % FIRMWARE_PREFS.length] ?? 'lorem';
      setPrefs({ ...prefs, unlocked: true, firmware: next });
      return { firmware: next, firstUnlock };
    },
  };

  // Declared before mountDevice runs its callbacks; assigned just below.
  let device: ReturnType<typeof mountDevice> | undefined;
  let dialog: ReturnType<typeof mountPrefsDialog> | undefined;

  device = mountDevice(root, {
    generateText: ({ unit, count }) => {
      if (prefs.firmware !== 'lorem' && !firmwares) return null; // still loading
      return generate(unit, count, {
        startWithLorem: prefs.startWithLorem,
        htmlParagraphs: prefs.htmlParagraphs,
        firmware: activeFirmware(),
      });
    },
    firmware,
    dataVoice: () =>
      prefs.firmware === 'lorem' ? undefined : dataVoices?.[prefs.firmware as FirmwareId],
    bootMessage:
      prefs.unlocked && prefs.firmware !== 'lorem' ? firmwareName(prefs.firmware) : undefined,
    tickerText: () => {
      const fw = activeFirmware();
      return fw ? generate('sentences', 3, { firmware: fw }) : undefined;
    },
    onCase: (event) => {
      if (!prefs.sounds) return;
      if (event === 'unlatch') caseUnlatch();
      else caseClack();
    },
    onPress: (phase) => click(phase),
    // A soft tick per turn; a tink-tink as a fallen screw lands.
    onScrew: (event) => {
      if (!prefs.sounds) return;
      if (event === 'turn') keyClick('up');
      else screwDrop();
    },
  });

  const click = (phase: 'down' | 'up') => {
    if (prefs.sounds) keyClick(phase);
  };

  dialog = mountPrefsDialog(root, {
    opener: device.prefsButton,
    prefs,
    firmwaresReady: () => firmwares !== null,
    onChange: (next) => {
      prefs = next;
      savePrefs(prefs);
      applyAppearance(prefs);
      device?.setFirmware(prefs.firmware);
    },
  });

  device.setFirmware(prefs.firmware);
  if (prefs.unlocked) {
    if (prefs.firmware !== 'lorem') device.setFirmwareStatus('loading');
    void loadFirmwares();
  }

  // The ⚙ key and every control in the panel click like the keys do. (The
  // panel's own sounds switch clicks too: it reads the preference after the change.)
  wirePressSounds(device.prefsButton.parentElement ?? device.prefsButton, 'button', click);
  wirePressSounds(device.knob.parentElement ?? device.knob, 'button', click);
  wirePressSounds(dialog.dialog, 'button, input', click);
  wirePressSounds(device.shell, 'button', click); // SW1 and close case

  document.documentElement.dataset.ready = 'true';
}
