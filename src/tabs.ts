/**
 * Text | Data: which panel shows, and when both do (spec/data.md → Switching
 * tabs). Wide viewports show both panels side by side with no switch; smaller
 * ones show one at a time behind an ARIA tab switch.
 */
export const TABS = ['text', 'data'] as const;
export type Tab = (typeof TABS)[number];

/**
 * Both panels fit side by side. Kept in step with components.css (checked by
 * tests/tabs.test.ts). Short landscape (≤ 560 px tall) always uses tabs.
 */
export const WIDE_QUERY = '(min-width: 860px) and (min-height: 561px)';

export const UI_KEY = 'lipsum:ui';
const UI_VERSION = 1;

export const isTab = (value: unknown): value is Tab => TABS.includes(value as Tab);

/** "#data" → 'data'; anything else → null. */
export function tabFromHash(hash: string): Tab | null {
  const value = hash.replace(/^#/, '');
  return isTab(value) ? value : null;
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;
const local = (): Storage | null => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

/** The last-used tab, or null if none was stored (or storage is blocked). */
export function loadTab(storage: Storage | null = local()): Tab | null {
  try {
    const raw = JSON.parse(storage?.getItem(UI_KEY) ?? 'null');
    return raw?.version === UI_VERSION && isTab(raw.tab) ? raw.tab : null;
  } catch {
    return null;
  }
}

export function saveTab(tab: Tab, storage: Storage | null = local()) {
  try {
    storage?.setItem(UI_KEY, JSON.stringify({ version: UI_VERSION, tab }));
  } catch {
    // Blocked storage: the tab just isn't remembered.
  }
}

/** A link's hash wins, then the last-used tab, then Text. */
export const initialTab = (hash: string, stored: Tab | null): Tab =>
  tabFromHash(hash) ?? stored ?? 'text';

/** Arrow/Home/End movement along the tab bar (wraps, like the APG example). */
export function nextTab(current: Tab, key: string): Tab | null {
  const i = TABS.indexOf(current);
  switch (key) {
    case 'ArrowRight':
      return TABS[(i + 1) % TABS.length] ?? null;
    case 'ArrowLeft':
      return TABS[(i - 1 + TABS.length) % TABS.length] ?? null;
    case 'Home':
      return TABS[0];
    case 'End':
      return TABS[TABS.length - 1] ?? null;
    default:
      return null;
  }
}
