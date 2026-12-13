# Phase 4 Implementation Notes: Commons & Localization

This note records how Phase 4 of [DESIGN.md](DESIGN.md) is built.

## Scope

| Item | Where |
|---|---|
| Commons directory: filters by country and kind, freshness, child-safety display | `src/views/CommonsView.vue`, `src/services/commons.js`, route `/#/commons` |
| Commons data, empty until people who know places contribute them | `public/data/commons.json` |
| Validation: allowed fields only, no contact details, child-safety and freshness rules | `validateCommons` in `scripts/validate-data.js` |
| Threshold path and header link; the "conversation" mood points to the Commons | `src/views/ThresholdView.vue`, `src/components/AppHeader.vue`, `src/i18n/*.js` |
| Contributor guide | `CONTRIBUTING.md` |
| Translator guide | `docs/TRANSLATING.md` |
| Pull request checklists and issue forms | `.github/PULL_REQUEST_TEMPLATE.md`, `.github/ISSUE_TEMPLATE/` |
| Tests | `tests/commons.test.js` |

## Decisions

### The directory starts empty
*Update 2026-12-13: the first entry, Tokyo Camii's guided tour for first-time visitors, has been added by the maintainer, together with the `faith` kind and its rule (DESIGN §3.5).*

The design says the first entries should come from people who know the places. Listing places nobody has vouched for, or copying them from elsewhere, would break the reason the Commons exists. So the page ships with an honest empty state ("Engawa only lists places that someone who knows them has suggested and checked"), general ways to find company nearby (libraries, the local town office, community gardens and walking groups), and a link to how to suggest a place.

### Safety rules are enforced by the validator, not only by review
A reviewer can miss a phone number in a description, so `validate-data.js`:
* rejects any field outside the schema (there is no address, phone or e-mail field to fill);
* rejects text that looks like an e-mail address or a phone number;
* requires `non_commercial: true` and an explicit `serves_children`;
* forbids a `schedule` on places that mainly serve children, and the page shows a note instead.

The phone check is deliberately broad (long runs of digits). A false alarm only means rewording a description.

### Freshness
`freshness()` counts whole calendar months since `last_verified`: 12 or more shows "may be out of date", 18 or more hides the entry. The validator reports both as warnings, not errors, so an old listing never blocks unrelated changes.

### Links out
Each place links only to the organizer's own https page, opened in a new tab with `rel="noopener noreferrer"`; the site-wide `no-referrer` policy also hides where the visitor came from. "How to suggest a place" links to `CONTRIBUTING.md` on GitHub. Nothing is fetched from those sites.

### Localized display
Place text uses the visitor's language when the entry has it, and English otherwise, with a matching `lang` attribute so screen readers pronounce it correctly. Country names, language names and dates come from `Intl`, and lists of languages use `Intl.ListFormat` (日本語、英語; Japanese and English). Filters start at the visitor's own country (Japan for Japanese, Indonesia for Indonesian) only when that country has places.

### Issue forms
Many people who know a good place will never open a pull request, so the "Suggest a place" issue form collects the same facts and three confirmations (public and non-commercial; checked recently; no personal details). Every form reminds people that issues are public. The helpline form opens with the emergency-number note, because someone in crisis may land there.

## How it was checked

* `npm run check`: data validation, 69 unit tests, production build. New tests cover:
  * month counting and the 12- and 18-month boundaries
  * filtering and sorting
  * refusing addresses, e-mail addresses, phone numbers and unknown fields
  * the child-safety and non-commercial rules
  * required fields, kinds, links and dates
  * the warnings
* A Playwright walkthrough on the production build:
  * the empty state
  * fictional places injected by intercepting `commons.json` (in English, in Japanese with the night theme, and in Indonesian on a phone):
    * the expired entry is hidden, the stale one is flagged and the child-serving one shows no schedule
    * filters work, and links use `noopener noreferrer`
    * axe found no violations, with no console errors and no requests to other origins

## Not done here

* Real entries. They need people who know the places (DESIGN.md §11).
* Labels for the issue forms (`commons`, `translation`, `support`) can be created in the repository settings; GitHub ignores labels that do not exist yet.
