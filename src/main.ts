import './styles/main.css';
import { generate } from './generator.ts';
import { mountDevice } from './grid.ts';

const root = document.querySelector<HTMLElement>('#app');
if (root) {
  // Preferences arrive in M6; until then, the spec's defaults.
  mountDevice(root, {
    generateText: ({ unit, count }) => generate(unit, count, { startWithLorem: true }),
  });
  document.documentElement.dataset.ready = 'true';
}
