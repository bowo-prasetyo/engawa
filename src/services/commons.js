// The Neighborhood Commons (design §3.5, §7.4): a community-curated list of
// welcoming real-world places, read from /data/commons.json. Engawa only
// points to organizers' public pages; it never hosts conversation itself.
import { dataUrl } from '../i18n/pages.js'

export const KINDS = ['garden', 'diner', 'volunteer', 'tea', 'library', 'community-center', 'walk', 'faith', 'other']

/** Entries not re-checked for this long are marked "may be out of date"… */
export const STALE_AFTER_MONTHS = 12
/** …and after this long they are hidden until someone checks them again. */
export const HIDE_AFTER_MONTHS = 18

let cache = null

export async function loadCommons(fetcher = globalThis.fetch) {
  if (cache) return cache
  const response = await fetcher(dataUrl('commons.json'))
  if (!response.ok) throw new Error(`Could not load the commons (${response.status})`)
  cache = await response.json()
  return cache
}

/** Whole calendar months from one ISO date to another day. */
export function monthsSince(isoDate, today = new Date()) {
  const [y, m, d] = isoDate.split('-').map(Number)
  let months = (today.getFullYear() - y) * 12 + (today.getMonth() + 1 - m)
  if (today.getDate() < d) months--
  return months
}

/** 'fresh', 'stale' (shown with a note) or 'expired' (hidden). */
export function freshness(entry, today = new Date()) {
  const months = monthsSince(entry.last_verified, today)
  if (months >= HIDE_AFTER_MONTHS) return 'expired'
  if (months >= STALE_AFTER_MONTHS) return 'stale'
  return 'fresh'
}

/** Entries to show for a country and kind ('ALL' for any), freshest first. */
export function placesFor(entries, { country = 'ALL', kind = 'ALL', today = new Date() } = {}) {
  return entries
    .filter((e) => e.non_commercial === true)
    .filter((e) => freshness(e, today) !== 'expired')
    .filter((e) => country === 'ALL' || e.country === country)
    .filter((e) => kind === 'ALL' || e.kind === kind)
    .sort((a, b) => b.last_verified.localeCompare(a.last_verified) || a.id.localeCompare(b.id))
}

/** Countries that have at least one place to show, for the filter. */
export function countriesIn(entries, today = new Date()) {
  return [...new Set(placesFor(entries, { today }).map((e) => e.country))].sort()
}

/** Where people learn how to suggest a place (CONTRIBUTING.md in the repository). */
export const SUGGEST_URL = 'https://github.com/bowo-prasetyo/engawa/blob/main/CONTRIBUTING.md#suggest-a-place'
