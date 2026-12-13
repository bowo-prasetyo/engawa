// Journal export / import formats (design §3.2).
export const EXPORT_FORMAT = 'engawa-journal'
export const EXPORT_VERSION = 1

export function toJson(entries, now = Date.now()) {
  return JSON.stringify(
    { format: EXPORT_FORMAT, version: EXPORT_VERSION, exportedAt: new Date(now).toISOString(), entries },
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

/** Parse an export file; throws when the file is not an Engawa export. */
export function parseExport(text) {
  const data = JSON.parse(text)
  if (data?.format !== EXPORT_FORMAT || !Array.isArray(data.entries)) {
    throw new Error('Not an Engawa journal export')
  }
  if (data.version > EXPORT_VERSION) throw new Error('Export is from a newer version of Engawa')
  return data.entries
}

export function exportFileName(extension, now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `engawa-journal-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.${extension}`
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
