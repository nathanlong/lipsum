/**
 * Scramble-then-reveal for the data tapes: the tape stays put while its
 * characters cycle through random glyphs, then the new value settles in from
 * left to right, like an LCD redrawing. Pure frame logic; panel.ts drives it.
 */
import { pick, type Rng } from '../rng.ts';

/** Glyphs shown while scrambling: mixed case, digits, a few symbols. */
export const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghkmnpqrstuvwxyz0123456789#%&*+=?@';

export const SCRAMBLE_MS = {
  /** All random before any character settles. */
  hold: 140,
  /** Time to settle every character, left to right. */
  reveal: 280,
  /** New random glyphs this often (an LCD refresh, not every frame). */
  tick: 45,
  /** Delay between rows when the knob shuffles them all. */
  stagger: 30,
} as const;

/**
 * One frame: the first `settled` characters of `target` are final; the rest
 * are random glyphs. Spaces and line breaks stay put, so words keep their
 * shape and the full address keeps its two lines.
 */
export function scrambleFrame(target: string, settled: number, rng: Rng): string {
  let out = '';
  for (let i = 0; i < target.length; i++) {
    const ch = target[i] as string;
    out += i < settled || ch === ' ' || ch === '\n' ? ch : pick(rng, [...GLYPHS]);
  }
  return out;
}

/** How many characters have settled `elapsed` ms into the effect. */
export function settledAt(elapsed: number, length: number): number {
  const t = (elapsed - SCRAMBLE_MS.hold) / SCRAMBLE_MS.reveal;
  return Math.max(0, Math.min(length, Math.floor(t * length)));
}
