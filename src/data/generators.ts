/**
 * Fake US data (spec/data.md). Pure: all randomness comes from `rng`.
 *
 * Built on two entities, a person and an address; each single-value type
 * picks one field from a freshly made entity. Safety rules, tested:
 * emails use only reserved example domains (RFC 2606), phone numbers only
 * the 555-0100–0199 fiction range, and city/state/ZIP always match.
 */
import { pick, type Rng, randInt } from '../rng.ts';
import { FIRST_NAMES, LAST_NAMES } from './names.ts';
import { PLACES } from './places.ts';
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

function email(rng: Rng, first: string, last: string): string {
  const f = slug(first);
  const l = slug(last);
  const local = pick(rng, [
    () => `${f}.${l}`,
    () => `${f}${l}`,
    () => `${f[0]}${l}`,
    () => `${f}_${l}${twoDigits(rng)}`,
  ])();
  return `${local}@${pick(rng, EMAIL_DOMAINS)}`;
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

export function makePerson(rng: Rng): Person {
  const first = pick(rng, FIRST_NAMES);
  const last = pick(rng, LAST_NAMES);
  return {
    first,
    last,
    email: email(rng, first, last),
    phone: phone(rng),
    company: company(rng),
    jobTitle: jobTitle(rng),
  };
}

function unit(rng: Rng): string {
  return pick(rng, [
    () => `Apt ${randInt(rng, 1, 24)}${pick(rng, ['', 'A', 'B', 'C', 'D'])}`,
    () => `Suite ${randInt(rng, 1, 9)}00`,
    () => `Unit ${randInt(rng, 1, 40)}`,
  ])();
}

export function makeAddress(rng: Rng): Address {
  const street = `${randInt(rng, 1, 9999)} ${pick(rng, STREET_NAMES)} ${pick(rng, STREET_SUFFIXES)}`;
  const place = pick(rng, PLACES);
  const address: Address = { street, city: place.city, state: place.state, zip: place.zip };
  if (rng() < UNIT_CHANCE) address.unit = unit(rng);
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
  generate: (rng: Rng) => string;
}

export const DATA_TYPES: readonly DataType[] = [
  {
    id: 'full-name',
    label: 'full name',
    section: 'person',
    generate: (r) => {
      const p = makePerson(r);
      return `${p.first} ${p.last}`;
    },
  },
  {
    id: 'first-name',
    label: 'first name',
    section: 'person',
    generate: (r) => makePerson(r).first,
  },
  { id: 'last-name', label: 'last name', section: 'person', generate: (r) => makePerson(r).last },
  { id: 'email', label: 'email', section: 'person', generate: (r) => makePerson(r).email },
  { id: 'phone', label: 'phone', section: 'person', generate: (r) => makePerson(r).phone },
  { id: 'company', label: 'company', section: 'person', generate: (r) => makePerson(r).company },
  {
    id: 'job-title',
    label: 'job title',
    section: 'person',
    generate: (r) => makePerson(r).jobTitle,
  },
  {
    id: 'street',
    label: 'street',
    section: 'address',
    generate: (r) => streetLine(makeAddress(r)),
  },
  { id: 'city', label: 'city', section: 'address', generate: (r) => makeAddress(r).city },
  { id: 'state', label: 'state', section: 'address', generate: (r) => makeAddress(r).state },
  { id: 'zip', label: 'ZIP code', section: 'address', generate: (r) => makeAddress(r).zip },
  {
    id: 'full-address',
    label: 'full address',
    section: 'address',
    generate: (r) => fullAddress(makeAddress(r)),
  },
];
