import { describe, expect, it } from 'vitest';
import { CANONICAL_SENTENCE, CANONICAL_WORDS, WORDS } from '../src/corpus.ts';
import {
  type GenerateOptions,
  generate,
  PARAGRAPH_SENTENCES,
  SENTENCE_WORDS,
  type Unit,
} from '../src/generator.ts';
import { seeded } from '../src/rng.ts';

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);
const VOCAB = new Set(WORDS);
const OPTION_SETS: GenerateOptions[] = [
  { startWithLorem: false, htmlParagraphs: false },
  { startWithLorem: true, htmlParagraphs: false },
  { startWithLorem: false, htmlParagraphs: true },
  { startWithLorem: true, htmlParagraphs: true },
];

/** Split running text into sentences ("… elit. Sed …" → two). */
const splitSentences = (text: string) => text.split(/(?<=\.) /);
const wordsOf = (sentence: string) => sentence.replace(/[.,]/g, '').split(' ');

function expectValidSentence(sentence: string) {
  expect(sentence).toMatch(/^[A-Z][a-z]*(,? [a-z]+)*\.$/);
  const ws = wordsOf(sentence);
  expect(ws.length).toBeGreaterThanOrEqual(SENTENCE_WORDS.min);
  expect(ws.length).toBeLessThanOrEqual(SENTENCE_WORDS.max);
  // At most one comma, never after the first word or the last two.
  const commas = [...sentence.matchAll(/,/g)];
  expect(commas.length).toBeLessThanOrEqual(1);
  if (commas.length === 1) {
    const before = sentence.slice(0, commas[0]?.index).split(' ').length;
    expect(before).toBeGreaterThanOrEqual(2);
    expect(ws.length - before).toBeGreaterThanOrEqual(2);
  }
}

describe('corpus', () => {
  it('has a unique, lowercase, 60–100 word vocabulary', () => {
    expect(WORDS.length).toBeGreaterThanOrEqual(60);
    expect(WORDS.length).toBeLessThanOrEqual(100);
    expect(VOCAB.size).toBe(WORDS.length);
    for (const w of WORDS) expect(w).toMatch(/^[a-z]+$/);
  });

  it('derives the canonical words from the canonical sentence', () => {
    expect(CANONICAL_WORDS).toEqual([
      'lorem',
      'ipsum',
      'dolor',
      'sit',
      'amet',
      'consectetur',
      'adipiscing',
      'elit',
    ]);
  });
});

describe('words', () => {
  it.each([1, 2, 3, 4, 5, 12])('returns exactly %i Title Case words, no punctuation', (count) => {
    for (const seed of SEEDS) {
      const text = generate('words', count, {}, seeded(seed));
      const ws = text.split(' ');
      expect(ws).toHaveLength(count);
      for (const w of ws) {
        expect(w).toMatch(/^[A-Z][a-z]*$/);
        expect(VOCAB.has(w.toLowerCase())).toBe(true);
      }
    }
  });

  it('never repeats a word back to back', () => {
    for (const seed of SEEDS) {
      const ws = generate('words', 12, {}, seeded(seed)).split(' ');
      ws.slice(1).forEach((w, i) => {
        expect(w).not.toBe(ws[i]);
      });
    }
  });

  it.each([
    [1, 'Lorem'],
    [2, 'Lorem Ipsum'],
    [3, 'Lorem Ipsum Dolor'],
    [4, 'Lorem Ipsum Dolor Sit'],
    [5, 'Lorem Ipsum Dolor Sit Amet'],
    [8, 'Lorem Ipsum Dolor Sit Amet Consectetur Adipiscing Elit'],
  ])('with startWithLorem, %i words → "%s"', (count, expected) => {
    expect(generate('words', count, { startWithLorem: true }, seeded(1))).toBe(expected);
  });

  it('continues with random words past the canonical eight', () => {
    const ws = generate('words', 11, { startWithLorem: true }, seeded(7)).split(' ');
    expect(ws).toHaveLength(11);
    expect(ws.slice(0, 8).join(' ')).toBe('Lorem Ipsum Dolor Sit Amet Consectetur Adipiscing Elit');
  });

  it('ignores htmlParagraphs', () => {
    const plain = generate('words', 5, {}, seeded(3));
    expect(generate('words', 5, { htmlParagraphs: true }, seeded(3))).toBe(plain);
  });
});

