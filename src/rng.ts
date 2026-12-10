/**
 * A random source returning a float in [0, 1), like `Math.random`.
 * Generators take one as a parameter so tests can pass a seeded source.
 */
export type Rng = () => number;

/**
 * Small, fast, seedable PRNG (mulberry32). Not cryptographic; that's fine
 * for placeholder text. Used by tests for deterministic output.
 */
export function seeded(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random integer in [min, max], inclusive at both ends. */
export function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Random element of a non-empty array. */
export function pick<T>(rng: Rng, items: readonly T[]): T {
  if (items.length === 0) throw new RangeError('pick() needs a non-empty array');
  return items[Math.floor(rng() * items.length)] as T;
}
