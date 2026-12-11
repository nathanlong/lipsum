/**
 * Themed placeholder text for the secret firmwares (spec/extras.md → Generation).
 *
 * Each firmware is a set of sentence templates whose `{slot}`s are filled
 * from themed word lists: flavored nonsense that still reads as sentences.
 * "Salad with rules" is the fallback strategy, built from the same lists.
 *
 * Pure and synchronous, with the RNG injected. The engine is small and lives
 * in the main bundle; the firmwares' content is the lazy chunk (index.ts).
 */
import type { FirmwarePref } from '../prefs.ts';
import { pick, type Rng, randInt } from '../rng.ts';

export type FirmwareId = Exclude<FirmwarePref, 'lorem'>;

export interface Firmware<S extends string = string> {
  id: FirmwareId;
  /** Lowercase, as printed on its preferences tile. */
  label: string;
  /** 'salad' is the fallback (spec/extras.md → Fallback). */
  strategy: 'templates' | 'salad';
  /** At least 24. `{slot}` or `{a slot}` (with "a"/"an"); anything else is literal. */
  templates: readonly string[];
  /** Each at least 12 items, written in the exact form the slot needs. */
  slots: Readonly<Record<S, readonly string[]>>;
  /** Slots holding proper nouns (the salad fallback puts one in every sentence). */
  proper: readonly S[];
  /** "a" or "an" for every ambiguous item used with `{a …}` (see articleFor). */
  articles: Readonly<Record<string, 'a' | 'an'>>;
  /** Extra single words for the word keys. */
  extraWords?: readonly string[];
  /**
   * Its own range for a filled template, when its voice needs longer
   * sentences than TEMPLATE_WORDS (quest's descriptive names and relics).
   */
  templateWords?: { readonly min: number; readonly max: number };
}

export type FirmwareUnit = 'words' | 'sentences' | 'paragraphs';

/** Inclusive word counts for a filled template (lorem's are 6–14). */
export const TEMPLATE_WORDS = { min: 6, max: 16 } as const;
/** Salad sentences follow lorem's lengths. */
export const SALAD_WORDS = { min: 6, max: 14 } as const;
export const SALAD_COMMA_CHANCE = 0.25;
const PARAGRAPH = { min: 4, max: 7 } as const;

/** `{slot}` or `{a slot}`. */
export const SLOT = /\{(a )?([a-z]+)\}/g;

const wordCount = (text: string) => text.split(' ').length;
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * "a" or "an" for an item. The firmware's table decides ambiguous items
 * ("hour", "unit", "SSL"); otherwise, "an" before a vowel letter.
 */
export function articleFor(item: string, articles: Firmware['articles']): 'a' | 'an' {
  return articles[item] ?? (/^[aeiou]/i.test(item) ? 'an' : 'a');
}

/**
 * Whether the letter rule can't be trusted for this item, so it must be in
 * the firmware's article table: h, u, eu, one, or an uppercase abbreviation.
 */
export const articleIsAmbiguous = (item: string) =>
  /^(h|u|eu|one)/i.test(item) || /^[A-Z]{2}/.test(item);

/** Every single-word item of the firmware, plus its extra words, without duplicates. */
export function wordList(firmware: Firmware): string[] {
  const all = [
    ...Object.values<readonly string[]>(firmware.slots).flat(),
    ...(firmware.extraWords ?? []),
  ];
  return [...new Set(all.filter((w) => !w.includes(' ')))];
}

/** Draw `count` distinct items (a partial Fisher–Yates shuffle). */
function draw<T>(rng: Rng, items: readonly T[], count: number): T[] {
  const pool = [...items];
  const n = Math.min(count, pool.length);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(rng() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j] as T, pool[i] as T];
  }
  return pool.slice(0, n);
}

/**
 * Templates in random order, each used once before any repeats. When it
 * refills, templates already used in the current paragraph go to the back,
 * so a paragraph never repeats a shape, even across a refill.
 */
