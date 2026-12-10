/**
 * Key clicks: short synthesized ticks (Web Audio, no audio files). On by
 * default; the caller checks the preference. The AudioContext is created on
 * the first click, which always happens inside a user gesture.
 */
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

/**
 * How far each click may drift from its voice, as a fraction (± half of it):
 * real switches never click exactly alike.
 */
export const PITCH_SPREAD = 0.16;
const GAIN_SPREAD = 0.2;

/** A value within ±spread/2 of `base`. */
export const vary = (base: number, spread: number, rand: () => number = Math.random) =>
  base * (1 + (rand() - 0.5) * spread);

const VOICES = {
  down: { freq: 2600, gain: 0.34, decay: 0.025 },
  up: { freq: 1700, gain: 0.16, decay: 0.018 },
} as const;

export function keyClick(phase: keyof typeof VOICES) {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    if (!noise) {
      const length = Math.ceil(ctx.sampleRate * 0.05);
      noise = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    }
    const { freq, gain, decay } = VOICES[phase];
    const t = ctx.currentTime;
    // Modulate pitch on both the noise playback and the resonance, plus a
    // little loudness, so repeated clicks don't sound machine-identical.
    const pitch = vary(1, PITCH_SPREAD);
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.playbackRate.value = pitch;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq * pitch;
    filter.Q.value = 4;
    const env = ctx.createGain();
    env.gain.setValueAtTime(vary(gain, GAIN_SPREAD), t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    source.connect(filter).connect(env).connect(ctx.destination);
    source.start(t);
    source.stop(t + decay + 0.01);
  } catch {
    // No audio available: clicks are decoration only.
  }
}

/**
 * Click sounds for ordinary controls (the ⚙ key, the preferences panel):
 * a press on pointer-down or key-down, a release on pointer-up or key-up.
 * `selector` picks which elements inside `root` count as controls.
 */
export function wirePressSounds(
  root: HTMLElement,
  selector: string,
  play: (phase: keyof typeof VOICES) => void,
) {
  let held = false;
  const isControl = (target: EventTarget | null) =>
    target instanceof Element && target.closest(selector) !== null && root.contains(target);
  const PRESS_KEYS = [' ', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

  root.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !isControl(e.target)) return;
    held = true;
    play('down');
  });
  const release = () => {
    if (!held) return;
    held = false;
    play('up');
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  root.addEventListener('keydown', (e) => {
    if (e.repeat || !PRESS_KEYS.includes(e.key) || !isControl(e.target)) return;
    held = true;
    play('down');
  });
  root.addEventListener('keyup', (e) => {
    if (PRESS_KEYS.includes(e.key)) release();
  });
}
