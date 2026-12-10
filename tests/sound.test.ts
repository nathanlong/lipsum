import { describe, expect, it } from 'vitest';
import { PITCH_SPREAD, vary } from '../src/sound.ts';

describe('vary', () => {
  it('stays within ± half the spread', () => {
    expect(vary(1, PITCH_SPREAD, () => 0)).toBeCloseTo(1 - PITCH_SPREAD / 2);
    expect(vary(1, PITCH_SPREAD, () => 0.5)).toBe(1);
    expect(vary(1, PITCH_SPREAD, () => 0.999999)).toBeCloseTo(1 + PITCH_SPREAD / 2);
  });

  it('differs between clicks', () => {
    const values = new Set(Array.from({ length: 20 }, () => vary(2600, PITCH_SPREAD)));
    expect(values.size).toBeGreaterThan(1);
  });
});
