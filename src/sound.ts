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
 * A screw landing on the table: a few small metallic tinks, each quieter, as
 * it bounces. Inharmonic sine partials (a small steel part rings like a tiny
 * bar, not a string). Times match the fall animation.
 */
export const SCREW_BOUNCES = [
  { at: 0.42, gain: 0.16 },
  { at: 0.56, gain: 0.07 },
  { at: 0.63, gain: 0.03 },
] as const;
const PARTIALS = [
  { ratio: 1, gain: 1, decay: 0.09 },
  { ratio: 2.76, gain: 0.5, decay: 0.05 },
  { ratio: 5.4, gain: 0.25, decay: 0.03 },
] as const;

export function screwDrop() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    const base = vary(2900, PITCH_SPREAD);
    for (const bounce of SCREW_BOUNCES) {
      const t = ctx.currentTime + bounce.at;
      for (const partial of PARTIALS) {
        const osc = ctx.createOscillator();
        osc.frequency.value = base * partial.ratio;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(bounce.gain * partial.gain, t + 0.002);
        env.gain.exponentialRampToValueAtTime(0.0001, t + partial.decay);
        osc.connect(env).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + partial.decay + 0.01);
      }
    }
  } catch {
    // No audio available: decoration only.
  }
}

/**
 * The front panel unlatching (spec/extras.md → Opening): a low sine thump
 * under a short burst of low-passed noise, about 120 ms.
 */
export function caseUnlatch() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(vary(95, PITCH_SPREAD), t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.12);
    const thump = ctx.createGain();
    thump.gain.setValueAtTime(0.0001, t);
    thump.gain.exponentialRampToValueAtTime(0.5, t + 0.006);
    thump.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    osc.connect(thump).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.13);

    const length = Math.ceil(ctx.sampleRate * 0.06);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.22, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    source.connect(filter).connect(env).connect(ctx.destination);
    source.start(t);
  } catch {
    // No audio available: decoration only.
  }
}

/** The front panel seating again: a short, low clack. */
export function caseClack() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(vary(420, PITCH_SPREAD), t);
    osc.frequency.exponentialRampToValueAtTime(160, t + 0.05);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.28, t + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    osc.connect(env).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.07);
  } catch {
    // No audio available: decoration only.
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
