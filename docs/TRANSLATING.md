# Translator Guide

Engawa speaks English, Japanese and Indonesian. This guide is for anyone reviewing those translations or adding a new language. Reviews by fluent speakers are essential. On 2026-12-13, the project maintainer—who is fluent in both Indonesian and Japanese—reviewed the Japanese and Indonesian translations. The fluent-speaker review for both locales is complete. A second, independent reviewer would provide additional assurance, but is not a prerequisite for treating this review as complete. Passing automated checks must not be treated as proof of linguistic quality; future translation changes still need review in context.

## Where the text lives

| What | File | Notes |
|---|---|---|
| Interface text | `src/i18n/en.js`, `ja.js`, `id.js` | One file per language, same keys in each |
| Search results and link previews | `meta.title`, `meta.description`, `meta.noscript` in the same files | Seen before anyone opens the app; keep the title within 60 characters and the description within 160 (tests check) |
| Wisdom cards | `public/data/prompts.json` | `text.en`, `text.ja`, `text.id` |
| Lit hours | `public/data/hours.json` | `label`, `place`, `references[].name` |
| Helplines | `public/data/support.json` | Names, labels and hours; follow the helpline rules in CONTRIBUTING.md |
| Commons | `public/data/commons.json` | Names and descriptions; English is required, others optional |

English is the reference. If a key is missing in another language the app falls back to English. Tests recursively check object keys, every array element, non-empty strings and exact `{placeholders}`. The localization coverage report also lists optional data fields that will fall back to English; those fallbacks must be intentional and recorded during review.

## Voice

Engawa should sound like a calm, kind host on a veranda: warm, plain and unhurried.

* **Gentle, never pushy.** Invite rather than instruct ("You are welcome to…", not "You must…"). No exclamation marks, urgency or marketing language.
* **Plain words.** Short sentences. Avoid technical terms unless the reader needs them (the passphrase lock is the main exception, and there accuracy matters more than poetry).
* **Honest.** Never promise more than the app does: it does not connect visitors, does not watch over anyone, and cannot recover a forgotten passphrase. Keep those statements exact.
* **Non-religious and universal.** Cards and greetings should suit anyone.
* **Safety text is literal.** For the support page, crisis notes and helplines, translate the meaning precisely; do not soften or shorten it.

### Japanese

* Use polite です・ます style, soft rather than formal (avoid 敬語 that feels like customer service, and avoid casual だ・である).
* The app uses 縁側 for the name; keep it as is. Current terms: 日記 (journal), 茶室 (tea house), 灯りの時間 (lit hours), 集いの場 (the commons), 合言葉 (passphrase). If a different term reads more naturally (for example パスフレーズ), say so in your review.
* Use full-width punctuation (、。「」（）) and the wave dash for ranges (21:00〜22:00).
* 端末 is used for "device" throughout.

### Indonesian

* Use friendly, everyday standard Indonesian with **kamu**, not *Anda*: the tone is a kind neighbour, not a government form.
* Current terms: *jurnal* for the feature, *renungan* for an individual personal reflection/entry (avoid switching casually to *catatan*), *musim gugur* for “autumn” (do not shorten the season name to *gugur* on its own), *rumah teh*, *jam menyala* (lit hours), *ruang bersama* (the commons), and *frasa sandi* (passphrase). *Kata sandi* is more familiar but suggests a short password; reviewers are welcome to weigh in.
* Times use a full stop (21.00) as Indonesian style does; the app formats times with `Intl`, so only hand-written times in text need care.

## Placeholders and formatting

* Keep `{placeholders}` exactly as they are, but move them wherever the sentence needs them: `'{time} in {place}'` becomes `'{place}では{time}'` in Japanese.
* Dates, times, numbers, country and language names are formatted by the browser (`Intl`) and do not need translating.
* Arrays must keep their length and meaning (for example the lantern words and the About page privacy list). Each element is checked independently for placeholders and empty strings.

## Checking your work

```bash
npm install
npm run fonts   # the serif font is subset; this adds any new characters
npm run check   # data validation, tests (including key and placeholder checks) and build
npm run dev     # then switch the language in the header
```

If you cannot run these, open a pull request anyway; CI runs the same checks.

## Adding a new language

This is a larger change, so please open an issue first. It needs:

1. A new `src/i18n/<code>.js` with every key, imported in `src/i18n/index.js`.
2. The language added to `DICTIONARIES` (and its `og:locale`, such as `pt_BR`, to `OG_LOCALE`) in `scripts/locale-pages.js`, which gives it its own page at `./<code>/` with `hreflang` links and a sitemap entry (design §7.7).
3. The language added to `LANGUAGES` in `scripts/validate-data.js`, and every required text in `prompts.json` and `hours.json` translated (the validator will list what is missing).
4. Font support. The bundled Shippori Mincho subset covers Latin and Japanese only. A language in another script needs a suitable open-licence font, subset in `scripts/subset-fonts.py`.
5. A fluent-speaker review before release. A second, independent reviewer is recommended for additional assurance, but is not a mandatory release gate.

## Review record

- **2026-12-13 — Japanese (`ja`) and Indonesian (`id`):** reviewed by the project maintainer, who is fluent in both languages. The fluent-speaker review is complete for both locales. A second independent review is optional additional assurance, not an outstanding requirement. Subsequent translation changes—especially to crisis/emergency instructions, helpline information, privacy/encryption limitations, consent or irreversible actions—must be reviewed and recorded separately.
- For future reviews, record the locale, reviewer, date, files/sections reviewed, and unresolved questions in the pull request. Reviewers should compare meaning against English, then assess natural phrasing in context. Give priority to crisis and emergency instructions, helpline names and hours, privacy/encryption limitations, consent, and irreversible actions. Automated tests cannot perform this review.
