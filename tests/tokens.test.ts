import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast, type Rgb } from '../src/bench/contrast.ts';
import { ACCENTS, type Accent, PAIRS, THEMES, type Theme } from '../src/bench/pairs.ts';

/**
 * Reads the real tokens.css and checks every pair in spec/design.md's
 * contrast table, for both themes and every accent. A token change that
 * breaks WCAG fails CI.
 */
// Normalize quotes so formatter changes can't break the block lookups below.
const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8').replaceAll(
  '"',
  "'",
);

type Tokens = Map<string, string>;

/** Custom-property declarations in the block that starts with `opening`. */
function block(opening: string): Tokens {
  const start = css.indexOf(opening);
  if (start < 0) throw new Error(`no block starting ${JSON.stringify(opening)}`);
  const body = css.slice(start, css.indexOf('}', start));
  const tokens: Tokens = new Map();
  for (const m of body.matchAll(/(--[\w-]+):\s*([^;]+);/g))
    tokens.set(m[1] as string, m[2] as string);
  return tokens;
}

const root = block(':root {\n  /* Surfaces */');
const accents: Record<Accent, Tokens> = {
  orange: new Map(),
  navy: block("[data-accent='navy'] {"),
  ochre: block("[data-accent='ochre'] {"),
};

function hex(value: string): Rgb {
  const m = value.trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) throw new Error(`expected #rrggbb, got ${value}`);
  const n = Number.parseInt(m[1] as string, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function resolve(name: string, theme: Theme, accent: Accent, seen = new Set<string>()): Rgb {
  if (seen.has(name)) throw new Error(`cycle at ${name}`);
  seen.add(name);
  const raw = accents[accent].get(name) ?? root.get(name);
  if (!raw) throw new Error(`undefined token ${name}`);
  const ref = raw.match(/^var\((--[\w-]+)\)$/);
  if (ref) return resolve(ref[1] as string, theme, accent, seen);
  const ld = raw.match(/^light-dark\(\s*([^,]+),\s*([^)]+)\)$/);
  if (ld) return hex((theme === 'silver' ? ld[1] : ld[2]) as string);
  return hex(raw);
}

describe('design token contrast (spec/design.md)', () => {
  for (const theme of THEMES) {
    for (const pair of PAIRS) {
      const accentsToCheck = pair.accent ? ACCENTS : (['orange'] as const);
      for (const accent of accentsToCheck) {
        const name = `${theme}${pair.accent ? ` / ${accent}` : ''}: ${pair.label} ≥ ${pair.min}:1`;
        it(name, () => {
          const ratio = contrast(resolve(pair.fg, theme, accent), resolve(pair.bg, theme, accent));
          expect(ratio).toBeGreaterThanOrEqual(pair.min);
        });
      }
    }
  }
});
