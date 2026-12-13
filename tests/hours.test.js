import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import {
  BREATH_CYCLE,
  bellTimes,
  breathAt,
  currentLitHour,
  eveningCard,
  findOverlaps,
  nextLitHour,
  occurrences,
  occurrenceId,
  originZones,
  toIcs,
  zonedTimeToUtc,
} from '../src/services/hours.js'
import { validateHours } from '../scripts/validate-data.js'

const hours = JSON.parse(readFileSync('public/data/hours.json', 'utf8'))
const prompts = JSON.parse(readFileSync('public/data/prompts.json', 'utf8'))
const at = (iso) => Date.parse(iso)
const DAILY = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

describe('breathing', () => {
  it('follows in 4 s, hold 2 s, out 6 s, aligned to the epoch', () => {
    expect(BREATH_CYCLE).toBe(12_000)
    expect(breathAt(0)).toMatchObject({ stage: 'in', level: 0 })
    expect(breathAt(2000).level).toBeCloseTo(0.5)
    expect(breathAt(3999).stage).toBe('in')
    expect(breathAt(4000)).toMatchObject({ stage: 'hold', level: 1 })
    expect(breathAt(6000)).toMatchObject({ stage: 'out', level: 1 })
    expect(breathAt(9000).level).toBeCloseTo(0.5)
    expect(breathAt(12_000)).toMatchObject({ stage: 'in', level: 0 })
  })

  it('is the same for any two clocks reading the same moment', () => {
    const t = at('2026-12-13T12:34:56.789Z')
    expect(breathAt(t)).toEqual(breathAt(t + 10 * BREATH_CYCLE))
  })
})

