import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ACCENTS,
  DEFAULTS,
  loadPrefs,
  type Prefs,
  type PrefsStorage,
  STORAGE_KEY,
  savePrefs,
  serialize,
  THEME_COLORS,
  THEMES,
  validate,
} from '../src/prefs.ts';

const memory = (initial: Record<string, string> = {}): PrefsStorage & { data: typeof initial } => {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => {
      data[k] = v;
    },
  };
};

const custom: Prefs = {
  startWithLorem: false,
  htmlParagraphs: true,
  theme: 'graphite',
  accent: 'navy',
  sounds: false,
  unlocked: true,
  firmware: 'quest',
};

describe('defaults', () => {
  it('match the spec', () => {
    expect(DEFAULTS).toEqual({
      startWithLorem: false,
      htmlParagraphs: false,
      theme: 'system',
      accent: 'orange',
      sounds: true,
      unlocked: false,
      firmware: 'lorem',
    });
  });
});

describe('validate', () => {
  it('falls back to defaults for missing or garbage data', () => {
    for (const raw of [null, undefined, 42, 'x', [], {}]) expect(validate(raw)).toEqual(DEFAULTS);
  });

  it('requires the current version', () => {
    expect(validate({ ...custom, version: 2 })).toEqual(DEFAULTS);
    expect(validate({ ...custom })).toEqual(DEFAULTS);
  });

  it('keeps valid fields and replaces invalid ones individually', () => {
    expect(
      validate({ version: 1, ...custom, theme: 'neon', sounds: 'yes', accent: 'ochre' }),
    ).toEqual({ ...custom, theme: 'system', sounds: true, accent: 'ochre' });
  });

  it('loads v1 data saved before the secret firmwares existed', () => {
    const { unlocked: _u, firmware: _f, ...old } = custom;
    expect(validate({ version: 1, ...old })).toEqual({
      ...old,
      unlocked: false,
      firmware: 'lorem',
    });
  });

  it('replaces an invalid unlock or firmware', () => {
    expect(validate({ version: 1, ...custom, firmware: 'pirate' }).firmware).toBe('lorem');
    expect(validate({ version: 1, ...custom, unlocked: 'yes' }).unlocked).toBe(false);
  });

  it('ignores a secret firmware while locked (spec/extras.md → Prefs storage)', () => {
    expect(validate({ version: 1, ...custom, unlocked: false }).firmware).toBe('lorem');
    const { unlocked: _u, ...noUnlock } = custom;
    expect(validate({ version: 1, ...noUnlock }).firmware).toBe('lorem');
    expect(validate({ version: 1, ...custom }).firmware).toBe('quest');
  });

  it('drops unknown fields', () => {
    expect(validate({ version: 1, ...custom, extra: true })).toEqual(custom);
  });
});

describe('storage', () => {
  it('round-trips through serialize', () => {
    const store = memory();
    expect(savePrefs(custom, store)).toBe(true);
    expect(JSON.parse(store.data[STORAGE_KEY] ?? '')).toEqual({ version: 1, ...custom });
    expect(loadPrefs(store)).toEqual(custom);
  });

  it('survives corrupt JSON and blocked storage', () => {
    expect(loadPrefs(memory({ [STORAGE_KEY]: '{nope' }))).toEqual(DEFAULTS);
    expect(loadPrefs(null)).toEqual(DEFAULTS);
    const throwing: PrefsStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadPrefs(throwing)).toEqual(DEFAULTS);
    expect(savePrefs(custom, throwing)).toBe(false);
    expect(savePrefs(custom, null)).toBe(false);
  });

  it('serializes with the version first', () => {
    expect(serialize(DEFAULTS).startsWith('{"version":1,')).toBe(true);
  });
});

describe('pre-paint script in index.html', () => {
  // The inline script applies theme and accent before first paint, so it
  // can't import prefs.ts. Keep its copies of the lists in sync.
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? '';

  it('exists in <head>, before any stylesheet or module', () => {
    const head = html.slice(0, html.indexOf('</head>'));
    expect(head).toContain(script);
    expect(script.length).toBeGreaterThan(0);
  });

  it('uses the same storage key, version, themes, accents and colors', () => {
    expect(script).toContain(`'${STORAGE_KEY}'`);
    expect(script).toContain(`p?.version !== ${1}`);
    for (const t of THEMES.filter((t) => t !== 'system')) expect(script).toContain(`'${t}'`);
    for (const a of ACCENTS) expect(script).toContain(`'${a}'`);
    for (const c of Object.values(THEME_COLORS)) expect(script).toContain(`'${c}'`);
    for (const c of Object.values(THEME_COLORS)) expect(html).toContain(`content="${c}"`);
  });
});
