# Data Tab

A second tab, next to **Text**, that copies a single piece of fake US data with one click: a name, an email, a phone number, an address and so on. It's meant for filling in forms, mockups and test fixtures.

## Switching tabs

- **When there's room, there are no tabs.** If the viewport is at least 860 × 561 px (`WIDE_QUERY`), the device widens and shows both panels side by side under one display: Text on the left, Data on the right. Each panel is a region labelled by its silkscreen title (`text`, `data`). The switch, the hash and the stored tab only matter in the tab layout; they're still tracked, so narrowing the window restores the last tab.
- Otherwise (phones, short landscape, narrow windows) a switch at the top of the panel chooses **Text | Data**. It uses the ARIA tabs pattern (`role="tablist"`, Left/Right/Home/End move between tabs, the active tab panel follows); clicking the switch's track flips it too.
- Visually a two-position slide switch (design.md). Semantically it's ARIA tabs with **automatic activation**.
- The active tab is mirrored in the URL hash (`#text`, `#data`), so a link or bookmark can open the Data tab directly.
  - Switching tabs updates the hash with `history.replaceState`, so flipping tabs doesn't fill the back history.
  - A `hashchange` listener still handles links and hand-edited URLs.
  - With no hash, the app opens the last-used tab (stored in `localStorage` under `lipsum:ui`).
- Each tab keeps its own state: the Text tab its selection, the Data tab its focused row. Switching tabs never copies anything.
- **Loading:** the Data chunk is lazy-loaded the first time the Data panel is shown (at once, side by side). While it loads, the panel shows `loading…` and, with tabs, the display shows `LOADING…`. If the chunk fails to load (offline before it was cached), the panel says so with a **retry** button, and with tabs the display shows `COULDN’T LOAD`.
- **One display, two panels:** whichever panel was used most recently (hover or focus) owns the display; when it has nothing to show, the other visible panel's selection shows, then the hint: `Choose an amount or a value` side by side, `Choose an amount` / `Choose a value` with tabs.

## Layout & interaction

One click copies one value. Each type is a row that shows its label and a **preview of the exact value that will be copied**:

```
  [ Text | Data ]
  Copy Email                         ← status label
  ─────────────────────────────────
  PERSON & CONTACT
  Full name     Maria Alvarez
  First name    Devon
  Last name     Okafor
  Email         maria.alvarez@example.com   ← hovered / focused
  Phone         (312) 555-0147
  Company       Bright Harbor Supply Co.
  Job title     Senior Product Designer
  ADDRESS
  Street        1428 Maple Avenue, Apt 3B
  City          Springfield
  State         IL
  ZIP code      62704
  Full address  1428 Maple Avenue
                Springfield, IL 62704
  ─────────────────────────────────
  ⚙ preferences     ✺ shuffle (knurled knob, Data tab only)
```

