import { describe, expect, it } from 'vitest';
import { pick, randInt, seeded } from '../src/rng.ts';

describe('seeded', () => {
  it('repeats the same sequence for the same seed', () => {
    const a = seeded(123);
    const b = seeded(123);
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });

  it('stays within [0, 1)', () => {
    const rng = seeded(1);
    for (let i = 0; i < 10_000; i++) {
      const n = rng();
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
  });
});

describe('randInt', () => {
  it('covers every value in an inclusive range, and nothing outside it', () => {
    const rng = seeded(5);
    const seen = new Set<number>();
    for (let i = 0; i < 2_000; i++) seen.add(randInt(rng, 6, 14));
    expect([...seen].sort((a, b) => a - b)).toEqual([6, 7, 8, 9, 10, 11, 12, 13, 14]);
  });
});

describe('pick', () => {
  it('returns items from the array and reaches all of them', () => {
    const rng = seeded(9);
    const seen = new Set<string>();
    for (let i = 0; i < 500; i++) seen.add(pick(rng, ['a', 'b', 'c']));
    expect(seen).toEqual(new Set(['a', 'b', 'c']));
  });

  it('rejects an empty array', () => {
    expect(() => pick(seeded(1), [])).toThrow(RangeError);
  });
});
