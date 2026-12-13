// Crisis and support resources from /data/support.json (design §6.1, §7.5).
// Only entries a maintainer has checked against an official source
// (verified: true) are ever shown.
import { dataUrl } from '../i18n/pages.js'
export const REGIONS = ['ALL', 'JP', 'ID']

export async function loadSupport(fetcher = globalThis.fetch) {
  const response = await fetcher(dataUrl('support.json'))
  if (!response.ok) throw new Error(`Could not load support resources (${response.status})`)
  return response.json()
}

/** Verified entries for a region; international entries are always included. */
export function verifiedFor(resources, region) {
  return resources.filter(
    (r) => r.verified === true && (region === 'ALL' || r.country === region || r.country === 'INTL'),
  )
}
