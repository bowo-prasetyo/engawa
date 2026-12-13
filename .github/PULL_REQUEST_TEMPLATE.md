<!-- Thank you for helping Engawa. Everything here is public: please include no personal details. -->

## What this changes


## Checklists

Tick the sections that apply and delete the rest.

### Commons (`public/data/commons.json`)
- [ ] The place is public and non-commercial, and newcomers are welcome
- [ ] `url` is the organizer's own public https page, and every detail was checked against it
- [ ] No private address, phone number, e-mail address or individual's name anywhere
- [ ] If the place mainly serves children: `"serves_children": true` and no `schedule`
- [ ] If it is a faith community: the listing is an open house or tour for newcomers, not a service, class or invitation to join
- [ ] `last_verified` is the date I checked the page

### Wisdom cards (`public/data/prompts.json`)
- [ ] Gentle, open-ended, non-religious, and never asks for disclosure of trauma
- [ ] English, Japanese and Indonesian present (or I have said which need help)

### Translations (`src/i18n/*.js` or data text)
- [ ] Written or reviewed by a fluent speaker (say which language you are fluent in)
- [ ] Follows the voice in `docs/TRANSLATING.md`; placeholders kept
- [ ] Safety text (support page, crisis notes, helplines) translated literally

### Lit hours (`public/data/hours.json`)
- [ ] Evening for the region it serves; no overlap (the validator checks)
- [ ] `label` and `place` in all three languages; `references` for hours anchored to UTC

### Helplines (`public/data/support.json`)
- [ ] Official `source` page (https), and every number and hour checked against it
- [ ] `dial` holds the exact digits to call
- [ ] `last_verified` is the date of the check

### Code
- [ ] `npm run check` passes (and `npm run fonts` if app text changed)
- [ ] No new requests to other sites, no tracking, no new connection between visitors
