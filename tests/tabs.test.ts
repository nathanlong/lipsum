import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  initialTab,
  loadTab,
  nextTab,
  saveTab,
  tabFromHash,
  UI_KEY,
  WIDE_QUERY,
} from '../src/tabs.ts';

const memory = () => {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    store,
  };
};

describe('tabs', () => {
  it('reads the tab from the hash', () => {
    expect(tabFromHash('#data')).toBe('data');
    expect(tabFromHash('#text')).toBe('text');
    expect(tabFromHash('')).toBeNull();
    expect(tabFromHash('#records')).toBeNull();
  });

  it('opens the hash tab, else the last-used one, else Text', () => {
    expect(initialTab('#data', 'text')).toBe('data');
    expect(initialTab('', 'data')).toBe('data');
    expect(initialTab('#nope', null)).toBe('text');
  });

  it('remembers the last-used tab under lipsum:ui', () => {
    const storage = memory();
    expect(loadTab(storage)).toBeNull();
    saveTab('data', storage);
    expect(JSON.parse(storage.store.get(UI_KEY) ?? '')).toEqual({ version: 1, tab: 'data' });
    expect(loadTab(storage)).toBe('data');
  });

  it('ignores bad or foreign stored values, and blocked storage', () => {
    const storage = memory();
    for (const raw of ['nope', '{"version":2,"tab":"data"}', '{"version":1,"tab":"records"}']) {
      storage.setItem(UI_KEY, raw);
      expect(loadTab(storage)).toBeNull();
    }
    const blocked = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
    };
    expect(loadTab(blocked)).toBeNull();
    expect(() => saveTab('data', blocked)).not.toThrow();
  });

  it('moves along the tab bar with arrows (wrapping), Home and End', () => {
    expect(nextTab('text', 'ArrowRight')).toBe('data');
    expect(nextTab('data', 'ArrowRight')).toBe('text');
    expect(nextTab('text', 'ArrowLeft')).toBe('data');
    expect(nextTab('data', 'Home')).toBe('text');
    expect(nextTab('text', 'End')).toBe('data');
    expect(nextTab('text', 'Enter')).toBeNull();
  });

  it('the side-by-side breakpoint in components.css matches WIDE_QUERY', () => {
    const css = readFileSync(new URL('../src/styles/components.css', import.meta.url), 'utf8');
    expect(css).toContain(`@media ${WIDE_QUERY} {`);
  });
});
