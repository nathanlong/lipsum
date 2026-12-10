import { describe, expect, it } from 'vitest';
import { GLYPHS, SCRAMBLE_MS, scrambleFrame, settledAt } from '../src/data/scramble.ts';
import { seeded } from '../src/rng.ts';

describe('scramble-then-reveal', () => {
  const value = '4085 Maple Lane\nPeoria, IL 61602';

  it('keeps the new value’s length, spaces and line breaks in every frame', () => {
    const rng = seeded(1);
    for (let settled = 0; settled <= value.length; settled++) {
      const frame = scrambleFrame(value, settled, rng);
      expect(frame).toHaveLength(value.length);
      for (let i = 0; i < value.length; i++) {
        const ch = value[i] as string;
        if (i < settled || ch === ' ' || ch === '\n') expect(frame[i]).toBe(ch);
        else expect(GLYPHS).toContain(frame[i]);
      }
    }
  });

  it('settles nothing during the hold, then left to right, then everything', () => {
    expect(settledAt(0, 20)).toBe(0);
    expect(settledAt(SCRAMBLE_MS.hold, 20)).toBe(0);
    expect(settledAt(SCRAMBLE_MS.hold + SCRAMBLE_MS.reveal / 2, 20)).toBe(10);
    expect(settledAt(SCRAMBLE_MS.hold + SCRAMBLE_MS.reveal, 20)).toBe(20);
    expect(settledAt(10_000, 20)).toBe(20);
  });

  it('a fully settled frame is the value itself', () => {
    expect(scrambleFrame(value, value.length, seeded(2))).toBe(value);
  });
});
