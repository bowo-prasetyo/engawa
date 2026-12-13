# Contributing to Engawa

Thank you for wanting to help. Engawa is a small, quiet project kept by one maintainer, so changes are reviewed slowly and carefully. Most contributions are plain JSON files: no programming needed.

Everything in an issue or pull request is **public**. Please never include your own or anyone else's personal details: no private addresses, phone numbers, e-mail addresses, or stories about identifiable people.

Engawa is not a crisis service. If you are struggling, please use the "Need support now?" page in the app.

## Ways to help

| You want to… | Edit | Read |
|---|---|---|
| [Suggest a place for the Commons](#suggest-a-place) | `public/data/commons.json` | below |
| [Add or improve a wisdom card](#wisdom-cards) | `public/data/prompts.json` | below |
| [Translate or review a translation](#translations) | `src/i18n/*.js` and the data files | [docs/TRANSLATING.md](docs/TRANSLATING.md) |
| [Propose a lit hour for the tea house](#lit-hours) | `public/data/hours.json` | DESIGN.md §3.3, §7.2 |
| [Correct or add a helpline](#helplines) | `public/data/support.json` | DESIGN.md §6.1, §7.5 |
| Fix a bug or improve the code | `src/` | [docs/DESIGN.md](docs/DESIGN.md) and the phase notes |

If you are not comfortable with pull requests, open an issue with the matching form instead and the maintainer will make the change. The forms label issues `commons`, `translation` or `support`, so you can also browse open work by label.

## Suggest a place

The Commons lists welcoming real-world places for people who would like company: community gardens, community meals, volunteer groups, tea gatherings, libraries, community centres and walking groups. Engawa only links to the organizer's public page.

**A place can be listed only if:**

* it is **public and non-commercial**: run by a community group, non-profit, school, library or local government, not a shop, café or paid class;
* it has a **public https page** run by the organizer (a website or an official page), which is the source for every detail;
* newcomers are genuinely welcome; and
* you know the place, and have checked its page recently.

**Faith communities** (mosques, churches, temples, shrines and others, of any religion) can be listed when they hold an event open to newcomers of any background, such as an open house or a guided tour for first-time visitors. List that event, not worship services, religious classes, or anything that asks visitors to join or convert, and describe it plainly, in the organizer's own terms. Use `"kind": "faith"`.

**Never include** a private address, a phone number, an e-mail address, or the name of an individual. Link to the organizer's page instead.

**Places that mainly serve children** (for example *kodomo shokudo*) set `"serves_children": true` and must not show a schedule, so the listing never says when children will be there.

An entry looks like this (all text fields need at least English; add Japanese and Indonesian if you can):

```json
{
  "id": "jp-tokyo-example-garden",
  "name": { "en": "Example Community Garden", "ja": "例のコミュニティガーデン" },
  "kind": "garden",
  "city": { "en": "Tokyo", "ja": "東京" },
  "country": "JP",
  "url": "https://example.org/",
  "description": { "en": "Open volunteer mornings; newcomers welcome." },
  "languages": ["ja"],
  "schedule": { "en": "First Sunday of the month, morning" },
  "non_commercial": true,
  "serves_children": false,
  "last_verified": "2026-12-01"
}
```

* `kind` is one of `garden`, `diner`, `volunteer`, `tea`, `library`, `community-center`, `walk`, `faith`, `other`.
* `languages` and `schedule` are optional. `description` is at most 300 characters.
* `last_verified` is the date you checked the organizer's page.
* Listings not re-checked for 12 months are shown as "may be out of date"; after 18 months they are hidden until someone checks them again. Re-checking a place and updating `last_verified` is a very welcome contribution.

## Wisdom cards

Cards are gentle, open-ended questions or thoughts. They are universal and non-religious, and never ask people to disclose trauma. Every card needs English, Japanese and Indonesian (`text.en`, `text.ja`, `text.id`), each at most 280 characters. If you cannot write all three, open a pull request with what you have and say which languages need help.

## Translations

See [docs/TRANSLATING.md](docs/TRANSLATING.md). The Japanese and Indonesian text was reviewed by a fluent speaker (the maintainer) on 2026-12-13. A second, independent review by another fluent speaker is still very welcome, especially of the support, crisis and passphrase text, and every new or changed string needs review in context.

## Lit hours

A lit hour should fall in the evening for the region it serves, must not overlap another lit hour, and needs `label` and `place` in all three languages. Hours anchored to UTC should list two to four `references` (well-known cities) so visitors see familiar local times. `npm run validate:data` checks overlaps in both winter and summer.

## Helplines

Helplines are shown to people who may be in crisis, so they have the strictest rules:

* every number and hour must be checked against the organization's **official** page, given as `source` (https);
* `dial` holds the exact digits a phone should call;
* `last_verified` is the date of that check, and entries older than six months fail the build until re-checked.

About a month before a helpline's six-month deadline, a weekly workflow opens a **Re-check helplines** issue labelled `support`, listing each helpline, its deadline and its official source. Re-checking one and updating `last_verified` is a very welcome contribution; please say in the issue which one you are taking.

A maintainer verifies every change against the source before merging, and a second person also checks it whenever one is available.

## Checks

With Node.js 22:

```bash
npm install
npm run check
```

This validates the data files, runs the tests and builds the site. If you change any text that appears in the app, also run `npm run fonts` (needs Python with `fonttools` and `brotli`) so the bundled font covers every character; a test will remind you.

## Licence

By contributing you agree that your contribution is licensed under the [Mozilla Public License 2.0](LICENSE), like the rest of Engawa.
