/**
 * Fake US data (spec/data.md). Pure: all randomness comes from `rng`.
 * A secret firmware swaps in its own voice (DataVoice): the same shapes,
 * flavored lists, invented places (spec/data.md → Firmware voices).
 *
 * Built on two entities, a person and an address; each single-value type
 * picks one field from a freshly made entity. Safety rules, tested:
 * emails use only reserved example domains (RFC 2606), phone numbers only
 * the 555-0100–0199 fiction range, and city/state/ZIP always match.
 */
import { pick, type Rng, randInt } from '../rng.ts';
import { FIRST_NAMES, LAST_NAMES } from './names.ts';
import { PLACES, type Place } from './places.ts';
import {
  AREA_CODES,
  BRAND_DENY_LIST,
  COMPANY_ADJECTIVES,
  COMPANY_INDUSTRIES,
  COMPANY_NOUNS,
  COMPANY_SUFFIXES,
  JOB_AREAS,
  JOB_LEVELS,
  JOB_ROLES,
  STREET_NAMES,
  STREET_SUFFIXES,
} from './words.ts';

export const EMAIL_DOMAINS = ['example.com', 'example.net', 'example.org'] as const;
/** Lines 0100–0199 of the 555 exchange are reserved for fiction. */
export const PHONE_LINES = { min: 100, max: 199 } as const;
/** Share of streets that get an apartment, suite or unit. */
export const UNIT_CHANCE = 0.2;

/** Filled by `fill`: `{slot}` picks from `slots`; `{#}` is 1–9999, `{n}` 1–24. */
export interface Pattern {
  templates: readonly string[];
  slots: Readonly<Record<string, readonly string[]>>;
}

/**
 * A firmware's data: the lists a person and an address are built from.
 * Phone numbers don't change, and email stays on the reserved domains.
 */
export interface DataVoice {
  first: readonly string[];
  last: readonly string[];
  /** Email hosts under the reserved domains: "harrowmere" → harrowmere.example.org. */
  hosts: readonly string[];
  company: Pattern;
  jobTitle: Pattern;
  street: Pattern;
  unit: Pattern;
  /**
   * Invented places by state: a code of two capitals that no real state or
   * province uses, then [city, ZIP] pairs whose ZIPs share one 3-digit prefix.
   */
  places: Readonly<Record<string, readonly (readonly [city: string, zip: string])[]>>;
}

