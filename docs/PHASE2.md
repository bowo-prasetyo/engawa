# Phase 2 Implementation Notes: The Tea House (Shared Hours)

This note records how Phase 2 of [DESIGN.md](DESIGN.md) is built and where it adds detail to the design.

## Scope

Included, per DESIGN.md §10 Phase 2:

| Item | Where |
|---|---|
| Lit-hour schedule with validation | `public/data/hours.json`, `validateHours` in `scripts/validate-data.js` |
| Lit hours, breath phase, bells, card of the evening, `.ics` export | `src/services/hours.js` |
| Tea House view: hearth, breathing guide, card, "pour a cup", schedule | `src/views/TeaHouseView.vue`, route `/#/teahouse` |
| Singing-bowl bell and pouring sound | `bell()` and `pour()` in `src/services/audio.js`, exposed by `useSoundscape` |
| Threshold shows the current or next lit hour | `src/views/ThresholdView.vue`, `src/composables/useLitHours.js` |
| "Veranda" and "later season" wording removed; the "conversation" mood mentions the tea house, the journal and a future list of real places | `src/i18n/*.js` |
| Tests: breath, DST, day boundaries, weekdays, bells, card, `.ics`, validation, device time zones | `tests/hours.test.js` |

Nothing in the tea house sends or receives anything. It reads the device clock and the public `hours.json`, which is precached for offline use like the other data files.

## Decisions

### No time-zone library
`Intl.DateTimeFormat` with `formatToParts` gives the wall-clock time for any IANA zone. To turn a wall time in a zone into UTC, `zonedTimeToUtc` guesses with the offset at the naive UTC time, then corrects once with the offset at the result. This is exact everywhere except in the hour a clock skips or repeats, which a lit hour should not be scheduled in.

### Occurrences, not "today's" lit hour
`occurrences(hour, from, to)` lists every start in a window, walking the days of the lit hour's own calendar and checking `days` in that zone. Everything else (`currentLitHour`, `nextLitHour`, the schedule list) is built on it, so a lit hour that crosses midnight UTC, or whose day differs between its zone and the visitor's, needs no special case.

### Same results on every device
Every function takes the moment as milliseconds since the epoch and never reads the device's own time zone. A test runs the same code in Node child processes with `TZ=Asia/Tokyo`, `TZ=America/New_York` and `TZ=Pacific/Kiritimati` and checks the results match. The local zone is used only to *display* times.

### Breath animation
A `requestAnimationFrame` loop sets one CSS variable, `--level`, on the hearth. CSS turns it into scale and opacity; with reduced motion only the opacity changes. Browsers pause `requestAnimationFrame` in hidden tabs, so it costs nothing in the background. The words "Breathe in / Hold / Breathe out" are shown on screen but hidden from screen readers unless the visitor ticks "Announce each breath", which adds a live region. The choice is remembered.

### Bells
Bells ring only while the visitor has sound playing. One timer looks for the next bell (in the current lit hour, or the start of the next one) and wakes at least every 30 seconds to re-check, since timers in background tabs are throttled. It is also recalculated when the tab becomes visible. A bell that was missed while the tab was asleep is not rung late.

### Card of the evening
During a lit hour the card is `prompts[fnv1a("2026-12-13T12:00Z") mod n]`. "Draw another for yourself" replaces it locally until the lit hour changes. Outside lit hours the room shows the daily card, the same as the journal.

### Calendar file
`toIcs` writes one recurring event per lit hour: `DTSTART` in UTC, `DURATION`, and `RRULE:FREQ=DAILY` (or `WEEKLY;BYDAY=…`, with weekdays shifted when the zone's date differs from UTC's). Lines are folded at 75 octets and text is escaped as RFC 5545 requires. Writing times in UTC keeps the file small and avoids a `VTIMEZONE` block; the cost is that a lit hour in a zone with daylight saving would move by an hour in the calendar twice a year. None of the current lit hours (Tokyo, Jakarta, and the two anchored to UTC) observe daylight saving. If one is added that does, the file should switch to `TZID` with a `VTIMEZONE`.

### Overlap check
The validator converts every lit hour to UTC occurrences over two fortnights, one in January and one in July, and fails if any two overlap. Checking both catches lit hours that only collide while daylight saving is in effect.

### Font subset
Lit-hour labels and places appear in serif headings, so `scripts/subset-fonts.py` and the font test now include `hours.json`.

## How it was checked

* `npm run check`: data validation, 46 unit tests, production build.
* A Playwright walkthrough against the production build with a fixed clock: lit (Tokyo, English), resting (New York, dark theme), the World hour (Jakarta, Indonesian, reduced motion) and the Indonesian evening on a phone (Tokyo, Japanese). In each case: status line, card heading, schedule in local time, breath stage changes, pour ripple, `.ics` download content, axe (WCAG 2.2 AA) with no violations, no console errors and no requests to other origins.

## Not done here

* Lit hours for other regions (DESIGN.md §11): adding one is a pull request to `hours.json`. (The Americas hour, 02:00–03:00 UTC, was added after Phase 2 shipped, together with reference cities: hours anchored to UTC are named by a few cities' local times instead of "in UTC". The browser computes each city's time with `Intl`, so daylight saving needs no upkeep. Spaces inside each city's text are non-breaking, so on a phone a line breaks only between cities.)
* ~~Fluent-speaker review of the Japanese and Indonesian tea-house text.~~ Done 2026-12-13 as part of the full translation review (see [TRANSLATING.md](TRANSLATING.md)).