export class TemplateBag {
  private queue: string[] = [];
  private readonly templates: readonly string[];
  private readonly rng: Rng;

  constructor(templates: readonly string[], rng: Rng) {
    this.templates = templates;
    this.rng = rng;
  }

  next(usedInParagraph: ReadonlySet<string>): string {
    if (this.queue.length === 0) {
      const shuffled = draw(this.rng, this.templates, this.templates.length);
      this.queue = [
        ...shuffled.filter((t) => !usedInParagraph.has(t)),
        ...shuffled.filter((t) => usedInParagraph.has(t)),
      ];
    }
    return this.queue.shift() as string;
  }
}

/** Fill one template. No slot item repeats within the sentence. */
export function fillTemplate(firmware: Firmware, template: string, rng: Rng): string {
  const used = new Set<string>();
  const filled = template.replace(SLOT, (_, article: string | undefined, slot: string) => {
    const items = (firmware.slots as Record<string, readonly string[]>)[slot];
    if (!items) throw new Error(`${firmware.id}: unknown slot {${slot}}`);
    const fresh = items.filter((item) => !used.has(item));
    const item = pick(rng, fresh.length > 0 ? fresh : items);
    used.add(item);
    return article ? `${articleFor(item, firmware.articles)} ${item}` : item;
  });
  const sentence = capitalize(filled);
  return /[.!?]$/.test(sentence) ? sentence : `${sentence}.`;
}

/**
 * The fallback: 6–14 words of themed items, at least one proper noun (if the
 * firmware has any), no repeated item, an occasional comma.
 */
export function saladSentence(firmware: Firmware, rng: Rng): string {
  const slots = firmware.slots as Record<string, readonly string[]>;
  const all = [...new Set(Object.values(slots).flat())];
  const properItems = firmware.proper.flatMap((slot) => slots[slot] ?? []);
  const target = randInt(rng, SALAD_WORDS.min, SALAD_WORDS.max);
  const items: string[] = [];
  let words = 0;
  if (properItems.length > 0) {
    const proper = pick(rng, properItems);
    items.push(proper);
    words += wordCount(proper);
  }
  for (const item of draw(rng, all, all.length)) {
    if (words >= target) break;
    if (items.includes(item) || words + wordCount(item) > SALAD_WORDS.max) continue;
    items.push(item);
    words += wordCount(item);
  }
  // The proper noun goes anywhere, not always first.
  if (properItems.length > 0 && items.length > 1) {
    const [proper] = items.splice(0, 1);
    items.splice(randInt(rng, 0, items.length), 0, proper as string);
  }
  if (items.length >= 4 && rng() < SALAD_COMMA_CHANCE) {
    const at = randInt(rng, 1, items.length - 3);
    items[at] += ',';
  }
  return `${capitalize(items.join(' '))}.`;
}

/** Themed text: words, sentences or paragraphs, like lorem's generate(). */
export function firmwareText(
  firmware: Firmware,
  unit: FirmwareUnit,
  count: number,
  options: { htmlParagraphs?: boolean },
  rng: Rng,
): string {
  if (unit === 'words') {
    return draw(rng, wordList(firmware), count).map(capitalize).join(' ');
  }
  const bag = new TemplateBag(firmware.templates, rng);
  const paragraph = (length: number) => {
    const used = new Set<string>();
    return Array.from({ length }, () => {
      if (firmware.strategy === 'salad') return saladSentence(firmware, rng);
      const template = bag.next(used);
      used.add(template);
      return fillTemplate(firmware, template, rng);
    }).join(' ');
  };
  if (unit === 'sentences') return paragraph(count);
  const paragraphs = Array.from({ length: count }, () =>
    paragraph(randInt(rng, PARAGRAPH.min, PARAGRAPH.max)),
  );
  return options.htmlParagraphs
    ? paragraphs.map((p) => `<p>${p}</p>`).join('\n')
    : paragraphs.join('\n\n');
}
