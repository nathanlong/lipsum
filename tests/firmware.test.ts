import { describe, expect, it } from 'vitest';
import {
  articleFor,
  articleIsAmbiguous,
  type Firmware,
  fillTemplate,
  firmwareText,
  SALAD_WORDS,
  SLOT,
  saladSentence,
  TEMPLATE_WORDS,
  TemplateBag,
  wordList,
} from '../src/firmware/engine.ts';
import { DATA_VOICES, FIRMWARES } from '../src/firmware/index.ts';
import { generate, PARAGRAPH_SENTENCES } from '../src/generator.ts';
import { FIRMWARE_PREFS } from '../src/prefs.ts';
import { seeded } from '../src/rng.ts';

const ALL = Object.values(FIRMWARES);
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const slotsOf = (fw: Firmware) => fw.slots as Record<string, readonly string[]>;
const itemsOf = (fw: Firmware) => Object.values(slotsOf(fw)).flat();
/** Words in running text: tokens with a letter or digit (a lone ";" isn't a word). */
const countWords = (text: string) => text.split(/\s+/).filter((t) => /[a-z0-9]/i.test(t)).length;

/** Fewest and most words a template can produce, given its slots' shortest and longest items. */
function bounds(fw: Firmware, template: string) {
  let min = countWords(template.replace(SLOT, ' '));
  let max = min;
  for (const [, article, slot] of template.matchAll(SLOT)) {
    const lengths = (slotsOf(fw)[slot as string] ?? []).map((i) => i.split(' ').length);
    min += Math.min(...lengths) + (article ? 1 : 0);
    max += Math.max(...lengths) + (article ? 1 : 0);
  }
  return { min, max };
}

/**
 * Proper nouns tied to the sources the firmwares evoke: characters, places,
 * factions, titles and names coined for that property alone. Ordinary words
 * the sources also use (grace, hollow, rune, undead, witch-king) are fine.
 */
const DENYLIST = [
  // Tolkien
  /\bfrodo\b/i,
  /\bbilbo\b/i,
  /\bgandalf\b/i,
  /\bmithrandir\b/i,
  /\bsaruman\b/i,
  /\bsauron\b/i,
  /\baragorn\b/i,
  /\blegolas\b/i,
  /\bgimli\b/i,
  /\bhobbits?\b/i,
  /\bbalrogs?\b/i,
  /\bnazg[uû]l\b/i,
  /\bpalant[ií]r/i,
  /\bsilmaril/i,
  /\bvalar\b/i,
  /middle.earth/i,
  /\bmordor\b/i,
  /\bgondor\b/i,
  /\brohan\b/i,
  /\brivendell\b/i,
  /\bl[oó]rien\b/i,
  /\bisengard\b/i,
  /\bn[uú]menor/i,
  /\bthe shire\b/i,
  /\bthe one ring\b/i,
  /fellowship of the ring/i,
  // Souls games
  /\belden (ring|lord)\b/i,
  /\berdtree\b/i,
  /lands between/i,
  /great runes?\b/i,
  /golden order/i,
  /\bshardbearers?\b/i,
  /\bestus\b/i,
  /ashen one/i,
  /lord of cinder/i,
  /frenzied flame/i,
  /scarlet rot/i,
  /\bmarika\b/i,
  /\bradahn\b/i,
  /\bmalenia\b/i,
  /\branni\b/i,
  /\bgodrick\b/i,
  /\bgwyn\b/i,
  /\blordran\b/i,
  /anor londo/i,
  /\bfirelink\b/i,
  // Fictional companies (the hacker data voice's outfits stay clear of them)
  /\bcyberdyne\b/i,
  /\btyrell\b/i,
  /\bencom\b/i,
  /\binitech\b/i,
  /\bhooli\b/i,
  /\bellingson\b/i,
  /\bweyland\b/i,
  /\be corp\b/i,
  // Painter and hacker
  /\bbob ross\b/i,
  /joy of painting/i,
  /zero cool/i,
  /acid burn/i,
];

describe('the firmware list', () => {
  it('has every secret firmware from prefs, in SW1 order', () => {
    expect(['lorem', ...Object.keys(FIRMWARES)]).toEqual([...FIRMWARE_PREFS]);
    for (const [id, fw] of Object.entries(FIRMWARES)) {
      expect(fw.id).toBe(id);
      expect(fw.label).toBe(id);
    }
  });
});

