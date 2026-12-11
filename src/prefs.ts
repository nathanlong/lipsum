/**
 * Preferences: defaults, validation and storage (spec/behavior.md → Preferences).
 * Validation is pure; storage is wrapped so a blocked localStorage only means
 * preferences aren't persisted.
 */

export const STORAGE_KEY = 'lipsum:prefs';
export const VERSION = 1;

export const THEMES = ['system', 'silver', 'graphite'] as const;
export const ACCENTS = ['orange', 'navy', 'ochre'] as const;
export type ThemePref = (typeof THEMES)[number];
export type AccentPref = (typeof ACCENTS)[number];
/** lorem plus the secret firmwares, in SW1's order (spec/extras.md). */
export const FIRMWARE_PREFS = ['lorem', 'service', 'quest', 'hacker', 'painter'] as const;
export type FirmwarePref = (typeof FIRMWARE_PREFS)[number];

export interface Prefs {
  startWithLorem: boolean;
  htmlParagraphs: boolean;
  theme: ThemePref;
  accent: AccentPref;
  sounds: boolean;
  /** The secret firmwares, unlocked by the first press of SW1 (spec/extras.md). */
  unlocked: boolean;
  /** Always lorem while locked. */
  firmware: FirmwarePref;
}

export const DEFAULTS: Readonly<Prefs> = Object.freeze({
  startWithLorem: false,
  htmlParagraphs: false,
  theme: 'system',
  accent: 'orange',
  sounds: true,
  unlocked: false,
  firmware: 'lorem',
});

/** Page background per forced theme: the browser chrome color (theme-color). */
export const THEME_COLORS: Readonly<Record<Exclude<ThemePref, 'system'>, string>> = {
  silver: '#e4e4e1',
  graphite: '#161616',
};

const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === 'string' && (list as readonly string[]).includes(value);

/**
 * Turn anything (parsed JSON, garbage, null) into valid preferences. Each
 * field is checked on its own, so one bad value doesn't reset the rest.
 */
export function validate(raw: unknown): Prefs {
  if (typeof raw !== 'object' || raw === null) return { ...DEFAULTS };
  const r = raw as Record<string, unknown>;
  if (r.version !== VERSION) return { ...DEFAULTS };
  const bool = (key: keyof Prefs) =>
    typeof r[key] === 'boolean' ? (r[key] as boolean) : (DEFAULTS[key] as boolean);
  const unlocked = r.unlocked === true;
  return {
    startWithLorem: bool('startWithLorem'),
    htmlParagraphs: bool('htmlParagraphs'),
    theme: isOneOf(THEMES, r.theme) ? r.theme : DEFAULTS.theme,
    accent: isOneOf(ACCENTS, r.accent) ? r.accent : DEFAULTS.accent,
    sounds: bool('sounds'),
    unlocked,
    // A secret firmware only counts once unlocked.
    firmware: unlocked && isOneOf(FIRMWARE_PREFS, r.firmware) ? r.firmware : 'lorem',
  };
}

export const serialize = (prefs: Prefs): string => JSON.stringify({ version: VERSION, ...prefs });

/** Minimal storage interface, so tests can pass a fake. */
export type PrefsStorage = Pick<Storage, 'getItem' | 'setItem'>;

const defaultStorage = (): PrefsStorage | null => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // Accessing localStorage itself can throw when blocked.
  }
};

export function loadPrefs(storage: PrefsStorage | null = defaultStorage()): Prefs {
  try {
    const text = storage?.getItem(STORAGE_KEY);
    return validate(text ? JSON.parse(text) : null);
  } catch {
    return { ...DEFAULTS };
  }
}

/** Returns false when the preferences couldn't be stored. */
export function savePrefs(prefs: Prefs, storage: PrefsStorage | null = defaultStorage()): boolean {
  try {
    if (!storage) return false;
    storage.setItem(STORAGE_KEY, serialize(prefs));
    return true;
  } catch {
    return false;
  }
}
