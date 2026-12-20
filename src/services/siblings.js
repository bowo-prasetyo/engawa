// Engawa's siblings, Tsugite, Ishizue, Tsumugi and Shikii, live on the same site. Links to
// them are plain navigations, in the visitor's language where the sibling
// has a page for it. They appear on the About page, in the footer of every
// page, and in the introduction each language's page carries for crawlers.
export const SITE = 'https://bowo-prasetyo.github.io/'

export const SIBLINGS = ['tsugite', 'ishizue', 'tsumugi', 'shikii']

// Every app in the family has a page per language, English at the root.
const LANGUAGE_PAGES = { engawa: ['ja', 'id'], tsugite: ['ja', 'id'], ishizue: ['ja', 'id'], tsumugi: ['ja', 'id'], shikii: ['ja', 'id'] }

export function siblingUrl(app, locale = 'en') {
  const base = `${SITE}${app}/`
  return LANGUAGE_PAGES[app]?.includes(locale) ? `${base}${locale}/` : base
}

// Instruments, the page that lists all of Bowo Prasetyo's apps, this family
// and the others. The footer links to it below the siblings: a plain link,
// with no tracking or query parameters, to its page in the visitor's language.
// It has pages in Indonesian and Japanese; any other language gets English.
export const INSTRUMENTS_URL = `${SITE}projects/`
const INSTRUMENTS_PAGES = ['id', 'ja']

export function instrumentsUrl(locale = 'en') {
  return INSTRUMENTS_PAGES.includes(locale) ? `${INSTRUMENTS_URL}${locale}/` : INSTRUMENTS_URL
}
