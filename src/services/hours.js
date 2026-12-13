// Shared Hours (design §3.3, §4): everything here is a pure function of the
// current time, so every visitor's browser computes the same breath, bells
// and card of the evening without any connection between them.
import { hashString } from './prompts.js'
import { dataUrl } from '../i18n/pages.js'

export const MINUTE = 60_000
export const DAY = 86_400_000
export const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

// ---------------------------------------------------------------------------
// Breathing: in for 4 s, hold for 2 s, out for 6 s, aligned to UTC.

export const BREATH = { in: 4000, hold: 2000, out: 6000 }
export const BREATH_CYCLE = BREATH.in + BREATH.hold + BREATH.out

const ease = (p) => (1 - Math.cos(Math.PI * p)) / 2

/**
 * Where everyone is in the breathing cycle at a moment.
 * `level` runs from 0 (empty) to 1 (full) for the hearth glow.
 */
export function breathAt(ms) {
  const t = ((ms % BREATH_CYCLE) + BREATH_CYCLE) % BREATH_CYCLE
  if (t < BREATH.in) {
    const progress = t / BREATH.in
    return { stage: 'in', progress, level: ease(progress) }
  }
  if (t < BREATH.in + BREATH.hold) {
    return { stage: 'hold', progress: (t - BREATH.in) / BREATH.hold, level: 1 }
  }
  const progress = (t - BREATH.in - BREATH.hold) / BREATH.out
  return { stage: 'out', progress, level: 1 - ease(progress) }
}

// ---------------------------------------------------------------------------
// Time zones, without libraries: Intl gives wall-clock parts for any zone.

const formatters = new Map()
function partsFormatter(timeZone) {
  if (!formatters.has(timeZone)) {
    formatters.set(
      timeZone,
      new Intl.DateTimeFormat('en-US', {
        timeZone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        weekday: 'short',
      }),
    )
  }
  return formatters.get(timeZone)
}

/** Wall-clock parts of a moment in a time zone. */
export function zonedParts(ms, timeZone) {
  const out = {}
  for (const { type, value } of partsFormatter(timeZone).formatToParts(new Date(ms))) {
    if (type === 'weekday') out.weekday = value.toLowerCase().slice(0, 3)
    else if (type !== 'literal') out[type] = Number(value)
  }
  return out
}

/** Offset of a time zone from UTC at a moment, in milliseconds. */
export function zoneOffset(ms, timeZone) {
  const p = zonedParts(ms, timeZone)
  const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return wall - Math.floor(ms / 1000) * 1000
}

/** The UTC moment of a wall-clock time in a time zone. */
export function zonedTimeToUtc({ year, month, day, hour, minute }, timeZone) {
  const guess = Date.UTC(year, month - 1, day, hour, minute)
  const first = guess - zoneOffset(guess, timeZone)
  const second = guess - zoneOffset(first, timeZone)
  return second
}

export function isValidTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone })
    return true
  } catch {
    return false
  }
}

// ---------------------------------------------------------------------------
// Lit hours

function parseStart(start) {
  const [hour, minute] = start.split(':').map(Number)
  return { hour, minute }
}

/** Every occurrence of a lit hour that overlaps [fromMs, toMs), oldest first. */
export function occurrences(litHour, fromMs, toMs) {
  const { hour, minute } = parseStart(litHour.start)
  const duration = litHour.durationMinutes * MINUTE
  const first = zonedParts(fromMs - 2 * DAY, litHour.timeZone)
  const days = Math.ceil((toMs - fromMs) / DAY) + 4
  const found = []
  for (let i = 0; i <= days; i++) {
    const date = new Date(Date.UTC(first.year, first.month - 1, first.day + i))
    if (!litHour.days.includes(WEEKDAYS[date.getUTCDay()])) continue
    const start = zonedTimeToUtc(
      { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate(), hour, minute },
      litHour.timeZone,
    )
    const end = start + duration
    if (end > fromMs && start < toMs) found.push({ hour: litHour, start, end, id: occurrenceId(start) })
  }
  return found
}

/** A stable identifier for one occurrence: its start in UTC, e.g. 2026-12-13T12:00Z. */
export function occurrenceId(start) {
  return new Date(start).toISOString().slice(0, 16) + 'Z'
}

/** The lit hour happening now, or null. */
export function currentLitHour(hours, now) {
  for (const litHour of hours) {
    const hit = occurrences(litHour, now - DAY, now + DAY).find((o) => o.start <= now && now < o.end)
    if (hit) return hit
  }
  return null
}

