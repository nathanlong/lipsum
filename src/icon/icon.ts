/**
 * Icon render source (dev only). `scripts/icons.ts` screenshots this page to
 * make every favicon, app icon and the share image, so they're drawn by the
 * app's own CSS and stay accurate when the style changes.
 *
 * Query parameters:
 *   mode   key (default) | device
 *   bg     transparent (default) | chassis   — key mode only
 *   size   stage size in CSS px around the 56px key tray (default 64)
 *   small  1 = favicon variant: flat tray and cap, heavier tray outline
 *   dpr    grain pixel ratio; match the screenshot's deviceScaleFactor
 */
import '../styles/main.css';
import './icon.css';
import { mountDevice } from '../device.ts';

const params = new URLSearchParams(location.search);
const root = document.querySelector<HTMLElement>('#icon');
const html = document.documentElement;

const dpr = Number(params.get('dpr'));
if (dpr > 0) html.style.setProperty('--dpr', String(dpr)); // beats the resolution media queries
if (params.get('small') === '1') html.classList.add('icon-small');

if (root && params.get('mode') === 'device') {
  // The share image: the whole device, with a selection lit.
  html.classList.add('icon-device');
  mountDevice(root, { generateText: () => '' });
  root
    .querySelector('[aria-label="3 sentences"]')
    ?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
} else if (root) {
  const size = Number(params.get('size')) || 64;
  root.innerHTML = `
    <div class="icon-stage${params.get('bg') === 'chassis' ? ' chassis' : ''}" style="--stage: ${size}px" data-capture>
      <div class="tray tray--single icon-tray">
        <div class="key key--word is-lit"><span class="key__cap"></span></div>
      </div>
    </div>`;
}

document.fonts.ready.then(() => {
  html.dataset.ready = 'true';
});
