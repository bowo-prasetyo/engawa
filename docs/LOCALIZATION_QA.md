# Localization quality assurance

This checklist complements automated checks. It does not replace review by fluent speakers.

## Recorded review status

- **2026-12-13:** The project maintainer reviewed both Japanese (`ja`) and Indonesian (`id`) translations.
- This is a maintainer review record, not an assertion of independent native-speaker certification. Keep the locale-specific fluent-review checks below open until that separate review is completed and recorded.
- Review of future edits must be recorded separately; this status does not automatically cover later changes.

## Automated gates

- [ ] `npm run validate:data` passes.
- [ ] `npm run i18n:report` has been reviewed; every missing optional translation is intentional.
- [ ] `npm test` passes, including recursive array/placeholder checks, locale detection, switching, document language and Intl formatting.
- [ ] `npm run build` passes.
- [ ] Font subset tests cover the glyphs used by Japanese strings.

## Manual review for each locale

- [ ] A fluent reviewer compared every changed string with English for meaning, tone and completeness.
- [ ] Crisis/emergency guidance, support contacts, phone labels/hours, privacy, encryption, consent and irreversible actions received explicit review.
- [ ] Japanese uses the agreed polite style, punctuation and range mark; Indonesian uses friendly standard language and the agreed glossary.
- [ ] Official organization and service names remain recognizable; do not invent localized legal names.
- [ ] Browser locale detection and manual switching work without a reload; the root document `lang` follows the active locale.
- [ ] Page titles, accessible names, screen-reader announcements and link context are understandable in each language.
- [ ] Long translations, narrow viewports, text zoom and keyboard focus do not clip or obscure content.
- [ ] Dates, times, numbers, language names and lists follow locale conventions.
- [ ] Any English fallback is deliberate and recorded in the pull request.

## Review record

Record locale, reviewer, review date, scope, and unresolved issues in the pull request. A green CI run proves structural consistency only; it does not certify translation accuracy or cultural appropriateness.