/** The next lit hour that starts after now. */
export function nextLitHour(hours, now) {
  let best = null
  for (const litHour of hours) {
    const next = occurrences(litHour, now, now + 8 * DAY).find((o) => o.start > now)
    if (next && (!best || next.start < best.start)) best = next
  }
  return best
}

/**
 * The places whose clocks name a lit hour: its reference cities if it has
 * them (useful for hours anchored to UTC), otherwise its own zone and place.
 */
export function originZones(litHour) {
  if (Array.isArray(litHour.references) && litHour.references.length) return litHour.references
  return [{ timeZone: litHour.timeZone, name: litHour.place }]
}

/** Bells ring at the start of a lit hour and every 20 minutes during it. */
export function bellTimes(occurrence, every = 20 * MINUTE) {
  const times = []
  for (let t = occurrence.start; t < occurrence.end; t += every) times.push(t)
  return times
}

export function nextBell(occurrence, now) {
  return bellTimes(occurrence).find((t) => t >= now) ?? null
}

/** The same card for everyone in the same lit hour, wherever they are. */
export function eveningCard(prompts, occurrence) {
  if (!prompts.length || !occurrence) return null
  return prompts[hashString(occurrence.id) % prompts.length]
}

/**
 * Pairs of lit hours that overlap. Two sample fortnights, in January and
 * July, catch overlaps that only happen while daylight saving is in effect.
 */
export function findOverlaps(hours, windows = [Date.UTC(2026, 0, 5), Date.UTC(2026, 6, 6)]) {
  const overlaps = []
  for (const from of windows) {
    const all = hours.flatMap((h) => occurrences(h, from, from + 14 * DAY))
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i]
        const b = all[j]
        if (a.hour.id !== b.hour.id && a.start < b.end && b.start < a.end) {
          const pair = [a.hour.id, b.hour.id].sort().join(' and ')
          if (!overlaps.includes(pair)) overlaps.push(pair)
        }
      }
    }
  }
  return overlaps
}

// ---------------------------------------------------------------------------
// Calendar file (RFC 5545). Times are written in UTC; a lit hour in a zone
// with daylight saving would drift by an hour in the calendar twice a year.

const ICS_DAYS = { sun: 'SU', mon: 'MO', tue: 'TU', wed: 'WE', thu: 'TH', fri: 'FR', sat: 'SA' }

function icsDate(ms) {
  return new Date(ms).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
}

function icsText(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

/** Fold lines longer than 75 octets, as the format requires. */
function fold(line) {
  const bytes = new TextEncoder().encode(line)
  if (bytes.length <= 75) return line
  const out = []
  let current = ''
  let size = 0
  for (const char of line) {
    const charSize = new TextEncoder().encode(char).length
    if (size + charSize > (out.length ? 74 : 75)) {
      out.push(current)
      current = ''
      size = 0
    }
    current += char
    size += charSize
  }
  out.push(current)
  return out.join('\r\n ')
}

export function toIcs(occurrence, { summary, description, url, now = Date.now() }) {
  const { hour } = occurrence
  // Weekdays are listed as they fall in UTC, which can differ from the zone's own date.
  const zoneDay = WEEKDAYS.indexOf(zonedParts(occurrence.start, hour.timeZone).weekday)
  const utcDay = new Date(occurrence.start).getUTCDay()
  const shift = utcDay - zoneDay
  const byDay = hour.days.map((d) => ICS_DAYS[WEEKDAYS[(WEEKDAYS.indexOf(d) + shift + 7) % 7]])
  const rule = hour.days.length === 7 ? 'FREQ=DAILY' : `FREQ=WEEKLY;BYDAY=${byDay.join(',')}`
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Engawa//Shared Hours//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:engawa-${hour.id}@engawa`,
    `DTSTAMP:${icsDate(now)}`,
    `DTSTART:${icsDate(occurrence.start)}`,
    `DURATION:PT${hour.durationMinutes}M`,
    `RRULE:${rule}`,
    `SUMMARY:${icsText(summary)}`,
    `DESCRIPTION:${icsText(description)}`,
    ...(url ? [`URL:${url}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.map(fold).join('\r\n') + '\r\n'
}

// ---------------------------------------------------------------------------
// Loading

let cache = null

export async function loadHours(fetcher = globalThis.fetch) {
  if (cache) return cache
  const response = await fetcher(dataUrl('hours.json'))
  if (!response.ok) throw new Error(`Could not load lit hours (${response.status})`)
  cache = await response.json()
  return cache
}
