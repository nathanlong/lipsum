import { describe, expect, it } from 'vitest';
import {
  company,
  DATA_TYPES,
  EMAIL_DOMAINS,
  fullAddress,
  isDeniedCompany,
  makeAddress,
  makePerson,
  phone,
  slug,
} from '../src/data/generators.ts';
import { FIRST_NAMES, LAST_NAMES } from '../src/data/names.ts';
import { PLACES } from '../src/data/places.ts';
import { COMPANY_ADJECTIVES, COMPANY_NOUNS } from '../src/data/words.ts';
import { seeded } from '../src/rng.ts';

const SAMPLES = 2000;
const samples = <T>(make: (rng: () => number) => T, seed = 1) => {
  const rng = seeded(seed);
  return Array.from({ length: SAMPLES }, () => make(rng));
};

/** First three ZIP digits each state uses (USPS). */
// biome-ignore format: a compact table
const ZIP_PREFIXES: Record<string, [number, number][]> = {
  AL: [[350, 369]], AK: [[995, 999]], AZ: [[850, 865]], AR: [[716, 729]], CA: [[900, 961]],
  CO: [[800, 816]], CT: [[60, 69]], DE: [[197, 199]], DC: [[200, 205]], FL: [[320, 349]],
  GA: [[300, 319], [398, 399]], HI: [[967, 968]], ID: [[832, 838]], IL: [[600, 629]],
  IN: [[460, 479]], IA: [[500, 528]], KS: [[660, 679]], KY: [[400, 427]], LA: [[700, 714]],
  ME: [[39, 49]], MD: [[206, 219]], MA: [[10, 27]], MI: [[480, 499]], MN: [[550, 567]],
  MS: [[386, 397]], MO: [[630, 658]], MT: [[590, 599]], NE: [[680, 693]], NV: [[889, 898]],
  NH: [[30, 38]], NJ: [[70, 89]], NM: [[870, 884]], NY: [[100, 149]], NC: [[270, 289]],
  ND: [[580, 588]], OH: [[430, 459]], OK: [[730, 749]], OR: [[970, 979]], PA: [[150, 196]],
  RI: [[28, 29]], SC: [[290, 299]], SD: [[570, 577]], TN: [[370, 385]], TX: [[750, 799]],
  UT: [[840, 847]], VT: [[50, 59]], VA: [[220, 246]], WA: [[980, 994]], WV: [[247, 268]],
  WI: [[530, 549]], WY: [[820, 831]],
};

describe('place table', () => {
  it('covers all 50 states and DC with about 150 places', () => {
    expect(new Set(PLACES.map((p) => p.state)).size).toBe(51);
    expect(PLACES.length).toBeGreaterThanOrEqual(150);
  });

  it('pairs every city with a ZIP its state really uses', () => {
    for (const { city, state, zip } of PLACES) {
      expect(zip, city).toMatch(/^\d{5}$/);
      const prefix = Number(zip.slice(0, 3));
      const ranges = ZIP_PREFIXES[state] ?? [];
      expect(
        ranges.some(([lo, hi]) => prefix >= lo && prefix <= hi),
        `${city}, ${state} ${zip}`,
      ).toBe(true);
    }
  });
});

describe('name lists', () => {
  it('have about 200 unique names each', () => {
    for (const list of [FIRST_NAMES, LAST_NAMES]) {
      expect(list.length).toBeGreaterThanOrEqual(190);
      expect(new Set(list).size).toBe(list.length);
    }
  });

  it('slug strips accents and punctuation', () => {
    expect(slug('Renée')).toBe('renee');
    expect(slug('Zoë')).toBe('zoe');
    expect(slug("O'Brien")).toBe('obrien');
  });
});

describe('safety rules', () => {
  it('emails only use the reserved example domains', () => {
    for (const { email } of samples(makePerson)) {
      expect(email).toMatch(/^[a-z][a-z0-9._]*@example\.(com|net|org)$/);
      expect(EMAIL_DOMAINS.some((d) => email.endsWith(`@${d}`))).toBe(true);
    }
  });

  it('phone numbers only use 555-0100 to 555-0199', () => {
    for (const p of samples(phone)) {
      expect(p).toMatch(/^\(\d{3}\) 555-01\d{2}$/);
    }
  });

  it('every full address has a matching city/state/ZIP from the table', () => {
    const triples = new Set(PLACES.map((p) => `${p.city}|${p.state}|${p.zip}`));
    for (const address of samples(makeAddress)) {
      const text = fullAddress(address);
      const [line1, line2, extra] = text.split('\n');
      expect(extra).toBeUndefined();
      expect(line1).toMatch(
        /^\d{1,4} .+ (Street|Avenue|Road|Lane|Drive|Court|Way)(, (Apt|Suite|Unit) \w+)?$/,
      );
      const match = line2?.match(/^(.+), ([A-Z]{2}) (\d{5})$/);
      expect(match, text).not.toBeNull();
      expect(triples.has(`${match?.[1]}|${match?.[2]}|${match?.[3]}`), text).toBe(true);
    }
  });

  it('no company name is a well-known brand', () => {
    for (const name of samples(company)) expect(isDeniedCompany(name), name).toBe(false);
  });

  it('the deny list catches a brand with or without suffix and industry', () => {
    expect(isDeniedCompany('Bright Horizons Inc.')).toBe(true);
    expect(isDeniedCompany('Harbor Freight Supply Co.')).toBe(true);
    expect(isDeniedCompany('Bright Harbor Supply Co.')).toBe(false);
    // Sanity: the lists can spell a denied name, so the filter does real work.
    expect(COMPANY_ADJECTIVES).toContain('Bright');
    expect(COMPANY_NOUNS).toContain('Harbor');
  });
});

describe('entities', () => {
  it('makePerson is deterministic for a seed', () => {
    expect(makePerson(seeded(7))).toEqual(makePerson(seeded(7)));
  });

  it('a person’s email comes from their name', () => {
    for (const p of samples(makePerson).slice(0, 200)) {
      const [local] = p.email.split('@');
      expect(local).toContain(slug(p.last).slice(0, 1));
    }
  });

  it('about 20% of streets get a unit', () => {
    const share = samples(makeAddress).filter((a) => a.unit).length / SAMPLES;
    expect(share).toBeGreaterThan(0.15);
    expect(share).toBeLessThan(0.25);
  });
});

describe('data types', () => {
  it('has the 12 v1 types, in two sections, with unique ids', () => {
    expect(DATA_TYPES.map((t) => t.label)).toEqual([
      'full name',
      'first name',
      'last name',
      'email',
      'phone',
      'company',
      'job title',
      'street',
      'city',
      'state',
      'ZIP code',
      'full address',
    ]);
    expect(new Set(DATA_TYPES.map((t) => t.id)).size).toBe(12);
  });

  it('every type produces a non-empty value; only the full address has two lines', () => {
    const rng = seeded(3);
    for (const type of DATA_TYPES) {
      for (let i = 0; i < 50; i++) {
        const value = type.generate(rng);
        expect(value.trim(), type.id).not.toBe('');
        expect(value.split('\n').length, type.id).toBe(type.id === 'full-address' ? 2 : 1);
      }
    }
  });
});
