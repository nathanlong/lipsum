import { describe, expect, it } from 'vitest';
import { contrast, parseRgb } from '../src/bench/contrast.ts';

describe('contrast', () => {
  it('matches known WCAG values', () => {
    expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
    expect(contrast([255, 255, 255], [255, 255, 255])).toBeCloseTo(1, 5);
    // #767676 on white is the classic 4.54:1 gray.
    expect(contrast([118, 118, 118], [255, 255, 255])).toBeCloseTo(4.54, 2);
  });

  it('is symmetric', () => {
    expect(contrast([217, 68, 15], [227, 224, 215])).toBe(contrast([227, 224, 215], [217, 68, 15]));
  });

  it('parses computed rgb()/rgba() strings', () => {
    expect(parseRgb('rgb(217, 68, 15)')).toEqual([217, 68, 15]);
    expect(parseRgb('rgba(1, 2, 3, 0.5)')).toEqual([1, 2, 3]);
    expect(parseRgb('rgb(1 2 3)')).toEqual([1, 2, 3]);
    expect(() => parseRgb('oklch(0.5 0.1 30)')).toThrow();
  });
});
