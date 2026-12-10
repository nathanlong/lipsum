/**
 * Selection state and keyboard navigation for the key grid. Pure: no DOM.
 * See spec/behavior.md → Keyboard & screen readers.
 */
import type { Unit } from './generator.ts';

/** Keys per group. Fixed for v1; kept in one place so it can become configurable. */
export const COUNTS: Readonly<Record<Unit, number>> = { words: 5, sentences: 5, paragraphs: 4 };
export const UNITS: readonly Unit[] = ['words', 'sentences', 'paragraphs'];

export interface Selection {
  unit: Unit;
  count: number;
}

export interface NavState {
  /** The current selection, or null when nothing is selected. */
  selection: Selection | null;
  /** Last word count, restored when moving back up into the word row. */
  lastWords: number;
}

export const initialState = (): NavState => ({ selection: null, lastWords: 1 });

export const FIRST: Selection = { unit: 'words', count: 1 };
export const LAST: Selection = { unit: 'paragraphs', count: COUNTS.paragraphs };

export const isValid = (s: Selection): boolean =>
  Number.isInteger(s.count) && s.count >= 1 && s.count <= COUNTS[s.unit];

export const sameSelection = (a: Selection | null, b: Selection | null): boolean =>
  a === b || (a !== null && b !== null && a.unit === b.unit && a.count === b.count);

/** Record a selection (from pointer, focus or keys), remembering the word count. */
export function select(state: NavState, selection: Selection | null): NavState {
  if (selection && !isValid(selection)) throw new RangeError('invalid selection');
  return {
    selection,
    lastWords: selection?.unit === 'words' ? selection.count : state.lastWords,
  };
}

/*
 * Rows for Up/Down: the word row (one row), then each sentence key, then each
 * paragraph key. Row 0 is the word row.
 */
const ROWS = 1 + COUNTS.sentences + COUNTS.paragraphs;

function rowOf(s: Selection): number {
  if (s.unit === 'words') return 0;
  if (s.unit === 'sentences') return s.count;
  return COUNTS.sentences + s.count;
}

function atRow(row: number, lastWords: number): Selection {
  if (row <= 0) return { unit: 'words', count: lastWords };
  if (row <= COUNTS.sentences) return { unit: 'sentences', count: row };
  return { unit: 'paragraphs', count: row - COUNTS.sentences };
}

export type NavKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' | 'Home' | 'End';

export const isNavKey = (key: string): key is NavKey =>
  ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key);

/**
 * The selection a navigation key moves to. With nothing selected, any key
 * starts from the entry point (see `entry`). Returns the same selection when
 * the key does nothing (edges, Left/Right outside the word row).
 */
export function navigate(state: NavState, key: NavKey): Selection {
  const current = state.selection ?? entry(state);
  switch (key) {
    case 'Home':
      return FIRST;
    case 'End':
      return LAST;
    case 'ArrowUp':
      return atRow(Math.max(0, rowOf(current) - 1), state.lastWords);
    case 'ArrowDown':
      return atRow(Math.min(ROWS - 1, rowOf(current) + 1), state.lastWords);
    case 'ArrowLeft':
    case 'ArrowRight': {
      if (current.unit !== 'words') return current;
      const step = key === 'ArrowLeft' ? -1 : 1;
      return { unit: 'words', count: clamp(current.count + step, 1, COUNTS.words) };
    }
  }
}

/** Where focus lands when entering the grid: the last selection, or 1 word. */
export const entry = (state: NavState, last: Selection | null = state.selection): Selection =>
  last ?? FIRST;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/* ── Labels ─────────────────────────────────────────────────────────────── */

const SINGULAR: Record<Unit, string> = {
  words: 'word',
  sentences: 'sentence',
  paragraphs: 'paragraph',
};

/** "1 word", "3 sentences". Also each option's accessible name. */
export const amountLabel = ({ unit, count }: Selection): string =>
  `${count} ${count === 1 ? SINGULAR[unit] : unit}`;

/** The display's counter tag: "W 02", "S 03", "P 04". */
export const tagLabel = ({ unit, count }: Selection): string =>
  `${unit[0]?.toUpperCase()} ${String(count).padStart(2, '0')}`;