- **Click / tap a row** → copies the previewed value and shows `Copied Email ✓`. That row then gets a fresh value, so repeated clicks give different values.
- Touch: a tap copies at once. There's no separate Copy button, because the preview already shows exactly what will be copied.
- **Shuffle all** regenerates every preview.
- Hover and focus highlight the row (the row's LED lights in the accent color; see design.md) and update the display to `Copy <Type>`. With nothing hovered or focused, the display shows "Choose a value".
- Long values (the full address) wrap in the preview. Multi-line values are copied with `\n` line breaks.

### Keyboard & screen readers

- The rows are native `<button>`s in a list, with one tab stop and a roving `tabindex`. **Up/Down** move between rows; **Home/End** go to the first/last row. **Enter/Space** copies (native button activation).
- Each row is described by a hidden hint, "Enter to copy. R for a new value."
- **R** regenerates the focused row's value without copying it. It's active only while focus is in the list, which satisfies WCAG 2.1.4 (character key shortcuts). The display tag shows the hint `R new` while a row has focus (short enough to fit next to `COPY FULL ADDRESS`).
- Each row's accessible name is the type and the value ("Email, maria.alvarez@example.com"). After a copy, the shared `role="status"` region announces "Copied email". The row then gets a new value, which is read the next time the row is focused.
- The section headings ("Person & contact", "Address") are real headings (`<h3>`), so screen-reader users can jump between them.

## Data types (v1: US only)

### Person & contact

| Type       | Example                     | Rules                                                                                                                                                                                                                                                                    |
| ---------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Full name  | `Maria Alvarez`             | First + last from the name lists                                                                                                                                                                                                                                         |
| First name | `Devon`                     | Diverse list of ~200 common US given names (SSA baby-name data, public domain)                                                                                                                                                                                           |
| Last name  | `Okafor`                    | ~200 common US surnames (Census surname data, public domain)                                                                                                                                                                                                             |
| Email      | `maria.alvarez@example.com` | Built from a generated name. Patterns: `first.last`, `firstlast`, `flast`, `first_last42`. Domain is **always** `example.com`, `example.net` or `example.org` (reserved by RFC 2606, so mail can never reach anyone). Accents are stripped and the address is lowercase. |
| Phone      | `(312) 555-0147`            | Real area code from a curated list. The exchange + line is **always** in `555-0100`–`555-0199`, which is reserved for fiction.                                                                                                                                           |
| Company    | `Bright Harbor Supply Co.`  | `{Adjective} {Noun} {Industry?} {Suffix}` from word lists, which avoids real brand names. Suffixes: Inc., LLC, Co., Group, Partners                                                                                                                                      |
| Job title  | `Senior Product Designer`   | `{Level?} {Area} {Role}`, e.g. Junior/Senior/Lead × Product/Data/Marketing × Designer/Engineer/Manager                                                                                                                                                                   |

### Address

| Type         | Example                                                | Rules                                                                                                                                                                            |
| ------------ | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Street       | `1428 Maple Avenue, Apt 3B`                            | House number 1–9999 + street name (tree, number, or common name) + suffix (Street, Avenue, Road, Lane, Drive, Court, Way). ~20% get a unit (`Apt 3B`, `Suite 200`, `Unit 12`).   |
| City         | `Springfield`                                          | From the place table below                                                                                                                                                       |
| State        | `IL`                                                   | 2-letter USPS abbreviation, 50 states + DC                                                                                                                                       |
| ZIP code     | `62704`                                                | A real 5-digit ZIP from the place table                                                                                                                                          |
| Full address | `1428 Maple Avenue, Apt 3B`<br>`Springfield, IL 62704` | Always two lines; a unit stays on line 1 after a comma. City, state and ZIP are always a **consistent** real triple, so the address passes state/ZIP format validation in forms. |

**Place table**: ~150 real `{city, state, zip}` triples covering all 50 states + DC. The streets are invented, so a generated full address is unlikely to match a real one.

## Firmware voices

A secret firmware (extras.md) changes the Data rows as well as the text. The labels and the shapes stay, so the values still paste into forms; the content takes the firmware's voice:

| Firmware | Full name           | Company                           | Job title                     | Full address                                       |
| -------- | ------------------- | --------------------------------- | ----------------------------- | -------------------------------------------------- |
| service  | `Gus Gaskell`       | `Northside Spindle Service Depot` | `Returns Coordinator`         | `57 Commerce Boulevard`<br>`Ballast Bay, BZ 41751` |
| quest    | `Aldmar Thornsworn` | `The Company of the Cracked Crown` | `Lamplighter of the Long Vigil` | `8379 Pilgrim Row`<br>`Candlemere, SB 60276`       |
| hacker   | `Vex Vector`        | `Chrome Circuit Industries`       | `Encryption Breaker`          | `5486 Daemon Avenue`<br>`Bitwater, ZX 47202`       |
| painter  | `Willow Meadowlark` | `Snowy Pine Canvas Co.`           | `Background Framer`           | `8379 Riverbend Court`<br>`Pine Haven, BV 15870`   |

- **Unchanged:** phone numbers (same rules), and email domains. Emails gain a host from the firmware *under* a reserved domain (`tthornbride@drownedvale.example.com`), which is just as undeliverable.
- **Invented places:** each voice has 12+ cities in 4–5 invented states. A state code is two capitals that no US state, territory, military post office or Canadian province uses. ZIPs are 5 digits, one 3-digit prefix per state, and a full address always has a matching triple from the voice's table.
- **Data:** each voice is a `DataVoice` (`src/data/generators.ts`): first and last names (20+ each), email hosts, small template patterns for company, job title, street and unit (`{slot}`, `{#}` for 1–9999, `{n}` for 1–24), and the place table. They live with the firmwares in their lazy chunk (`src/firmware/data/`), exported as `DATA_VOICES`. Without the chunk, or on lorem, the rows use the US data.
- **Switching:** when the firmware changes (SW1, the preferences row, or the chunk arriving after a load), every row gets a new value, staggered as the knob's shuffle.
- **Tested:** the same safety rules as above for every voice, plus ASCII, slots, no brand names, and the firmware denylist (extras.md → Content rules).

## Generator design

- `src/data/` holds the word lists (`names.ts`, `places.ts`, `words.ts`) and `generators.ts`; `panel.ts` is the UI.
- Every generator is pure and takes an injected `rng`, like the text generator.
- Generators are built on composable "entity" builders: `makePerson(rng)` returns `{ first, last, email, phone, company, jobTitle }`, and `makeAddress(rng)` returns `{ street, unit?, city, state, zip }`. Single-value types pick one field from a freshly built entity. That keeps a possible future **Records** feature ([future.md](future.md)) a formatting layer, not a rewrite.
- No Faker or other data library. Even Faker's English locale alone is far larger than this whole app; curated lists keep the data at roughly 10–15 KB gzipped.
- The data module is **lazy-loaded** with a dynamic `import()` the first time the Data tab opens, so the Text tab's initial bundle stays tiny. The PWA precaches the chunk, so it still works offline.

## Safety rules (tested)

Unit tests assert these on many seeded samples:

- Emails only use `example.com`/`.net`/`.org`.
- Phone numbers only use `555-0100`–`555-0199`.
- Every full address has a matching city/state/ZIP triple from the place table, and every ZIP in the table starts with a 3-digit prefix its state really uses (USPS ranges).
- No company name exactly matches an entry on a small deny-list of well-known brands.

## Future

Records (whole consistent fake people), more data types and other locales are out of scope for the initial build. See [future.md](future.md).
