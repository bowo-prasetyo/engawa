#!/usr/bin/env node
// Validates the community-editable data in public/data (design §9.3).
// Run with: npm run validate:data
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { WEEKDAYS, findOverlaps, isValidTimeZone } from '../src/services/hours.js'

export const LANGUAGES = ['en', 'ja', 'id']
export const SUPPORT_MAX_AGE_DAYS = 183

const isNonEmpty = (v) => typeof v === 'string' && v.trim().length > 0
const isHttpsUrl = (v) => {
  try {
    return new URL(v).protocol === 'https:'
  } catch {
    return false
  }
}
const isIsoDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))

function checkIds(items, file, errors) {
  const seen = new Set()
  items.forEach((item, i) => {
    if (!isNonEmpty(item?.id) || !/^[a-z0-9-]+$/.test(item.id)) errors.push(`${file}[${i}]: id must be lowercase letters, digits and dashes`)
    else if (seen.has(item.id)) errors.push(`${file}[${i}]: duplicate id "${item.id}"`)
    else seen.add(item.id)
  })
}

export function validatePrompts(prompts) {
  const errors = []
  if (!Array.isArray(prompts) || prompts.length === 0) return ['prompts.json: must be a non-empty array']
  checkIds(prompts, 'prompts.json', errors)
  prompts.forEach((p, i) => {
    if (!isNonEmpty(p.theme)) errors.push(`prompts.json[${i}]: theme is required`)
    for (const lang of LANGUAGES) {
      if (!isNonEmpty(p.text?.[lang])) errors.push(`prompts.json[${i}] (${p.id}): text.${lang} is required`)
      else if (p.text[lang].length > 280) errors.push(`prompts.json[${i}] (${p.id}): text.${lang} is longer than 280 characters`)
    }
  })
  return errors
}

export function validateSupport(entries, today = new Date()) {
  const errors = []
  const warnings = []
  if (!Array.isArray(entries)) return { errors: ['support.json: must be an array'], warnings }
  checkIds(entries, 'support.json', errors)
  entries.forEach((e, i) => {
    const where = `support.json[${i}] (${e.id})`
    if (!/^([A-Z]{2}|INTL)$/.test(e.country ?? '')) errors.push(`${where}: country must be an ISO 3166 code or INTL`)
    if (!Array.isArray(e.languages) || e.languages.length === 0) errors.push(`${where}: languages is required`)
    if (!isNonEmpty(e.name?.en)) errors.push(`${where}: name.en is required`)
    if (typeof e.verified !== 'boolean') errors.push(`${where}: verified must be true or false`)
    if (e.contact?.web != null && !isHttpsUrl(e.contact.web)) errors.push(`${where}: contact.web must be an https URL`)
    if (e.contact?.dial != null && !/^\+?\d{2,15}$/.test(e.contact.dial)) errors.push(`${where}: contact.dial must be digits only (optionally starting with +), e.g. "0120279338"`)
    const phones = e.contact?.phones ?? []
    if (!Array.isArray(phones)) errors.push(`${where}: contact.phones must be an array`)
    else phones.forEach((n, j) => {
      if (!isNonEmpty(n?.phone)) errors.push(`${where}: contact.phones[${j}].phone is required`)
      if (!/^\+?\d{2,15}$/.test(n?.dial ?? '')) errors.push(`${where}: contact.phones[${j}].dial must be digits only (optionally starting with +)`)
      if (!isNonEmpty(n?.label?.en)) errors.push(`${where}: contact.phones[${j}].label.en is required`)
      if (n?.hours != null && !isNonEmpty(n.hours?.en)) errors.push(`${where}: contact.phones[${j}].hours must be an object with at least an "en" text`)
    })
    if (e.hours != null && !isNonEmpty(e.hours?.en)) errors.push(`${where}: hours must be an object with at least an "en" text`)
    if (e.verified !== true) {
      warnings.push(`${where}: not verified yet, so it is hidden in the app`)
      return
    }
    // Verified entries are shown to people who may be in crisis: hold them to a high bar.
    if (!isNonEmpty(e.contact?.phone) && !e.contact?.phones?.length && !isNonEmpty(e.contact?.web)) errors.push(`${where}: a verified entry needs a phone number or website`)
    if (isNonEmpty(e.contact?.phone) && !isNonEmpty(e.contact?.dial)) errors.push(`${where}: a verified phone number needs contact.dial (the digits to call)`)
    if (!isHttpsUrl(e.source)) errors.push(`${where}: a verified entry needs an https source URL`)
    if (!isIsoDate(e.last_verified)) {
      errors.push(`${where}: a verified entry needs last_verified (YYYY-MM-DD)`)
    } else {
      const ageDays = (today - new Date(e.last_verified)) / 86_400_000
      if (ageDays > SUPPORT_MAX_AGE_DAYS) errors.push(`${where}: last verified ${Math.floor(ageDays)} days ago; re-check it (limit ${SUPPORT_MAX_AGE_DAYS})`)
      if (ageDays < -1) errors.push(`${where}: last_verified is in the future`)
    }
  })
  return { errors, warnings }
}