describe('lit hours', () => {
  it('finds the hour that is lit now, in UTC terms', () => {
    const jp = currentLitHour(hours, at('2026-12-13T12:30:00Z'))
    expect(jp.hour.id).toBe('jp-evening')
    expect(jp.id).toBe('2026-12-13T12:00Z')
    expect(currentLitHour(hours, at('2026-12-13T14:59:59Z')).hour.id).toBe('id-evening')
    expect(currentLitHour(hours, at('2026-12-13T20:00:00Z')).hour.id).toBe('world')
    expect(currentLitHour(hours, at('2026-12-14T02:59:00Z')).hour.id).toBe('americas-evening')
    expect(currentLitHour(hours, at('2026-12-13T13:00:00Z'))).toBeNull()
  })

  it('finds the next lit hour, including across midnight', () => {
    expect(nextLitHour(hours, at('2026-12-13T12:30:00Z')).hour.id).toBe('id-evening')
    const next = nextLitHour(hours, at('2026-12-13T21:30:00Z'))
    expect(next.hour.id).toBe('americas-evening')
    expect(next.id).toBe('2026-12-14T02:00Z')
    expect(nextLitHour(hours, at('2026-12-14T03:30:00Z')).id).toBe('2026-12-14T12:00Z')
  })

  it('honours the days of the week in the lit hour’s own zone', () => {
    // 21:00 on Monday in Tokyo is 12:00 UTC on Monday.
    const mondays = { id: 'x', timeZone: 'Asia/Tokyo', start: '21:00', durationMinutes: 60, days: ['mon'] }
    const found = occurrences(mondays, at('2026-12-13T00:00Z'), at('2026-12-27T00:00Z'))
    expect(found.map((o) => o.id)).toEqual(['2026-12-14T12:00Z', '2026-12-21T12:00Z'])
  })

  it('handles a lit hour that crosses midnight UTC', () => {
    const late = { id: 'late', timeZone: 'UTC', start: '23:30', durationMinutes: 60, days: ['sat'] }
    const occ = currentLitHour([late], at('2026-12-13T00:15:00Z'))
    expect(occ.id).toBe('2026-12-12T23:30Z')
  })

  it('puts the Americas hour in the evening across the Americas', () => {
    const americas = hours.find((h) => h.id === 'americas-evening')
    const localHour = (iso, timeZone) =>
      Number(new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hourCycle: 'h23' }).format(at(iso)))
    const winter = occurrences(americas, at('2026-12-13T00:00Z'), at('2026-12-14T00:00Z'))[0].start
    const summer = occurrences(americas, at('2026-07-13T00:00Z'), at('2026-07-14T00:00Z'))[0].start
    const local = (ms, tz) => localHour(new Date(ms).toISOString(), tz)
    expect(local(winter, 'America/New_York')).toBe(21)
    expect(local(summer, 'America/New_York')).toBe(22)
    expect(local(winter, 'America/Los_Angeles')).toBe(18)
    expect(local(winter, 'America/Mexico_City')).toBe(20)
    expect(local(winter, 'America/Sao_Paulo')).toBe(23)
  })

  it('names UTC-anchored hours by reference cities, with daylight saving applied', () => {
    const americas = hours.find((h) => h.id === 'americas-evening')
    const zones = originZones(americas).map((r) => r.timeZone)
    expect(zones).toEqual(['America/New_York', 'America/Los_Angeles', 'America/Sao_Paulo'])
    const clock = (ms, timeZone) => new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }).format(ms)
    const winter = occurrences(americas, at('2026-12-13T00:00Z'), at('2026-12-14T00:00Z'))[0].start
    const summer = occurrences(americas, at('2026-07-13T00:00Z'), at('2026-07-14T00:00Z'))[0].start
    expect(zones.map((z) => clock(winter, z))).toEqual(['21:00', '18:00', '23:00'])
    expect(zones.map((z) => clock(summer, z))).toEqual(['22:00', '19:00', '23:00'])
    expect(originZones(hours.find((h) => h.id === 'world')).map((r) => r.name.en)).toEqual(['London', 'Lagos', 'Nairobi'])
    // Hours anchored to a city keep their own zone and place.
    expect(originZones(hours.find((h) => h.id === 'jp-evening'))).toEqual([{ timeZone: 'Asia/Tokyo', name: { en: 'Japan', ja: '日本', id: 'Jepang' } }])
  })

  it('keeps local wall time through daylight saving changes', () => {
    // New York springs forward on 8 March 2026, London on 29 March 2026.
    expect(zonedTimeToUtc({ year: 2026, month: 3, day: 7, hour: 21, minute: 0 }, 'America/New_York')).toBe(at('2026-03-08T02:00Z'))
    expect(zonedTimeToUtc({ year: 2026, month: 3, day: 8, hour: 21, minute: 0 }, 'America/New_York')).toBe(at('2026-03-09T01:00Z'))
    expect(zonedTimeToUtc({ year: 2026, month: 3, day: 28, hour: 20, minute: 0 }, 'Europe/London')).toBe(at('2026-03-28T20:00Z'))
    expect(zonedTimeToUtc({ year: 2026, month: 3, day: 29, hour: 20, minute: 0 }, 'Europe/London')).toBe(at('2026-03-29T19:00Z'))
  })

  it('rings bells at the start and every 20 minutes', () => {
    const occ = currentLitHour(hours, at('2026-12-13T12:30:00Z'))
    expect(bellTimes(occ).map(occurrenceId)).toEqual(['2026-12-13T12:00Z', '2026-12-13T12:20Z', '2026-12-13T12:40Z'])
  })

  it('gives everyone in the same lit hour the same card', () => {
    const a = currentLitHour(hours, at('2026-12-13T12:01:00Z'))
    const b = currentLitHour(hours, at('2026-12-13T12:59:00Z'))
    expect(eveningCard(prompts, a)).toBe(eveningCard(prompts, b))
    const cards = new Set()
    for (let d = 1; d <= 20; d++) cards.add(eveningCard(prompts, { id: `2026-12-${String(d).padStart(2, '0')}T12:00Z` }).id)
    expect(cards.size).toBeGreaterThan(4)
  })

  it('computes the same lit hours whatever the device time zone', () => {
    const script = `
      import { currentLitHour, nextLitHour } from './src/services/hours.js'
      import { readFileSync } from 'node:fs'
      const hours = JSON.parse(readFileSync('public/data/hours.json', 'utf8'))
      const out = []
      for (let h = 0; h < 48; h++) {
        const t = Date.UTC(2026, 11, 13, h, 30)
        out.push(currentLitHour(hours, t)?.id ?? '-', nextLitHour(hours, t).id)
      }
      console.log(out.join(','))
    `
    const run = (TZ) =>
      execFileSync(process.execPath, ['--input-type=module', '-e', script], { env: { ...process.env, TZ }, encoding: 'utf8' })
    const tokyo = run('Asia/Tokyo')
    expect(tokyo.length).toBeGreaterThan(100)
    expect(run('America/New_York')).toBe(tokyo)
    expect(run('Pacific/Kiritimati')).toBe(tokyo)
  })
})

