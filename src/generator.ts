import { CANONICAL_SENTENCE, CANONICAL_WORDS, WORDS } from './corpus.ts';
import { type Firmware, firmwareText } from './firmware/engine.ts';
import { pick, type Rng, randInt } from './rng.ts';

export type Unit = 'words' | 'sentences' | 'paragraphs';

export interface GenerateOptions {
  /** Begin with "Lorem ipsum dolor sit amet, consectetur adipiscing elit." */
  startWithLorem?: boolean;
  /** Paragraphs only: wrap each in <p>…</p> (joined by single newlines). */
  htmlParagraphs?: boolean;
  /**
   * A loaded secret firmware (spec/extras.md): themed text instead of lorem.
   * The object itself, since its content is a lazy chunk this module can't import.
   */
  firmware?: Firmware;
}

/** Inclusive length ranges, from spec/behavior.md → Text generation. */
export const SENTENCE_WORDS = { min: 6, max: 14 } as const;
export const PARAGRAPH_SENTENCES = { min: 4, max: 7 } as const;
/** Chance that a sentence gets one comma after a word in its middle. */
export const COMMA_CHANCE = 0.25;

/**
 * Generate placeholder text. Pure: all randomness comes from `rng`.
 *
 * - words: `count` words in Title Case, no punctuation.
 * - sentences: `count` sentences, joined by single spaces.
 * - paragraphs: `count` paragraphs, joined by blank lines (or `<p>` lines).
 */
export function generate(
  unit: Unit,
  count: number,
  options: GenerateOptions = {},
  rng: Rng = Math.random,
): string {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError(`count must be a positive integer, got ${count}`);
  }
  const { startWithLorem = false, htmlParagraphs = false, firmware } = options;
  // "Start with Lorem ipsum" is lorem's alone.
  if (firmware) return firmwareText(firmware, unit, count, { htmlParagraphs }, rng);

  switch (unit) {
    case 'words':
      return words(count, startWithLorem, rng).map(capitalize).join(' ');
    case 'sentences':
      return sentences(count, startWithLorem, rng).join(' ');
    case 'paragraphs': {
      const paragraphs = Array.from({ length: count }, (_, i) =>
        paragraph(startWithLorem && i === 0, rng),
      );
      return htmlParagraphs
        ? paragraphs.map((p) => `<p>${p}</p>`).join('\n')
        : paragraphs.join('\n\n');
    }
    default:
      throw new RangeError(`unknown unit: ${unit satisfies never}`);
  }
}

/** `count` lowercase words; canonical ones first if requested. */
function words(count: number, startWithLorem: boolean, rng: Rng): string[] {
  const out = startWithLorem ? CANONICAL_WORDS.slice(0, count) : [];
  while (out.length < count) out.push(nextWord(rng, out.at(-1)));
  return out;
}

/** A random word that differs from the previous one (no "et et"). */
function nextWord(rng: Rng, previous: string | undefined): string {
  let word = pick(rng, WORDS);
  while (word === previous) word = pick(rng, WORDS);
  return word;
}

function sentences(count: number, startWithLorem: boolean, rng: Rng): string[] {
  const out = startWithLorem ? [CANONICAL_SENTENCE] : [];
  while (out.length < count) out.push(sentence(rng));
  return out.slice(0, count);
}

function sentence(rng: Rng): string {
  const length = randInt(rng, SENTENCE_WORDS.min, SENTENCE_WORDS.max);
  const ws = words(length, false, rng);
  if (rng() < COMMA_CHANCE) {
    // After a word in the middle: not after the first word, nor after either of the last two.
    const at = randInt(rng, 1, length - 3);
    ws[at] += ',';
  }
  return `${capitalize(ws.join(' '))}.`;
}

function paragraph(startWithLorem: boolean, rng: Rng): string {
  const length = randInt(rng, PARAGRAPH_SENTENCES.min, PARAGRAPH_SENTENCES.max);
  return sentences(length, startWithLorem, rng).join(' ');
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
