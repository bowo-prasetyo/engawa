// Journal export / import formats (design §3.2).
import { isLock } from './crypto.js'

// Tsugite reads plain (version 1) exports (docs/TSUGITE_CONTRACT.md §2.2).
export const EXPORT_FORMAT = 'engawa-journal'
export const EXPORT_VERSION = 1 // plain entries
export const LOCKED_EXPORT_VERSION = 2 // sealed entries plus the lock that opens them

export function toJson(entries, now = Date.now()) {
  return JSON.stringify(
    { format: EXPORT_FORMAT, version: EXPORT_VERSION, exportedAt: new Date(now).toISOString(), entries },
    null,
    2,
  )
}

/** A locked copy: sealed entries and the lock record, readable only with the passphrase. */
export function toLockedJson(lock, sealedEntries, now = Date.now()) {
  return JSON.stringify(
    { format: EXPORT_FORMAT, version: LOCKED_EXPORT_VERSION, exportedAt: new Date(now).toISOString(), lock, entries: sealedEntries },
    null,
    2,
  )
}

export function toMarkdown(entries, { title = 'Engawa journal', locale = 'en', promptText = () => null, moodText = () => null } = {}) {
  const dateFmt = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' })
  const parts = [`# ${title}`, '']
  for (const entry of entries) {
    parts.push(`## ${dateFmt.format(new Date(entry.createdAt))}`, '')
    const mood = entry.mood ? moodText(entry.mood) : null
    const prompt = entry.promptId ? promptText(entry.promptId) : null
    if (mood) parts.push(`*${mood}*`, '')
    if (prompt) parts.push(`> ${prompt}`, '')
    parts.push(entry.text.trim(), '')
  }
  return parts.join('\n')
}

/**
 * Parse an export file. Returns { entries, lock }: lock is null for a plain
 * export, or the lock record for a locked one. Throws when the file is not
 * an Engawa export.
 */
export function parseExport(text) {
  const data = JSON.parse(text)
  if (data?.format !== EXPORT_FORMAT || !Array.isArray(data.entries)) {
    throw new Error('Not an Engawa journal export')
  }
  if (data.version === EXPORT_VERSION) return { entries: data.entries, lock: null }
  if (data.version === LOCKED_EXPORT_VERSION) {
    if (!isLock(data.lock)) throw new Error('The lock in this export is not valid')
    return { entries: data.entries, lock: data.lock }
  }
  if (data.version > LOCKED_EXPORT_VERSION) throw new Error('Export is from a newer version of Engawa')
  throw new Error('Unknown export version')
}

export function exportFileName(extension, now = new Date(), { locked = false } = {}) {
  const pad = (n) => String(n).padStart(2, '0')
  const kind = locked ? 'engawa-journal-locked' : 'engawa-journal'
  return `${kind}-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.${extension}`
}

/** Offer a file download in the browser. */
export function downloadFile(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
