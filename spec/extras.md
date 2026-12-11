# Extras: Open the Case

An easter egg built on the loose screws (design.md → Whimsy). When the last screw falls out, the front panel slides away and reveals the device's internals. Inside is **SW1**, a bare button on the logic board. Pressing it unlocks four secret **firmwares**: themed ipsums that the Text keys can produce instead of lorem ipsum.

Like every other whimsy, this never gets in the way of copying text fast. Nobody has to find it, and nothing changes for anyone who doesn't.

The visual direction was worked out on a design canvas, with desktop and mobile mockups in both themes. It's a private claude.ai artifact, visible only to its author: https://claude.ai/artifact/MEpMSqCWTZRvXLAcBMGrDx. The pixel positions below come from those mockups. Treat them as starting points, not as fixed values. The mockups predate two decisions recorded here: the DIP switch is decorative, and the flex cable's hint points to SW1.

## Summary of decisions

| Topic | Decision |
| --- | --- |
| Trigger | **Pointer:** the fourth screw falling out. **Keyboard:** a keyboard-only **open the case** key that's reachable only by tabbing and visible only while focused (see *Keyboard path*). |
| Reveal | The front panel **slides** off the bottom of the viewport. It crossfades only under reduced motion. |
| Internals | Each part sits under the control it serves (see *What's under what*). They fill exactly the chassis's box, so nothing reflows and the device doesn't refit. |
| Secret firmwares | Four: **service**, **quest**, **hacker**, **painter**, plus the normal **lorem**. They have generic names and are written fresh. Each also gives the Data rows its own voice (data.md → Firmware voices). |
| Text strategy | **Sentence templates** with slots filled from themed lists (the faker / Tracery model): flavored nonsense, not sense. **Salad with rules** (themed words, at least one proper noun per sentence) is the per-firmware fallback, built from the same lists. |
| Unlock | The **first press of SW1** with the case open unlocks the secret firmwares, both immediately and on every later load (saved in prefs). Opening the case alone doesn't unlock anything. There's no keep switch. |
| Choosing a firmware | SW1 steps through the firmwares while the case is open. Once unlocked, a **firmware** row also appears in the preferences. The choice is always saved. |
| Boot message | Only when unlocked and the saved firmware isn't lorem: the display shows the firmware's name on load, then returns to its normal resting prompt. |
| Screws | They go back in when the case closes, so it can be opened again. |
| PCB color | Black in both themes. |

## The reveal

### Opening

1. The last screw tumbles off as it does now (`dropScrew`, `screwDrop()`).
2. **Unlatch:** after a 150 ms beat, a low *thunk* plays (a new `caseUnlatch()` in `sound.ts`: a ~90 Hz sine thump under a short burst of low-passed noise, ~120 ms). The front plate lifts toward you over 250 ms. It scales to ~1.03, and its own lift shadow onto the tray grows and softens (the shell's cast shadow onto the table doesn't change).
3. **Slide:** the plate slides down off the bottom of the viewport with a slight tilt (≤ 3°) over ~450 ms, easing in like it's falling. The internals were underneath the whole time; nothing animates in.
4. **Display:** the display module is part of the internals and stays lit. It scrambles (`src/data/scramble.ts`) from its last text to the active firmware's name (`Lorem firmware`) with the tag `1/5`.
5. **Settle:** the status LED starts a slow heartbeat (1.6 s period). Focus moves to SW1. The `role="status"` region says "Case open. Press SW1 to change firmware."

The case code (`src/case/`) and the firmware chunk start loading at the first screw turn (see *Loading*). If the last screw falls before they've loaded, step 2 waits for them. If the case code fails to load, nothing happens: the screws are out, as they are today.

The thunk, the closing clack and SW1's clicks obey the **key click sounds** preference, like the screw sounds already do.

**Reduced motion:** no lift or slide. The plate crossfades out over 200 ms, the display swaps without scrambling and the LED stays steady.

### Closing

The **close case** button in the tray, or **Escape** anywhere while the case is open. The plate slides back up (the reverse of the slide, ~350 ms) and settles with the existing `--release` spring. A short, low *clack* plays (a lower-pitched variant of the key release click). Under reduced motion it crossfades back in over 200 ms.

- The four screws go back in as the plate slides back (done up again, each needing its 5–6 turns), so the case can be opened again the same way.
- Focus returns to the **active panel's tab stop**. In the wide layout that's the Text key grid. In the tabs layout it's the grid or Data list of whichever tab is showing.
- The display returns to whatever the panels describe (architecture.md → Device, panels and the Data chunk).
- **Crossing a breakpoint while open** (wide ↔ tabs ↔ short landscape, e.g. on rotation) resets the case: it closes at once, with no animation or sound, the screws back in, focus on the active panel's tab stop if it was inside, and "Case closed" announced. Resizing within a layout keeps it open; the parts re-place.

### Structure this needs

The chassis is currently one element that holds everything. Both slide and fade need it split into two layers inside the same zoomed device:

- **Back shell:** the chassis's rim, the radius, the cast shadow onto the table, and the tray floor with the internals. It's always there, under the front plate.
- **Front plate:** today's chassis face (grain, sheen, bevel) and all its content (header, display window, panels, footer, screws, the keyboard key), plus its own lift shadow, which is only visible while it moves.

While the case is open, the front plate is `inert`; that already removes it from the accessibility tree, so it needs no `aria-hidden`. After the slide ends it's hidden with `visibility: hidden`, never `display: none`, so the device's measured size can't change. During the slide, the page sets `overflow: clip` on `<html>` so the plate passing the viewport edge can't create scrollbars. The device's `zoom` fit (`device.ts`) must not change between the open and closed states; an e2e test checks the device's bounding box before and after.

If the manual-copy box is open when the case opens, it closes first. The preferences dialog can't be open at that point: it's modal, so the screws can't be clicked behind it.

### Keyboard path

The screws are pointer-only decoration (design.md → Whimsy), so keyboard users get their own way in. Otherwise the firmwares would be functionality without a keyboard route, which fails WCAG 2.1.1.

- **The key:** a real `<button>` named "Open the case", placed **last** in the front plate's tab order (after ⚙, the copy key and the knob).
- **Visible only while focused**, like a skip link. At rest it's clipped to nothing (the `.visually-hidden` pattern). On `:focus-visible` it appears over the bottom rim, center, as a small silkscreen pill reading `open case ↵` with the normal focus ring. Because it's visible whenever it has focus, it meets 2.4.7 (focus visible) and 2.4.11 (focus not obscured). Pointer and touch users never see it.
- **Activating it** (Enter or Space) turns out the remaining screws one after another (each with the normal drop animation and sounds, 120 ms apart), then runs the normal reveal. Under reduced motion the screws vanish at once. Once the case has been opened, the key opens it straight away.
- Screen reader users can find it in browse mode as well as by tabbing. That's fine: hiding a focusable control from assistive tech is itself an accessibility failure.
- Its name is plain ("Open the case"), so it doesn't spoil what's inside.

## What's under what

| Front panel | Underneath | Notes |
| --- | --- | --- |
| Display | **Display module**: the LCD in a steel frame, still lit | Same position and size as the display window. A short amber flex cable runs from its lower edge to a ZIF connector on the logic board. |
| Text keys | **Logic board** (black PCB) | U1 MCU (`IPSUM MCU`), U2 `CORPUS 16K ROM`, U3 `ENTROPY` (the RNG), Y1 crystal, LED1, a serial sticker (`SN 0000417 · REV C · 12/2026 · QC 10`), speaker and battery connectors, faint traces, scattered SMD parts, gold-ringed mounting holes. **SW1**: a bare tactile switch with an accent ring around its actuator, silkscreened `SW1 FIRMWARE`. |
| Data rows | **Battery pouch** | Foil, a sealed edge, two strips of amber kapton tape, a printed label (`LI-PO CELL · 3.7 V · 2000 mAh / DO NOT PUNCTURE / DO NOT LIFT BY THE FLEX / KEEP AWAY FROM SHARP PROSE`) and a hand-written `ok ✓ 10.` in blue marker. Red and black leads run to the logic board. |
| Shuffle knob | **Encoder daughterboard** | A bare rotary encoder: a steel body with a knurled shaft, silkscreened `ENC1 SHUFFLE`. A long flex runs from the logic board across the battery to it, printed `— LOREM IPSUM DOLOR SIT AMET · DO NOT FOLD PAST THIS LINE —` and, on its vertical run, `IF YOU'VE READ THIS FAR, PRESS SW1`. A strip of kapton tape holds it down where it crosses the battery. |
| Preferences key | **DIP switch board** | A blue 4-way DIP switch (`SW2`), printed `1 2 3 4`, set on, on, off, off. It's decorative: the preferences live in the back panel. |
| Screws | **Empty bosses** | Dark threaded holes in the rim. |
| Wordmark | **Engraving** in the tray floor: `LIPSUM · AL 6061 · CAV 3` | Plus the **close case** button, top right (where the tab switch sits in the tabs layout). |
| Empty space | **Milled features** | Pockets with chamfered, light-catching edges, ribs and slots, a cross-shaped boss, and a round speaker pocket with the speaker wired to the logic board (the source of the key clicks). |

### Homage, not copy

The teardown photos in `jk-src/` are reference only and never ship (design.md → Homage, not copy). Borrow their *moves*: the milled tray, the cross-shaped boss, a flex cable with a printed message, the hand-marked QC tick, foil and kapton. Don't borrow their layout, part markings, model numbers or branding. All text on the parts is ours.

## Look

The same rules as the front panel (design.md → Principles):

- **Light from the top left.** Pockets are recessed (shaded on their inner top-left edge, chamfer lit bottom-right). Parts are raised and cast shadows down-right.
- **One accent.** Only LED1 and SW1's ring use the accent color. The flex cables are kapton amber with every accent, because that's the material's real color. The DIP switch and the marker are blue for the same reason.
- **Pure CSS plus small inline SVGs** (traces, wires, the marker tick). No images of hardware. The tray floor uses the chassis's grain tiles plus a faint concentric toolpath (`repeating-radial-gradient`).
- **Per theme:**
  - *Silver:* bright machined aluminum tray.
  - *Graphite:* a dark anodized tray whose machined chamfers show bright bare aluminum; that's what keeps pockets readable on a dark floor.
  - Both themes use the black PCB, white connectors, and the same foil battery and amber flex.
- **Type:** silkscreen and chip markings in Departure Mono at 7 px (decorative, `aria-hidden`). The engraving uses Jost 500, letter-spaced. The marker uses a hand-drawn SVG path, not a web font.
- New tokens go in `tokens.css` as `light-dark()` pairs (`--tray-floor-hi/lo`, `--pocket`, `--pocket-shade`, `--chamfer`, `--engrave`, `--pcb`, `--pcb-silk`, `--kapton`, `--flex`, `--foil-hi/lo`). The internals are decorative, so contrast rules don't apply to them. The exceptions are the controls and the display, below.

### Controls

| Control | Element | Contrast and focus |
| --- | --- | --- |
| SW1 | `<button>`, named "SW1: next firmware" | Ring 3:1 against the switch body. The focus ring sits outside, over the PCB (≥ 3:1 against black). |
| Close case | `<button>` | `--ink-silk` on `--pocket` ≥ 4.5:1 in both themes. |
| Open the case (keyboard only) | `<button>`, last in the front plate's tab order | Shown only while focused: `--ink` on the chassis (the same contrast as the wordmark), focus ring as on the switch and knob. |
| Display module | The same display as always | Same tokens and contrast as the front display. |

Touch targets are ≥ 24 × 24 px at the smallest supported size, as everywhere else (SW1 is ~56 px; close case is ≥ 26 px tall).

## Responsive

The internals have their own placement for each layout. Each part is a standalone component placed under its front-panel counterpart: `layoutCase()` in `src/case/internals.ts` measures the front plate (unzoomed) and places the big parts from those boxes in one of three arrangements (wide, tall, side), following the mockups below. The logic board has the mockups' two designs (desktop 300 × 330, phone 276 × 252), chosen by the board's height; its parts sit at the mockup coordinates, scaled to the board's real size. The encoder and DIP boards use the desktop mockup's in the wide layout and the phone's otherwise.

| Layout | Placement (mockup positions, CSS px in the unzoomed chassis) |
| --- | --- |
| **Wide** (≥ 860 × 561, 780 × 780 chassis) | Display module across the top (22, 62; 736 × 68). Logic board under the Text column (28, 180; 300 × 330), with a rib pocket between it and the Data column. Battery fills the Data column (398, 180; 354 × 392). Long flex: from the logic board across the battery, then down to the encoder board under the knob (640, 648). Footer band: DIP board under ⚙, a cross-boss pocket above it, the speaker in a round pocket, slots and a ribbed pocket. |
| **Single column** (384 × 708) | Display module (10, 50; 364 × 60). Logic board under the word and sentence keys (16, 140; 276 × 252). Speaker and a rib pocket in the label column. Battery under the paragraph keys (16, 410; 276 × 214). Long flex down the label column to the encoder board, bottom right. Footer: DIP board under ⚙, a small cross boss, slots. |
| **Short landscape** | To be designed in the same way during implementation: display module and DIP board in the 172 px side column, logic board and battery side by side in the key column. |
| **Narrow portrait** (≤ 480 px wide) | The single-column placement with the tighter padding. |

The layout can change while the case is open (rotation, resize). Within a layout the internals re-place like the front panel does, with no animation; crossing to another layout resets the case to closed (see *Closing*).

## Secret firmwares

Each firmware is themed nonsense: it should *taste* like its source, not make sense. The samples show the intended flavor of template output. They're illustrations, not fixed text.

| Firmware | Voice | Slot lists | Sample output |
| --- | --- | --- | --- |
| `lorem` | The classic (default) | n/a | Today's generator, unchanged. |
| `service` | A repair manual | parts, components, actions (imperative), warnings, conditions, quantities with units | Disconnect the amber flex before torquing the display module. Never lubricate the entropy diode with warm prose! |
| `quest` | Mournful high fantasy: an old chronicle's cadence crossed with the terse, hinting voice of relic descriptions in dark fantasy games | names, titles, places, relics, creatures, adjectives, verbs (past tense), times | Cracked crown of Aldmar the Unlit, last warden of Harrowmere. It is said that Brannoc forswore the drowned bell before the Long Dusk. |
| `hacker` | Movie-hacker jargon | nouns, adjectives, verbs, -ing verbs, abbreviations | Reroute the optical kernel through the backup proxy before the mainframe overheats. Someone is compiling the cache again! |
| `painter` | A gentle TV painting lesson | pigments, scenery, adjectives, brush verbs (imperative), feelings | Let's tap a soft phthalo blue cloud right above the quiet ridge. This little pine just wants a friend. |

### Content strategy

How existing themed generators build text (researched December 2026):

| Strategy | Examples | Result |
| --- | --- | --- |
| Themed word salad | Bacon Ipsum (all meat), Hipster Ipsum | Strong flavor, no grammar: "Short ribs strip steak swine corned beef boudin cow." |
| Themed words mixed with lorem Latin | Bacon Ipsum (meat and filler), Hipster Ipsum (with Latin) | Reads like lorem with a theme sprinkled in. |
| Salad with category rules | lotremipsum.com (by its own description): separate lists of plain words and proper nouns, at least one proper noun per sentence, no repeated words in a sentence | Flavored noise with recognizable names. |
| Shuffled whole quotes | Samuel L. Ipsum | Real quotes, which rules it out for us (copyright). |
| Sentence templates with slots | faker.js `hacker.phrase()` (8 frames over 16–24-word lists), the Tracery grammar library | Grammatical sentences that happen to be nonsense. |

A prototype on one small quest lexicon confirmed the ranking for our purpose. Templates read best: "Brannoc carried the cold ring of iron past Duskwater." Salad with rules came second: "Under dusk Elowen remembered sword ring of iron ancient." Plain salad was weakest. The prototype also showed that a handful of templates repeats its shapes quickly, hence the template count and the no-repeat rules below.

**Decision:** every secret firmware uses **templates**. **Salad with rules** is the fallback, built from the same lists (see *Fallback* below).

### Content rules

- **Original writing only.** Quest and painter are *in the voice of* familiar sources, never *from* them: write fresh rather than pasting passages, and use no proper nouns tied to a franchise or property (its characters, places, factions, titles, products and names coined for it alone, like "Erdtree" or "hobbit"). Ordinary words and genre vocabulary the sources also use are fine ("grace", "hollow", "rune", "undead", "witch-king"). The unit test's denylist holds the proper nouns. Labels stay generic, and names and places are invented ("Brannoc", "the Ashen Fells"). Generic pigment names ("phthalo blue", "titanium white") are fine.
- Family-friendly, no real brands or real people, no slurs, nothing that reads as a real instruction to do something unsafe. The service manual is obviously absurd.
- **Generated text** uses plain ASCII punctuation (straight apostrophes and quotes) so it pastes cleanly into code, the same as lorem. **UI strings** (display, announcements) keep the app's typographic apostrophes (`Couldn’t load firmware`).
- **Templates** must work with *any* item from each slot list: no template may depend on a particular item to make sense, scan or agree in number.
- **List items** are written in the exact form their slot needs. Each verb list is in one tense or form (quest: past; service and painter: imperative; hacker: base form plus a separate -ing list), so there's no inflection code. Proper nouns carry their own capitals. Multi-word items are fine ("ring of iron", "hard drive").
- **Length exception:** filled templates may run **6–16 words**, a little past lorem's 6–14 (README → Lengths), because a template's shape sets its length. A firmware whose voice needs more room can set its own range (`templateWords`): quest runs **6–22**, for its long names, titles and relics.

### Generation

Today's generator strings random words from one list. That's fine for Latin but reads as noise in English, so the secret firmwares fill sentence templates instead.

**Data.** In `src/firmware/`: the engine (`engine.ts`, ~2 KB, in the main bundle, since `generator.ts` calls it) and the four firmwares (one file each, in the lazy chunk via `index.ts`):

```ts
type FirmwareId = 'service' | 'quest' | 'hacker' | 'painter';
type FirmwarePref = 'lorem' | FirmwareId;            // in prefs.ts (main bundle): ids only

interface Firmware<S extends string = string> {
  id: FirmwareId;
  label: string;
  strategy: 'templates' | 'salad';                    // 'salad' = the fallback
  templates: readonly string[];                       // ≥ 24
  slots: Readonly<Record<S, readonly string[]>>;      // each ≥ 12 items
  proper: readonly S[];                               // slots holding proper nouns; may be empty
  articles: Readonly<Record<string, 'a' | 'an'>>;     // see Template syntax
  extraWords?: readonly string[];                     // optional single words for the word keys
}
```

**Template syntax.** It's a deliberately small subset of Tracery: no recursion, no variables.

- `{slot}` is replaced by an item from `slots[slot]`.
- `{a slot}` does the same and prefixes `a` or `an`. If the item is in `articles`, that table decides. Otherwise the item's first letter does: `an` before a vowel, `a` otherwise.
- **Article coverage:** every item in a slot used with `{a …}` that starts with `h`, `u`, `eu`, `one`, or is an uppercase abbreviation, must appear in `articles`, *whether or not* the letter rule would get it right. For example, `{ hour: 'an', hidden: 'a', unit: 'a', SSL: 'an', TCP: 'a' }`. A unit test enforces this, so every ambiguous case is a deliberate choice.
- Anything else is literal text, including commas and a closing `?` or `!`. A template with no closing punctuation gets a `.`.

Example (quest): `'{relic} of {name}, last {title} of {place}'`.

**Filling a sentence.**

- Pick a template, then fill each slot. No slot item repeats within a sentence: a slot used twice draws without replacement.
- Capitalize the first letter of the sentence. Items otherwise keep their own case.
- **Sentence length:** every template must give **6–16 words** when filled with the shortest and with the longest items of its slots, counting an article as a word. A unit test computes both bounds for every template.

**Units.**

- **Words:** `count` words drawn without repeats from the firmware's *word list*: every single-word item in its slot lists, plus `extraWords`. It must have ≥ 60 unique words. Title Case, no punctuation, as for lorem (`capitalize()` only touches the first letter, so `SSL` stays `SSL`).
- **Sentences:** `count` filled templates, joined by a single space.
- **Paragraphs:** 4–7 sentences each (`PARAGRAPH_SENTENCES`), joined as for lorem.
- **No repeats of shape:** templates are drawn from a **shuffle bag** per copy: all of them, shuffled, used in order. When the bag empties, it's refilled and reshuffled, then any templates already used in the **current paragraph** are moved to the back of the new bag. So no template repeats within a paragraph (≥ 24 templates > 7 sentences), and none repeats in a copy until every template has been used once.
- The **HTML paragraphs** preference applies. **Start with "Lorem ipsum"** applies only to lorem; in the preferences it gets the note "(lorem only)" while unlocked.

**API.** `generate(unit, count, opts, rng)` gains `opts.firmware?: Firmware`, the **loaded object**, not an id. `generator.ts` lives in the main bundle and can't import the lazy chunk. Without it, the output is lorem. `main.ts` passes the active firmware from the loaded chunk, as it passes the other preferences today. Generation stays pure and synchronous, with the RNG injected.

### Fallback: salad with rules

If a firmware's templates read badly, or there aren't enough of them yet, set its `strategy` to `'salad'`. It uses the same lists, so switching needs no new content.

- A sentence targets 6–14 words (`SENTENCE_WORDS`), counting each word of a multi-word item. Items are drawn from all slot lists until the target is reached. An item that would push the sentence past 14 words is skipped and another drawn.
- If the firmware has `proper` slots, every sentence contains **at least one proper noun** from them, at a random position. If `proper` is empty, the rule is skipped.
- It has no repeated item, and the same comma chance as lorem (`COMMA_CHANCE`). The first letter is capitalized and the sentence ends with `.`.
- Words and paragraphs work as with templates.

The fallback is per firmware, so one weak firmware can ship as salad while the others use templates. It's implemented and tested alongside the template engine from the start, not added later.

### Loading

The four firmwares (templates plus lists, roughly 12 KB raw) add about 4–5 KB gzipped, close to half of today's main JS (10.1 KB). They go in a lazy `firmware` chunk, like the Data chunk (architecture.md → Device, panels and the Data chunk), which the service worker precaches. The template engine is small and stays in the main bundle. The case code (`src/case/`) is a second lazy chunk; its CSS (`src/styles/case.css`) is in the main CSS, like the Data panel's, because a lazy chunk's CSS isn't reliably loaded with `modulePreload: false`.

- **When they load:**
  - Both chunks start loading at the **first screw turn**, or when the keyboard key is pressed.
  - The firmware chunk also loads at **startup whenever unlocked** is true, whatever firmware is saved.
- **While the firmware chunk is loading:** generation must stay synchronous inside the click (behavior.md → Clipboard), so nothing may offer or use a secret firmware until the chunk has loaded.
  - **SW1** is `aria-disabled`, and the display shows `Loading…` (dimmed, as for the Data tab).
  - **The preferences row** stays hidden (along with the "(lorem only)" note) until the chunk has loaded.
  - **At startup with a saved secret firmware,** the Text keys are `aria-disabled` and don't copy, and the display shows `Loading…` after the boot message. In practice the chunk is precached and loads in milliseconds, well within the boot message.
- **If the firmware chunk fails to load,** lorem is used for this visit. The display and the status region say "Couldn’t load firmware", and SW1 stays disabled. The saved preference is left alone, so the next load tries again.

## Unlock and preferences

### State

| State | Where it lives | Meaning |
| --- | --- | --- |
| `unlocked` | `lipsum:prefs`, default `false` | Set to `true` by the first press of SW1. It never goes back to `false` (clearing site data resets it). |
| `firmware` | `lipsum:prefs`, default `lorem` | `FirmwarePref`. Always saved. Ignored, and treated as lorem, while `unlocked` is false. |

- **First press of SW1:**
  - Saves `unlocked: true` and moves to the next firmware (service), saving that too.
  - The firmware takes effect at once and on every later load.
  - The status region says "Secret firmwares unlocked. Service firmware."
- **Opening the case without pressing SW1** changes nothing. The case and the display's firmware name are there to find, but nothing is unlocked.
- **Choosing lorem** (in the preferences or with SW1) is how to go back. It doesn't relock anything.

### Prefs storage

`Prefs` gains `unlocked: boolean` and `firmware: FirmwarePref`. The stored version stays **1**: `validate()` already checks each field on its own, so v1 data without the new fields loads with their defaults. `validate()` also forces `firmware` to lorem when `unlocked` isn't `true`.

`tests/prefs.test.ts` covers:

- a v1 object without the new fields
- invalid values for each
- a stored secret `firmware` with `unlocked` false or missing

The inline pre-paint script in `index.html` doesn't need them.

**Mixed versions:** a tab still running the pre-M10 app (until its service worker update applies) saves prefs without the new fields, which would erase them. That needs two open tabs across an update, and the only loss is the unlock, so it's accepted and not engineered around.

### Preferences panel

While `unlocked`, the back panel shows a **firmware** row in the text section, after the HTML paragraphs switch. It's a radio group of five tiles (lorem, service, quest, hacker, painter), built like the theme and accent tiles: in one tray, the selected tile latched down with its ring mark filled, and key click sounds. Each tile shows its label only, no swatch. While locked, the row is `hidden` (out of the layout and the accessibility tree), so there's no empty slot or disabled control to give it away.

### SW1

While the case is open, each press of SW1 moves to the next firmware (lorem → service → quest → hacker → painter → lorem) and saves it. The first press also unlocks (above).

- The display scrambles to `<Name> firmware` with the tag `n/5`.
- The status region announces "Quest firmware".
- It plays the normal key clicks (when sounds are on) and the usual press animation for a key.
- SW1 never copies anything.

## Boot message

Only when **unlocked and the saved firmware isn't lorem**:

- **On load**, the display shows `Quest firmware` (sentence case, drawn uppercase as always, tag hidden) for 2.5 s. Then it scrambles to its normal resting prompt.
- **Deliberate input skips it:** `pointerdown`, `keydown` or `touchstart` go straight to the prompt. Unlike the idle ticker's wake events, `pointermove`, `wheel` and `focusin` don't count, so an incidental mouse movement doesn't hide the message before anyone reads it.
- The idle ticker can't start during the message.
- The message is visual only and isn't sent to the live region, because announcements on load are unreliable and a timed one would be easy to miss. For screen readers, the Text key grid's accessible name becomes "Amount to copy, quest firmware" while a secret firmware is active. In the tabs layout, the Text tab keeps its plain name.
- Separately, the **idle ticker** always scrolls the active firmware's text instead of lorem.

## Accessibility

- **Two ways in:** the screws for pointers, and the keyboard-only "Open the case" key (see *Keyboard path*). Everything inside works by keyboard.
- **While open:**
  - The front plate is `inert`, so focus can't land on hidden controls.
  - The tab order is SW1 → close case.
  - Escape closes the case. Clicking the table or anywhere outside the tray does nothing.
  - The idle ticker can't start while the case is open: add it to the "busy" checks in `goIdle()`.
- **Announcements** (the existing `role="status"` region):
  - on open: "Case open. Press SW1 to change firmware."
  - on the first SW1 press: "Secret firmwares unlocked. Service firmware."
  - on later SW1 presses: "Quest firmware" (and so on)
  - on close: "Case closed"
- **Reduced motion:** a crossfade instead of the lift and slide (both ways), no LED heartbeat, no scramble.
- **`prefers-contrast: more`:** drop the grain, toolpath and glows; outline every part with a 1 px `--ink` line.
- **`forced-colors: active`:** shadows vanish, so parts get `1px solid CanvasText` borders. SW1, close case and the keyboard key get `ButtonText` borders. The LED uses `Highlight`.
- **Zoom and reflow:** the internals scale with the device as the front panel does, and they're checked at 200 % and 400 % like the rest.
- **Existing tests:** the one-tab-stop checks in `e2e/text.spec.ts` and the ARIA snapshot in `e2e/a11y.spec.ts` (accessibility.md) need updating for the new keyboard key, the last tab stop on the front plate.

## Implementation

- **`src/case/`** (new, lazy): the internals markup and placement (`internals.ts`: `caseMarkup()`, `layoutCase()`, `applyPlacement()`), and open/close (`index.ts`: `mountCase()` → `open()`, `close()`). Styles in `src/styles/case.css` (main CSS).
- **`device.ts`:**
  - Split the chassis into the back shell and front plate.
  - Add the keyboard key.
  - After the fourth `drop`, or from the key, load the chunks and call `openCase()`.
  - Put the screws back when the case closes.
  - Show the boot message, switch the idle ticker's text, and add the open case to `goIdle()`'s checks.
- **`src/firmware/`** (new): the template engine, the salad fallback and the `Firmware` type (`engine.ts`, main bundle), and the four firmwares (templates, slot lists and article tables; lazy, via `index.ts`).
- **`generator.ts`:** `opts.firmware`.
- **`main.ts`:** load the firmware chunk at startup when unlocked, and pass the active `Firmware` to `generate()`.
- **`prefs.ts` / `prefs-dialog.ts`:**
  - the `unlocked` and `firmware` fields
  - the firmware row
  - the "(lorem only)" note on "Start with Lorem ipsum"
- **`sound.ts`:** `caseUnlatch()` and the closing clack.
- **Bench:**
  - every internal part in both themes and states (SW1 at rest, pressed and disabled; LED lit)
  - the keyboard key while focused
  - the reduced-motion, increased-contrast and forced-colors variants

## M10 — Open the case

- Split the chassis into back shell and front plate, with no visual change to the closed device (screenshot-compare against `main`).
- Internals for the wide and single-column layouts (then short landscape), in both themes, on the bench first.
- The reveal and close (slide, unlatch sound, reduced-motion crossfade, focus, announcements), and the keyboard key.
- The template engine and the salad fallback, the four firmwares' templates, slot lists and article tables (written for this, reviewed against the content rules), and both lazy chunks with their loading and failure states.
- SW1 and the unlock, the prefs fields and the firmware row, the boot message and the ticker's text.
- **Unit tests:**
  - Each firmware meets its size and content rules:
    - ≥ 24 templates, every slot list ≥ 12 items, ≥ 60 words for the word keys
    - every template references only existing slots, and gives 6–16 words at both length bounds
    - ASCII only, no duplicates, and every ambiguous article item listed in `articles`
    - a denylist of source-specific names
  - The engine, with a seeded RNG, for every firmware × unit × count and both strategies:
    - no template repeats within a paragraph, including across a bag refill, and no slot item repeats within a sentence
    - `a`/`an` is correct
    - the salad fallback includes a proper noun whenever `proper` isn't empty, and never exceeds 14 words
  - Prefs: `unlocked` and `firmware` validation, including the forced-lorem rule.
- **E2E:**
  - Unscrew all four (with the existing `unscrew` helper in `e2e/polish.spec.ts`, which clicks until the screw falls out). Then: the internals show, the front plate is inert, the device's box is unchanged, and focus is on SW1.
  - The keyboard path: Tab to the last stop, check the key is visible, press Enter, and the case opens with focus on SW1.
  - Opening without pressing SW1, then reloading, leaves everything locked.
  - Press SW1 twice, close the case, copy: the text matches the chosen firmware. Then reload: the boot message shows, the firmware row is there, and a copy still uses the firmware.
  - Escape closes, and focus returns to the active panel's tab stop in both layouts.
  - Reduced motion uses the fade both ways.
  - An axe scan with the case open, in both themes.

**Done when:** in both themes and every layout, the case opens and closes without the device moving, by pointer and by keyboard; the internals read as one believable object lit from the top left; every firmware copies correctly by mouse, touch and keyboard; the unlock survives a reload; and e2e + axe pass in CI.
