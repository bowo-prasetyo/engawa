# Localization quality assurance

This checklist complements automated checks. It does not replace review by fluent speakers.

## Recorded review status

- **2026-12-13:** The project maintainer, who is fluent in both Japanese (`ja`) and Indonesian (`id`), reviewed both translations. Fluent-speaker review is complete for both locales.
- A second, independent reviewer is welcome as additional quality assurance, but is not a prerequisite or an outstanding release gate.
- Review future edits separately; this review record does not automatically cover later changes.

## Automated gates

- [ ] `npm run validate:data` passes.
- [ ] `npm run i18n:report` has been reviewed; every missing optional translation is intentional.
- [ ] `npm test` passes, including recursive array/placeholder checks, locale detection, switching, document language and Intl formatting.
- [ ] `npm run build` passes.
- [ ] Font subset tests cover the glyphs used by Japanese strings.

## Manual review for each locale

- [x] The existing Japanese and Indonesian translations received a fluent-speaker review against the English source (2026-12-13). For future changes, a fluent reviewer must compare changed strings with English for meaning, tone and completeness.
- [ ] For future changes, explicitly review any affected crisis/emergency guidance, support contacts, phone labels/hours, privacy, encryption, consent and irreversible actions.
- [ ] Japanese uses the agreed polite style, punctuation and range mark; Indonesian uses friendly standard language and the agreed glossary.
- [ ] Official organization and service names remain recognizable; do not invent localized legal names.
- [ ] Browser locale detection and manual switching work without a reload; the root document `lang` follows the active locale.
- [ ] Page titles, accessible names, screen-reader announcements and link context are understandable in each language.
- [ ] Long translations, narrow viewports, text zoom and keyboard focus do not clip or obscure content.
- [ ] Dates, times, numbers, language names and lists follow locale conventions.
- [ ] Any English fallback is deliberate and recorded in the pull request.

## Review record

Record locale, reviewer, review date, scope, and unresolved issues in the pull request. The 2026-12-13 fluent-speaker review by the maintainer covers the existing Japanese and Indonesian translations; any later edits require a new review record. A green CI run proves structural consistency only; it does not certify translation accuracy or cultural appropriateness.
