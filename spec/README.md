# Lipsum — Spec

A small, client-side-only web app that copies lorem ipsum placeholder text to the clipboard. You choose the amount by hovering over (or tapping) a stack of bars, an interaction modeled on the macOS menu-bar app _Little Ipsum_.

Served at **https://nathan-long.com/lipsum/** from GitHub Pages: the project page `username.github.io/lipsum`, reached through the custom domain set on the user site.

## Documents

| File                               | Contents                                                                                     |
| ---------------------------------- | -------------------------------------------------------------------------------------------- |
| [architecture.md](architecture.md) | Stack, tooling, project layout, build and deploy                                             |
| [behavior.md](behavior.md)         | UI, interaction (mouse, touch, keyboard), text generation, preferences, offline              |
| [design.md](design.md)             | Visual direction: aluminum, keycaps, display; materials, tokens, type, whimsy                |
| [data.md](data.md)                 | The **Data** tab: fake names, contact info and addresses                                     |
| [accessibility.md](accessibility.md) | Accessibility audit: automated checks, findings, the manual VoiceOver script            |
| [plan.md](plan.md)                 | Development milestones, in order, with done criteria                                         |
| [extras.md](extras.md)             | Easter eggs beyond v1: open the case (internals, secret firmwares), M10                      |
| [future.md](future.md)             | Ideas beyond the initial build: records, configurable counts, more data types, other locales |

## Decisions so far

| Topic          | Decision                                                                                                                                                                                                         |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stack          | Vite + vanilla TypeScript, no UI framework                                                                                                                                                                       |
| Hosting        | GitHub Pages, deployed by GitHub Actions; Vite `base: '/lipsum/'`                                                                                                                                                |
| Mouse          | Hovering highlights an amount; clicking copies it                                                                                                                                                                |
| Touch          | Tapping selects an amount (shown on the display) and raises a round accent-colored **copy** key that makes the intent explicit. The device always fits the screen, so drag-to-select never fights page scrolling |
| v1 scope       | Preferences, keyboard/screen-reader support, offline/installable (PWA)                                                                                                                                           |
| Counts         | 5 words / 5 sentences / 4 paragraphs as the default layout. Making them configurable is a future idea                                                                                                            |
| Lengths        | Sentences are 6–14 words; paragraphs are 4–7 sentences. The secret firmwares' templates may run to 16 words ([extras.md](extras.md))                                                                             |
| Words output   | Title Case (every word capitalized), no trailing punctuation                                                                                                                                                     |
| Icon / favicon | Nathan designs them during M7 (PWA); placeholders until then                                                                                                                                                     |
| Analytics      | None                                                                                                                                                                                                             |
| Look & feel    | A hardware instrument in the spirit of teenage engineering: aluminum chassis, keycaps that press, black display, signal-orange accent, Scandinavian restraint, a little whimsy (design.md)                       |
| Tabs           | **Text** (lorem ipsum bars) and **Data** (fake values); active tab in the URL hash                                                                                                                               |
| Data tab       | US only. One click copies one value, previewed in its row. v1 covers Person & contact and Address                                                                                                                |
| Data safety    | Only reserved values: `example.com/.net/.org` emails, `555-0100`–`0199` phone numbers, invented streets                                                                                                          |
| Scope          | The initial build is M0–M9. Records (whole fake people) and other ideas are deferred to [future.md](future.md); there is no JSON/CSV output in v1                                                                |
| Themes         | **Silver** (aluminum + cream keys) and **graphite** (mid-gray aluminum + near-black keys)                                                                                                                        |
| Fonts          | **Jost** for labels, **Departure Mono** for the display; self-hosted, subset WOFF2                                                                                                                               |
| Accent         | Orange (default), navy or ochre, each tuned per theme to pass contrast                                                                                                                                           |
| Accessibility  | WCAG 2.2 AA. ARIA semantics, keyboard support and e2e/axe tests are built in M3, not bolted on later; M5 is an audit pass                                                                                        |

## Open questions

None right now.
