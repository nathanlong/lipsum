import { describe, expect, it } from 'vitest';
import {
  amountLabel,
  COUNTS,
  entry,
  FIRST,
  initialState,
  isNavKey,
  LAST,
  type NavState,
  navigate,
  type Selection,
  sameSelection,
  select,
  tagLabel,
} from '../src/selection.ts';

const at = (selection: Selection | null, lastWords = 1): NavState => ({ selection, lastWords });
const w = (count: number): Selection => ({ unit: 'words', count });
const s = (count: number): Selection => ({ unit: 'sentences', count });
const p = (count: number): Selection => ({ unit: 'paragraphs', count });

describe('counts', () => {
  it('is 5 words, 5 sentences, 4 paragraphs', () => {
    expect(COUNTS).toEqual({ words: 5, sentences: 5, paragraphs: 4 });
  });
});

describe('select', () => {
  it('remembers the last word count', () => {
    let state = select(initialState(), w(4));
    expect(state.lastWords).toBe(4);
    state = select(state, s(2));
    expect(state).toEqual({ selection: s(2), lastWords: 4 });
  });

  it('clears to null and keeps the word memory', () => {
    expect(select(at(w(3), 3), null)).toEqual({ selection: null, lastWords: 3 });
  });

  it('rejects counts outside the group', () => {
    expect(() => select(initialState(), p(5))).toThrow(RangeError);
    expect(() => select(initialState(), w(0))).toThrow(RangeError);
  });
});

describe('navigate', () => {
  it('Home and End go to 1 word and 4 paragraphs', () => {
    expect(navigate(at(s(3)), 'Home')).toEqual(FIRST);
    expect(navigate(at(s(3)), 'End')).toEqual(LAST);
    expect(LAST).toEqual(p(4));
  });

  it('Left/Right change the word count, clamped to 1–5', () => {
    expect(navigate(at(w(2)), 'ArrowRight')).toEqual(w(3));
    expect(navigate(at(w(2)), 'ArrowLeft')).toEqual(w(1));
    expect(navigate(at(w(1)), 'ArrowLeft')).toEqual(w(1));
    expect(navigate(at(w(5)), 'ArrowRight')).toEqual(w(5));
  });

  it('Left/Right do nothing outside the word row', () => {
    expect(navigate(at(s(2)), 'ArrowRight')).toEqual(s(2));
    expect(navigate(at(p(3)), 'ArrowLeft')).toEqual(p(3));
  });

  it('Down walks words → sentences 1–5 → paragraphs 1–4, stopping at the end', () => {
    const seen: Selection[] = [];
    let state = at(w(3), 3);
    for (let i = 0; i < 11; i++) {
      const next = navigate(state, 'ArrowDown');
      seen.push(next);
      state = select(state, next);
    }
    expect(seen).toEqual([s(1), s(2), s(3), s(4), s(5), p(1), p(2), p(3), p(4), p(4), p(4)]);
  });

  it('Up from sentence 1 restores the last word count', () => {
    expect(navigate(at(s(1), 4), 'ArrowUp')).toEqual(w(4));
    expect(navigate(at(p(1), 4), 'ArrowUp')).toEqual(s(5));
  });

  it('Up in the word row stays put', () => {
    expect(navigate(at(w(2), 2), 'ArrowUp')).toEqual(w(2));
  });

  it('starts from 1 word when nothing is selected', () => {
    expect(navigate(at(null), 'ArrowDown')).toEqual(s(1));
    expect(navigate(at(null), 'ArrowRight')).toEqual(w(2));
  });
});

describe('entry', () => {
  it('restores the last selection, or 1 word', () => {
    expect(entry(at(null))).toEqual(FIRST);
    expect(entry(at(null), s(3))).toEqual(s(3));
    expect(entry(at(p(2)))).toEqual(p(2));
  });
});

describe('labels', () => {
  it('names amounts, singular for one', () => {
    expect(amountLabel(w(1))).toBe('1 word');
    expect(amountLabel(s(3))).toBe('3 sentences');
    expect(amountLabel(p(1))).toBe('1 paragraph');
  });

  it('makes two-digit counter tags', () => {
    expect(tagLabel(w(2))).toBe('W 02');
    expect(tagLabel(s(5))).toBe('S 05');
    expect(tagLabel(p(4))).toBe('P 04');
  });
});

describe('helpers', () => {
  it('compares selections by value', () => {
    expect(sameSelection(s(2), s(2))).toBe(true);
    expect(sameSelection(s(2), p(2))).toBe(false);
    expect(sameSelection(null, null)).toBe(true);
    expect(sameSelection(null, s(1))).toBe(false);
  });

  it('recognises navigation keys', () => {
    expect(isNavKey('ArrowUp')).toBe(true);
    expect(isNavKey('Enter')).toBe(false);
  });
});