describe.each(ALL.map((fw) => [fw.id, fw] as const))('%s content', (_, fw) => {
  it('is big enough (spec/extras.md → Generation)', () => {
    expect(fw.templates.length).toBeGreaterThanOrEqual(24);
    for (const items of Object.values(slotsOf(fw))) expect(items.length).toBeGreaterThanOrEqual(12);
    expect(wordList(fw).length).toBeGreaterThanOrEqual(60);
  });

  it('has no duplicates', () => {
    expect(new Set(fw.templates).size).toBe(fw.templates.length);
    for (const items of Object.values(slotsOf(fw))) expect(new Set(items).size).toBe(items.length);
  });

  it('is plain ASCII with no stray whitespace', () => {
    for (const text of [...fw.templates, ...itemsOf(fw), ...(fw.extraWords ?? [])]) {
      expect(text).toMatch(/^[\x20-\x7e]+$/);
      expect(text).toBe(text.trim());
      expect(text).not.toMatch(/ {2}/);
    }
    for (const word of fw.extraWords ?? []) expect(word).not.toContain(' ');
  });

  it('templates only use existing slots, and every slot is used', () => {
    const used = new Set<string>();
    for (const template of fw.templates) {
      for (const [, , slot] of template.matchAll(SLOT)) {
        expect(slotsOf(fw), `${template}`).toHaveProperty(slot as string);
        used.add(slot as string);
      }
      // Only the two slot forms: no other braces.
      expect(template.replace(SLOT, '')).not.toMatch(/[{}]/);
      // A literal "a"/"an" before a slot can't agree with every item: use {a slot}.
      expect(template).not.toMatch(/\ban? \{/i);
    }
    expect([...used].sort()).toEqual(Object.keys(slotsOf(fw)).sort());
    for (const slot of fw.proper) expect(used).toContain(slot);
  });

  // 6–16 words, unless the firmware sets its own range (quest: 6–22).
  const range = fw.templateWords ?? TEMPLATE_WORDS;

  it('every template stays in its word range with the shortest and longest items', () => {
    for (const template of fw.templates) {
      const { min, max } = bounds(fw, template);
      expect(min, template).toBeGreaterThanOrEqual(range.min);
      expect(max, template).toBeLessThanOrEqual(range.max);
    }
  });

  it('lists the article for every ambiguous item used with {a …}', () => {
    const articleSlots = new Set(
      fw.templates.flatMap((t) => [...t.matchAll(SLOT)].filter((m) => m[1]).map((m) => m[2])),
    );
    for (const slot of articleSlots) {
      for (const item of slotsOf(fw)[slot as string] ?? []) {
        if (articleIsAmbiguous(item)) expect(fw.articles, item).toHaveProperty(item);
      }
    }
  });

  it('stays clear of proper nouns from its sources', () => {
    const text = [...fw.templates, ...itemsOf(fw), ...(fw.extraWords ?? [])].join('\n');
    for (const pattern of DENYLIST) expect(text).not.toMatch(pattern);
  });

  it('keeps its Data voice clear of proper nouns from its sources', () => {
    const voice = DATA_VOICES[fw.id];
    const text = JSON.stringify(voice);
    for (const pattern of DENYLIST) expect(text).not.toMatch(pattern);
  });

  it('fills every template into a well-formed sentence', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      const rng = seeded(seed);
      for (const template of fw.templates) {
        const sentence = fillTemplate(fw, template, rng);
        expect(sentence).not.toMatch(/[{}]/);
        expect(sentence).toMatch(/^[A-Z0-9]/);
        expect(sentence).toMatch(/[.!?]$/);
        const words = countWords(sentence);
        expect(words).toBeGreaterThanOrEqual(range.min);
        expect(words).toBeLessThanOrEqual(range.max);
      }
    }
  });

  it('builds salad sentences from the same lists (the fallback)', () => {
    const proper = fw.proper.flatMap((slot) => slotsOf(fw)[slot] ?? []);
    for (const seed of SEEDS) {
      const sentence = saladSentence(fw, seeded(seed));
      expect(sentence).toMatch(/^[A-Z0-9].*\.$/);
      const words = sentence.slice(0, -1).replace(/,/g, '').split(' ').length;
      expect(words).toBeGreaterThanOrEqual(SALAD_WORDS.min);
      expect(words).toBeLessThanOrEqual(SALAD_WORDS.max);
      if (proper.length > 0) {
        const lower = sentence.toLowerCase();
        expect(proper.some((p) => lower.includes(p.toLowerCase()))).toBe(true);
      }
    }
  });
});

describe('articleFor', () => {
  it('uses the table first, then the first letter', () => {
    const table = { hour: 'an', unit: 'a', SSL: 'an' } as const;
    expect(articleFor('hour', table)).toBe('an');
    expect(articleFor('unit', table)).toBe('a');
    expect(articleFor('SSL', table)).toBe('an');
    expect(articleFor('owl', table)).toBe('an');
    expect(articleFor('Owl', table)).toBe('an');
    expect(articleFor('wolf', table)).toBe('a');
    expect(articleFor('256-bit', table)).toBe('a');
  });

  it('flags the items the letter rule can get wrong', () => {
    for (const item of ['hour', 'hidden', 'unit', 'euro', 'one-way', 'SSL', 'TCP'])
      expect(articleIsAmbiguous(item)).toBe(true);
    for (const item of ['owl', 'wolf', 'Elowen', 'apple', 'Iskra'])
      expect(articleIsAmbiguous(item)).toBe(false);
  });
});