export function validateHours(hours) {
  const errors = []
  if (!Array.isArray(hours) || hours.length === 0) return ['hours.json: must be a non-empty array']
  checkIds(hours, 'hours.json', errors)
  hours.forEach((h, i) => {
    const where = `hours.json[${i}] (${h.id})`
    if (!isNonEmpty(h.timeZone) || !isValidTimeZone(h.timeZone)) errors.push(`${where}: timeZone must be an IANA time zone, e.g. "Asia/Tokyo"`)
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(h.start ?? '')) errors.push(`${where}: start must be HH:MM in 24-hour time`)
    if (!Number.isInteger(h.durationMinutes) || h.durationMinutes < 15 || h.durationMinutes > 120) errors.push(`${where}: durationMinutes must be a whole number from 15 to 120`)
    if (!Array.isArray(h.days) || h.days.length === 0 || h.days.some((d) => !WEEKDAYS.includes(d)) || new Set(h.days).size !== h.days.length) {
      errors.push(`${where}: days must list weekdays once each, from ${WEEKDAYS.join(', ')}`)
    }
    for (const lang of LANGUAGES) {
      if (!isNonEmpty(h.label?.[lang])) errors.push(`${where}: label.${lang} is required`)
      if (!isNonEmpty(h.place?.[lang])) errors.push(`${where}: place.${lang} is required`)
    }
    if (h.references != null) {
      if (!Array.isArray(h.references) || h.references.length < 1 || h.references.length > 4) {
        errors.push(`${where}: references must list 1 to 4 reference cities`)
      } else {
        h.references.forEach((r, j) => {
          if (!isNonEmpty(r?.timeZone) || !isValidTimeZone(r.timeZone)) errors.push(`${where}: references[${j}].timeZone must be an IANA time zone`)
          for (const lang of LANGUAGES) if (!isNonEmpty(r?.name?.[lang])) errors.push(`${where}: references[${j}].name.${lang} is required`)
        })
      }
    }
  })
  // Only look for overlaps once every entry is well formed.
  if (!errors.length) for (const pair of findOverlaps(hours)) errors.push(`hours.json: ${pair} overlap; lit hours must not overlap`)
  return errors
}

function main() {
  const dataDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data')
  const read = (name) => JSON.parse(readFileSync(join(dataDir, name), 'utf8'))
  const errors = [...validatePrompts(read('prompts.json')), ...validateHours(read('hours.json'))]
  const support = validateSupport(read('support.json'))
  errors.push(...support.errors)
  for (const w of support.warnings) console.warn(`warning: ${w}`)
  if (errors.length) {
    for (const e of errors) console.error(`error: ${e}`)
    process.exit(1)
  }
  console.log('Data files are valid.')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