describe('calendar file', () => {
  const occ = nextLitHour(hours, at('2026-12-13T03:00:00Z'))
  const ics = toIcs(occ, {
    summary: 'Evening in Japan · Engawa; tea, house',
    description: 'A quiet hour.\nOpen it:',
    url: 'https://example.org/engawa/#/teahouse',
    now: at('2026-12-13T00:00:00Z'),
  })

  it('is a valid daily event in UTC with CRLF line endings', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true)
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(ics).toContain('DTSTART:20261213T120000Z')
    expect(ics).toContain('DURATION:PT60M')
    expect(ics).toContain('RRULE:FREQ=DAILY')
    expect(ics).toContain('SUMMARY:Evening in Japan · Engawa\\; tea\\, house')
    expect(ics).toContain('DESCRIPTION:A quiet hour.\\nOpen it:')
    expect(ics.replace(/\r\n/g, '').includes('\n')).toBe(false)
  })

  it('folds long lines at 75 octets', () => {
    const long = toIcs(occ, { summary: '縁側'.repeat(40), description: 'x', now: 0 })
    for (const line of long.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  })

  it('shifts weekdays when the zone’s date differs from UTC', () => {
    // 07:00 on Monday in Tokyo is still Sunday in UTC.
    const early = { id: 'early', timeZone: 'Asia/Tokyo', start: '07:00', durationMinutes: 30, days: ['mon', 'wed'] }
    const o = nextLitHour([early], at('2026-12-13T00:00Z'))
    expect(toIcs(o, { summary: 's', description: 'd', now: 0 })).toContain('RRULE:FREQ=WEEKLY;BYDAY=SU,TU')
  })
})

describe('hours.json validation', () => {
  const entry = (over = {}) => ({
    id: 'a',
    timeZone: 'Asia/Tokyo',
    start: '21:00',
    durationMinutes: 60,
    days: DAILY,
    label: { en: 'A', ja: 'A', id: 'A' },
    place: { en: 'A', ja: 'A', id: 'A' },
    ...over,
  })

  it('accepts the shipped data', () => {
    expect(validateHours(hours)).toEqual([])
    expect(findOverlaps(hours)).toEqual([])
  })

  it('rejects malformed entries', () => {
    const errors = validateHours([
      entry({ timeZone: 'Mars/Olympus' }),
      entry({ id: 'b', start: '9pm' }),
      entry({ id: 'c', durationMinutes: 240 }),
      entry({ id: 'd', days: ['monday'] }),
      entry({ id: 'e', place: { en: 'E' } }),
      entry({ id: 'f', references: [{ timeZone: 'Nowhere/City', name: { en: 'X' } }] }),
      entry({ id: 'g', references: [] }),
    ]).join('\n')
    expect(errors).toMatch(/timeZone/)
    expect(errors).toMatch(/HH:MM/)
    expect(errors).toMatch(/durationMinutes/)
    expect(errors).toMatch(/days/)
    expect(errors).toMatch(/place\.ja/)
    expect(errors).toMatch(/references\[0\]\.timeZone/)
    expect(errors).toMatch(/references\[0\]\.name\.ja/)
    expect(errors).toMatch(/\(g\): references must list 1 to 4 reference cities/)
  })

  it('rejects overlapping lit hours, even only in summer', () => {
    const tokyo = entry()
    const utc = entry({ id: 'b', timeZone: 'UTC', start: '12:30' })
    expect(validateHours([tokyo, utc]).join()).toMatch(/a and b overlap/)
    // 20:00 in London is 19:00 UTC in summer, which collides with a 19:30 UTC hour.
    const london = entry({ id: 'london', timeZone: 'Europe/London', start: '20:00' })
    const utcEvening = entry({ id: 'utc', timeZone: 'UTC', start: '19:30', durationMinutes: 20 })
    expect(validateHours([london, utcEvening]).join()).toMatch(/london and utc overlap/)
  })
})