/** A tiny firmware whose output is easy to take apart. */
function synthetic(templateCount: number, strategy: Firmware['strategy'] = 'templates'): Firmware {
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  return {
    id: 'quest',
    label: 'test',
    strategy,
    templates: Array.from({ length: templateCount }, (_, i) => `T${i} {x} {x} {x} end`),
    slots: { x: Array.from({ length: 12 }, (_, i) => `x${letters[i]}`) },
    proper: [],
    articles: {},
    extraWords: Array.from({ length: 60 }, (_, i) => `w${i}`),
  };
}
const sentencesOf = (text: string) => text.split(/(?<=\.) /);
const templateOf = (sentence: string) => sentence.split(' ')[0];

describe('firmwareText', () => {
  it('never repeats a template within a paragraph, even across a bag refill', () => {
    // 9 templates and up to 7 sentences a paragraph: refills land mid-paragraph often.
    const fw = synthetic(9);
    for (const seed of SEEDS) {
      const text = firmwareText(fw, 'paragraphs', 4, {}, seeded(seed));
      for (const paragraph of text.split('\n\n')) {
        const shapes = sentencesOf(paragraph).map(templateOf);
        expect(new Set(shapes).size, paragraph).toBe(shapes.length);
        expect(shapes.length).toBeGreaterThanOrEqual(PARAGRAPH_SENTENCES.min);
        expect(shapes.length).toBeLessThanOrEqual(PARAGRAPH_SENTENCES.max);
      }
    }
  });

  it('uses every template once before repeating any', () => {
    const fw = synthetic(30);
    for (const seed of SEEDS) {
      const shapes = sentencesOf(firmwareText(fw, 'paragraphs', 4, {}, seeded(seed))).map(
        templateOf,
      );
      expect(new Set(shapes.slice(0, 30)).size).toBe(Math.min(30, shapes.length));
    }
  });

  it('never repeats a slot item within a sentence', () => {
    const fw = synthetic(24);
    for (const seed of SEEDS) {
      for (const sentence of sentencesOf(firmwareText(fw, 'sentences', 5, {}, seeded(seed)))) {
        const items = sentence.split(' ').slice(1, 4);
        expect(new Set(items).size).toBe(3);
      }
    }
  });

  it('TemplateBag puts templates used in the current paragraph last on a refill', () => {
    const bag = new TemplateBag(['a', 'b', 'c'], seeded(1));
    const used = new Set([bag.next(new Set()), bag.next(new Set())]);
    used.add(bag.next(used)); // empties the bag
    const avoid = new Set(['a', 'b']);
    expect(bag.next(avoid)).toBe('c');
  });

  it.each(ALL.map((fw) => [fw.id, fw] as const))('%s: words, sentences and paragraphs', (_, fw) => {
    const vocab = new Set(wordList(fw).map((w) => w.charAt(0).toUpperCase() + w.slice(1)));
    for (const strategy of ['templates', 'salad'] as const) {
      const variant = { ...fw, strategy };
      for (const seed of SEEDS.slice(0, 20)) {
        for (let count = 1; count <= 5; count++) {
          const words = firmwareText(variant, 'words', count, {}, seeded(seed)).split(' ');
          expect(words).toHaveLength(count);
          expect(new Set(words).size).toBe(count);
          for (const w of words) expect(vocab.has(w), w).toBe(true);

          const paragraphs = firmwareText(variant, 'paragraphs', count, {}, seeded(seed));
          expect(paragraphs.split('\n\n')).toHaveLength(count);
          const html = firmwareText(
            variant,
            'paragraphs',
            count,
            { htmlParagraphs: true },
            seeded(seed),
          );
          const lines = html.split('\n');
          expect(lines).toHaveLength(count);
          for (const line of lines) expect(line).toMatch(/^<p>.+<\/p>$/);
        }
        const sentences = firmwareText(variant, 'sentences', 3, {}, seeded(seed));
        expect(sentences).toMatch(/^[A-Z0-9].*[.!?]$/);
        expect(sentences).not.toContain('\n');
      }
    }
  });
});

describe('generate() with a firmware', () => {
  it('uses the firmware instead of lorem, and skips the Lorem ipsum opening', () => {
    const fw = FIRMWARES.quest;
    const text = generate('sentences', 2, { firmware: fw, startWithLorem: true }, seeded(3));
    expect(text).toBe(firmwareText(fw, 'sentences', 2, {}, seeded(3)));
    expect(text.startsWith('Lorem')).toBe(false);
  });

  it('passes the HTML paragraphs option through', () => {
    const fw = FIRMWARES.painter;
    const text = generate('paragraphs', 2, { firmware: fw, htmlParagraphs: true }, seeded(4));
    expect(text.split('\n').every((p) => p.startsWith('<p>'))).toBe(true);
  });
});