describe('sentences', () => {
  it.each([1, 2, 3, 4, 5])('returns exactly %i well-formed sentences', (count) => {
    for (const seed of SEEDS) {
      const parts = splitSentences(generate('sentences', count, {}, seeded(seed)));
      expect(parts).toHaveLength(count);
      parts.forEach(expectValidSentence);
    }
  });

  it('adds a comma to roughly one sentence in four', () => {
    const parts = SEEDS.flatMap((seed) =>
      splitSentences(generate('sentences', 5, {}, seeded(seed))),
    );
    const share = parts.filter((s) => s.includes(',')).length / parts.length;
    expect(share).toBeGreaterThan(0.18);
    expect(share).toBeLessThan(0.32);
  });

  it.each([1, 3, 5])('with startWithLorem, %i sentences start with the canonical one', (count) => {
    for (const seed of SEEDS.slice(0, 20)) {
      const text = generate('sentences', count, { startWithLorem: true }, seeded(seed));
      const parts = splitSentences(text);
      expect(parts).toHaveLength(count);
      expect(parts[0]).toBe(CANONICAL_SENTENCE);
      parts.slice(1).forEach(expectValidSentence);
    }
  });
});

describe('paragraphs', () => {
  it.each([1, 2, 3, 4])('returns exactly %i paragraphs of 4–7 sentences', (count) => {
    for (const seed of SEEDS) {
      const paragraphs = generate('paragraphs', count, {}, seeded(seed)).split('\n\n');
      expect(paragraphs).toHaveLength(count);
      for (const p of paragraphs) {
        const parts = splitSentences(p);
        expect(parts.length).toBeGreaterThanOrEqual(PARAGRAPH_SENTENCES.min);
        expect(parts.length).toBeLessThanOrEqual(PARAGRAPH_SENTENCES.max);
        parts.forEach(expectValidSentence);
      }
    }
  });

  it('with startWithLorem, only the first paragraph starts with the canonical sentence', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      const [first, ...rest] = generate(
        'paragraphs',
        4,
        { startWithLorem: true },
        seeded(seed),
      ).split('\n\n');
      expect(first?.startsWith(`${CANONICAL_SENTENCE} `)).toBe(true);
      const firstCount = splitSentences(first ?? '').length;
      expect(firstCount).toBeGreaterThanOrEqual(PARAGRAPH_SENTENCES.min);
      expect(firstCount).toBeLessThanOrEqual(PARAGRAPH_SENTENCES.max);
      for (const p of rest) expect(p.startsWith(CANONICAL_SENTENCE)).toBe(false);
    }
  });

  it.each([1, 4])('with htmlParagraphs, wraps %i paragraphs in <p> lines', (count) => {
    for (const seed of SEEDS.slice(0, 20)) {
      const plain = generate('paragraphs', count, {}, seeded(seed)).split('\n\n');
      const html = generate('paragraphs', count, { htmlParagraphs: true }, seeded(seed));
      expect(html.split('\n')).toEqual(plain.map((p) => `<p>${p}</p>`));
    }
  });

  it('combines startWithLorem and htmlParagraphs', () => {
    const html = generate(
      'paragraphs',
      2,
      { startWithLorem: true, htmlParagraphs: true },
      seeded(9),
    );
    const lines = html.split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]?.startsWith(`<p>${CANONICAL_SENTENCE} `)).toBe(true);
    for (const line of lines) expect(line).toMatch(/^<p>[^<>]+<\/p>$/);
  });
});

describe('generate', () => {
  const units: Unit[] = ['words', 'sentences', 'paragraphs'];

  it.each(units)('is deterministic for a given seed (%s, every option set)', (unit) => {
    for (const options of OPTION_SETS) {
      expect(generate(unit, 3, options, seeded(42))).toBe(generate(unit, 3, options, seeded(42)));
    }
  });

  it.each(units)('produces different text for different seeds (%s)', (unit) => {
    const outputs = new Set(SEEDS.slice(0, 20).map((s) => generate(unit, 3, {}, seeded(s))));
    expect(outputs.size).toBeGreaterThan(15);
  });

  it('defaults to Math.random and no options', () => {
    expect(generate('words', 3).split(' ')).toHaveLength(3);
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])('rejects count %s', (count) => {
    expect(() => generate('words', count)).toThrow(RangeError);
  });
});
