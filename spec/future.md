# Future Ideas

These are **not part of the initial build** (M0–M9). They're collected here so they don't creep into v1 scope. Each one needs its own design pass before it moves into [plan.md](plan.md).

## Records

Copy a whole consistent fake person: name, email, phone, company, job title and address, all belonging together. For example, the email derives from the name, and the phone's area code matches the address's state.

- **Groundwork already in v1:** the Data tab's generators are built on `makePerson(rng)` and `makeAddress(rng)` (see [data.md](data.md)). That makes records mostly a formatting layer on top of them.
- **Open questions:**
  - Output format(s): JSON, CSV, or something else, and where the choice lives (a preference, or a control on the tab).
  - How many records per copy: one, or a count picker like the Text tab's keys.
  - Field names and their order.
  - Where it lives in the UI: a third tab, or a section of the Data tab.

## Configurable counts (Text tab)

Let users change the 5 words / 5 sentences / 4 paragraphs layout. v1 keeps those counts as constants in one place to make this easy later.

## More data types

- **Web & IDs:** URL, domain, UUID, IPv4 (documentation-only ranges such as `192.0.2.0/24`), hex color, slug.
- **Dates, numbers & money:** date, time, ISO timestamp, birthday, price, integer, percentage, and published test card numbers (e.g. `4242 4242 4242 4242`).

## Other locales

UK, Canada and more for the Data tab: name lists, address formats, postal codes, and reserved phone ranges per country.
