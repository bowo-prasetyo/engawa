// The session lantern: a warm hue and a poetic alias, kept only in
// sessionStorage so it disappears when the tab closes (design §3.1).
const KEY = 'engawa:lantern'
export const ALIAS_SIZE = 8

function session() {
  try {
    return globalThis.sessionStorage ?? null
  } catch {
    return null
  }
}

function randomInt(max) {
  const buf = new Uint32Array(1)
  globalThis.crypto.getRandomValues(buf)
  return buf[0] % max
}

export function createLantern() {
  // Warm hues only: amber, apricot, rose, soft gold (15–50°).
  return { hue: 15 + randomInt(36), first: randomInt(ALIAS_SIZE), second: randomInt(ALIAS_SIZE) }
}

export function isLantern(value) {
  return (
    value != null &&
    Number.isInteger(value.hue) && value.hue >= 0 && value.hue < 360 &&
    Number.isInteger(value.first) && value.first >= 0 && value.first < ALIAS_SIZE &&
    Number.isInteger(value.second) && value.second >= 0 && value.second < ALIAS_SIZE
  )
}

export function loadLantern() {
  try {
    const saved = JSON.parse(session()?.getItem(KEY) ?? 'null')
    if (isLantern(saved)) return saved
  } catch {
    // fall through to a fresh lantern
  }
  return relightLantern()
}

export function relightLantern() {
  const lantern = createLantern()
  try {
    session()?.setItem(KEY, JSON.stringify(lantern))
  } catch {
    // sessionStorage unavailable: the lantern simply lasts for this page view
  }
  return lantern
}

/** Format the alias for a locale's word order, e.g. "Evening Rain" / "Hujan Senja". */
export function lanternAlias(lantern, words) {
  return words.format
    .replace('{first}', words.first[lantern.first])
    .replace('{second}', words.second[lantern.second])
}
