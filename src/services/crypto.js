// Journal passphrase lock (design §3.2, Phase 3), built only on WebCrypto.
//
// Envelope encryption:
//   passphrase --PBKDF2-SHA-256--> wrapping key --AES-GCM--> journal key
//   journal key --AES-GCM (AAD = entry id)--> each entry
// The journal key is random, so changing the passphrase only re-wraps it,
// and a wrong passphrase is detected because the wrapped key fails to
// authenticate. Nothing here is ever sent anywhere.

export const LOCK_VERSION = 1
export const KDF_ITERATIONS = 600_000 // OWASP 2023 guidance for PBKDF2-HMAC-SHA256
export const MIN_ITERATIONS = 1_000 // only tests go this low; files are checked against the range
export const MAX_ITERATIONS = 10_000_000 // refuse files that would freeze the page
export const MIN_PASSPHRASE_LENGTH = 8
const KEY_AAD = 'engawa-journal-key'
const MAX_SEALED_LENGTH = 300_000 // base64 of 50,000 characters of text plus mood and card

export class WrongPassphraseError extends Error {
  constructor() {
    super('The passphrase did not open the journal')
    this.name = 'WrongPassphraseError'
  }
}

const subtle = () => globalThis.crypto.subtle
const encoder = new TextEncoder()
const decoder = new TextDecoder()

export function toBase64(bytes) {
  let binary = ''
  const view = new Uint8Array(bytes)
  for (let i = 0; i < view.length; i += 0x8000) binary += String.fromCharCode(...view.subarray(i, i + 0x8000))
  return btoa(binary)
}

export function fromBase64(text) {
  const binary = atob(text)
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i)
  return out
}

function randomBytes(n) {
  return globalThis.crypto.getRandomValues(new Uint8Array(n))
}

/** The same passphrase typed on different keyboards should give the same key. */
export function normalizePassphrase(passphrase) {
  return String(passphrase).normalize('NFC')
}

export function isAcceptablePassphrase(passphrase) {
  return [...normalizePassphrase(passphrase)].length >= MIN_PASSPHRASE_LENGTH
}

async function wrappingKey(passphrase, salt, iterations) {
  const material = await subtle().importKey('raw', encoder.encode(normalizePassphrase(passphrase)), 'PBKDF2', false, ['deriveKey'])
  return subtle().deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

async function wrap(rawKey, passphrase, iterations) {
  const salt = randomBytes(16)
  const iv = randomBytes(12)
  const kek = await wrappingKey(passphrase, salt, iterations)
  const data = await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode(KEY_AAD) }, kek, rawKey)
  return {
    version: LOCK_VERSION,
    kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations, salt: toBase64(salt) },
    wrappedKey: { iv: toBase64(iv), data: toBase64(data) },
  }
}

function importJournalKey(raw, extractable = false) {
  return subtle().importKey('raw', raw, { name: 'AES-GCM' }, extractable, ['encrypt', 'decrypt'])
}

/** Check that a lock record (from this device or a file) is well formed. */
export function isLock(lock) {
  const it = lock?.kdf?.iterations
  return (
    lock?.version === LOCK_VERSION &&
    lock.kdf.name === 'PBKDF2' &&
    lock.kdf.hash === 'SHA-256' &&
    Number.isInteger(it) &&
    it >= MIN_ITERATIONS &&
    it <= MAX_ITERATIONS &&
    typeof lock.kdf.salt === 'string' &&
    typeof lock.wrappedKey?.iv === 'string' &&
    typeof lock.wrappedKey?.data === 'string' &&
    lock.wrappedKey.data.length < 200
  )
}

/** Create a new journal key protected by a passphrase. Returns the record to store and the usable key. */
export async function createLock(passphrase, { iterations = KDF_ITERATIONS } = {}) {
  if (!isAcceptablePassphrase(passphrase)) throw new Error('Passphrase is too short')
  const raw = randomBytes(32)
  try {
    const lock = await wrap(raw, passphrase, iterations)
    return { lock, key: await importJournalKey(raw) }
  } finally {
    raw.fill(0)
  }
}

async function unwrapRaw(lock, passphrase) {
  if (!isLock(lock)) throw new Error('Not an Engawa lock')
  const kek = await wrappingKey(passphrase, fromBase64(lock.kdf.salt), lock.kdf.iterations)
  try {
    return new Uint8Array(
      await subtle().decrypt(
        { name: 'AES-GCM', iv: fromBase64(lock.wrappedKey.iv), additionalData: encoder.encode(KEY_AAD) },
        kek,
        fromBase64(lock.wrappedKey.data),
      ),
    )
  } catch {
    throw new WrongPassphraseError()
  }
}

/** Open a lock with its passphrase. Throws WrongPassphraseError. The key cannot be exported. */
export async function openLock(lock, passphrase) {
  const raw = await unwrapRaw(lock, passphrase)
  try {
    return await importJournalKey(raw)
  } finally {
    raw.fill(0)
  }
}

/** Protect the same journal key with a new passphrase. */
export async function rewrapLock(lock, oldPassphrase, newPassphrase, { iterations = lock.kdf?.iterations ?? KDF_ITERATIONS } = {}) {
  if (!isAcceptablePassphrase(newPassphrase)) throw new Error('Passphrase is too short')
  const raw = await unwrapRaw(lock, oldPassphrase)
  try {
    return await wrap(raw, newPassphrase, iterations)
  } finally {
    raw.fill(0)
  }
}

/**
 * Encrypt an entry's private fields. The id and dates stay readable so the
 * journal can be sorted and merged while locked; the id is bound to the
 * ciphertext, so sealed contents cannot be swapped between entries.
 */
export async function sealEntry(key, entry) {
  const iv = randomBytes(12)
  const payload = encoder.encode(JSON.stringify({ text: entry.text, mood: entry.mood ?? null, promptId: entry.promptId ?? null }))
  const data = await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode(entry.id) }, key, payload)
  return { id: entry.id, createdAt: entry.createdAt, updatedAt: entry.updatedAt, encrypted: true, iv: toBase64(iv), data: toBase64(data) }
}

/** Decrypt a sealed entry back to its plain fields. Throws if the key is wrong or the record was altered. */
export async function openEntry(key, sealed) {
  const plain = await subtle().decrypt(
    { name: 'AES-GCM', iv: fromBase64(sealed.iv), additionalData: encoder.encode(sealed.id) },
    key,
    fromBase64(sealed.data),
  )
  const fields = JSON.parse(decoder.decode(plain))
  return { id: sealed.id, createdAt: sealed.createdAt, updatedAt: sealed.updatedAt, ...fields }
}

/** Validate a sealed record from storage or a file; returns null when it is not usable. */
export function normalizeSealed(raw) {
  if (raw == null || typeof raw !== 'object' || raw.encrypted !== true) return null
  const { id, createdAt, updatedAt, iv, data } = raw
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) return null
  if (!Number.isFinite(createdAt) || !Number.isFinite(updatedAt)) return null
  if (typeof iv !== 'string' || iv.length !== 16) return null
  if (typeof data !== 'string' || data.length === 0 || data.length > MAX_SEALED_LENGTH) return null
  return { id, createdAt, updatedAt, encrypted: true, iv, data }
}
