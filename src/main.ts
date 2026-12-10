import './styles/main.css';
import { applyAppearance } from './appearance.ts';
import { mountDevice } from './device.ts';
import { generate } from './generator.ts';
import { loadPrefs, savePrefs } from './prefs.ts';
import { mountPrefsDialog } from './prefs-dialog.ts';
import { keyClick, screwDrop, wirePressSounds } from './sound.ts';

const root = document.querySelector<HTMLElement>('#app');
if (root) {
  let prefs = loadPrefs();
  applyAppearance(prefs); // the pre-paint script already did this; keeps them in step

  const device = mountDevice(root, {
    generateText: ({ unit, count }) =>
      generate(unit, count, {
        startWithLorem: prefs.startWithLorem,
        htmlParagraphs: prefs.htmlParagraphs,
      }),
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

  const { dialog } = mountPrefsDialog(root, {
    opener: device.prefsButton,
    prefs,
    onChange: (next) => {
      prefs = next;
      savePrefs(prefs);
      applyAppearance(prefs);
    },
  });

  // The ⚙ key and every control in the panel click like the keys do. (The
  // panel's own sounds switch clicks too: it reads the preference after the change.)
  wirePressSounds(device.prefsButton.parentElement ?? device.prefsButton, 'button', click);
  wirePressSounds(device.knob.parentElement ?? device.knob, 'button', click);
  wirePressSounds(dialog, 'button, input', click);

  document.documentElement.dataset.ready = 'true';
}
