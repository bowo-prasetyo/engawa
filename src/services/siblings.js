// Engawa's siblings, Tsugite, Ishizue and Tsumugi, live on the same site. Links to
// them are plain navigations, in the visitor's language where the sibling
// has a page for it (Ishizue has one page for every language).
export const SITE = 'https://bowo-prasetyo.github.io/'

const LANGUAGE_PAGES = { engawa: ['ja', 'id'], tsugite: ['ja', 'id'], ishizue: [], tsumugi: ['ja', 'id'] }

export function siblingUrl(app, locale = 'en') {
  const base = `${SITE}${app}/`
  return LANGUAGE_PAGES[app]?.includes(locale) ? `${base}${locale}/` : base
}