export function fill(pattern: Pattern, rng: Rng): string {
  return pick(rng, pattern.templates).replace(/\{([a-z#]+)\}/g, (_, slot: string) => {
    if (slot === '#') return String(randInt(rng, 1, 9999));
    if (slot === 'n') return String(randInt(rng, 1, 24));
    const items = pattern.slots[slot];
    if (!items) throw new Error(`No slot {${slot}}`);
    return pick(rng, items);
  });
}

const voicePlaces = new WeakMap<DataVoice, Place[]>();
/** A voice's places as {city, state, zip} triples. */
export function placesOf(voice: DataVoice): readonly Place[] {
  let places = voicePlaces.get(voice);
  if (!places) {
    places = Object.entries(voice.places).flatMap(([state, rows]) =>
      rows.map(([city, zip]) => ({ city, state, zip })),
    );
    voicePlaces.set(voice, places);
  }
  return places;
}

export interface Person {
  first: string;
  last: string;
  email: string;
  phone: string;
  company: string;
  jobTitle: string;
}

export interface Address {
  street: string;
  unit?: string;
  city: string;
  state: string;
  zip: string;
}

/** Lowercase ASCII letters only: "Renée" → "renee", "O'Brien" → "obrien". */
export const slug = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');

const twoDigits = (rng: Rng) => String(randInt(rng, 10, 99));

function email(rng: Rng, first: string, last: string, hosts?: readonly string[]): string {
  const f = slug(first);
  const l = slug(last);
  const local = pick(rng, [
    () => `${f}.${l}`,
    () => `${f}${l}`,
    () => `${f[0]}${l}`,
    () => `${f}_${l}${twoDigits(rng)}`,
  ])();
  const domain = pick(rng, EMAIL_DOMAINS);
  return `${local}@${hosts ? `${pick(rng, hosts)}.${domain}` : domain}`;
}

export function phone(rng: Rng): string {
  const line = randInt(rng, PHONE_LINES.min, PHONE_LINES.max);
  return `(${pick(rng, AREA_CODES)}) 555-${String(line).padStart(4, '0')}`;
}

const DENIED = new Set(BRAND_DENY_LIST.map((b) => b.toLowerCase()));

/** True when a company name, without its suffix, is a known brand. */
export function isDeniedCompany(name: string): boolean {
  const words = name.split(' ');
  const suffixless = COMPANY_SUFFIXES.some((s) => name.endsWith(` ${s}`))
    ? words.slice(0, -1)
    : words;
  // Any leading run of words ("Bright Horizons" in "Bright Horizons Labs").
  for (let n = 1; n <= suffixless.length; n++) {
    if (DENIED.has(suffixless.slice(0, n).join(' ').toLowerCase())) return true;
  }
  return false;
}

export function company(rng: Rng): string {
  for (;;) {
    const parts: string[] = [pick(rng, COMPANY_ADJECTIVES), pick(rng, COMPANY_NOUNS)];
    if (rng() < 0.6) parts.push(pick(rng, COMPANY_INDUSTRIES));
    parts.push(pick(rng, COMPANY_SUFFIXES));
    const name = parts.join(' ');
    if (!isDeniedCompany(name)) return name;
  }
}

export function jobTitle(rng: Rng): string {
  const parts: string[] = [pick(rng, JOB_AREAS), pick(rng, JOB_ROLES)];
  if (rng() < 0.6) parts.unshift(pick(rng, JOB_LEVELS));
  return parts.join(' ');
}

export function makePerson(rng: Rng, voice?: DataVoice): Person {
  const first = pick(rng, voice?.first ?? FIRST_NAMES);
  const last = pick(rng, voice?.last ?? LAST_NAMES);
  return {
    first,
    last,
    email: email(rng, first, last, voice?.hosts),
    phone: phone(rng),
    company: voice ? fill(voice.company, rng) : company(rng),
    jobTitle: voice ? fill(voice.jobTitle, rng) : jobTitle(rng),
  };
}

function unit(rng: Rng): string {
  return pick(rng, [
    () => `Apt ${randInt(rng, 1, 24)}${pick(rng, ['', 'A', 'B', 'C', 'D'])}`,
    () => `Suite ${randInt(rng, 1, 9)}00`,
    () => `Unit ${randInt(rng, 1, 40)}`,
  ])();
}

export function makeAddress(rng: Rng, voice?: DataVoice): Address {
  const street = voice
    ? fill(voice.street, rng)
    : `${randInt(rng, 1, 9999)} ${pick(rng, STREET_NAMES)} ${pick(rng, STREET_SUFFIXES)}`;
  const place = pick(rng, voice ? placesOf(voice) : PLACES);
  const address: Address = { street, city: place.city, state: place.state, zip: place.zip };
  if (rng() < UNIT_CHANCE) address.unit = voice ? fill(voice.unit, rng) : unit(rng);
  return address;
}

/** Line 1 of an address: the street, and its unit after a comma. */
export const streetLine = (a: Address) => (a.unit ? `${a.street}, ${a.unit}` : a.street);

/** Two lines: street (and unit), then "City, ST 12345". */
export const fullAddress = (a: Address) => `${streetLine(a)}\n${a.city}, ${a.state} ${a.zip}`;

export interface DataType {
  id: string;
  /** Lowercase, as printed on the row and spoken in "Copied email". */
  label: string;
  section: 'person' | 'address';
  /** With a voice, in the active firmware's voice (spec/data.md → Firmware voices). */
  generate: (rng: Rng, voice?: DataVoice) => string;
}

export const DATA_TYPES: readonly DataType[] = [
  {
    id: 'full-name',
    label: 'full name',
    section: 'person',
    generate: (r, v) => {
      const p = makePerson(r, v);
      return `${p.first} ${p.last}`;
    },
  },
  {
    id: 'first-name',
    label: 'first name',
    section: 'person',
    generate: (r, v) => makePerson(r, v).first,
  },
  {
    id: 'last-name',
    label: 'last name',
    section: 'person',
    generate: (r, v) => makePerson(r, v).last,
  },
  { id: 'email', label: 'email', section: 'person', generate: (r, v) => makePerson(r, v).email },
  { id: 'phone', label: 'phone', section: 'person', generate: (r, v) => makePerson(r, v).phone },
  {
    id: 'company',
    label: 'company',
    section: 'person',
    generate: (r, v) => makePerson(r, v).company,
  },
  {
    id: 'job-title',
    label: 'job title',
    section: 'person',
    generate: (r, v) => makePerson(r, v).jobTitle,
  },
  {
    id: 'street',
    label: 'street',
    section: 'address',
    generate: (r, v) => streetLine(makeAddress(r, v)),
  },
  { id: 'city', label: 'city', section: 'address', generate: (r, v) => makeAddress(r, v).city },
  { id: 'state', label: 'state', section: 'address', generate: (r, v) => makeAddress(r, v).state },
  { id: 'zip', label: 'ZIP code', section: 'address', generate: (r, v) => makeAddress(r, v).zip },
  {
    id: 'full-address',
    label: 'full address',
    section: 'address',
    generate: (r, v) => fullAddress(makeAddress(r, v)),
  },
];
