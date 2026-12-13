#!/usr/bin/env node
// Helpline re-check reminder (design §7.5, §9.3).
//
// A verified helpline must be re-checked against its official source at
// least every SUPPORT_MAX_AGE_DAYS days; after that, validate-data fails and
// CI blocks every deploy until someone re-checks it. This script lists the
// helplines whose deadline is within REMIND_DAYS_BEFORE days, so the weekly
// workflow (.github/workflows/helpline-reminder.yml) can open an issue in time.
//
//   node scripts/helpline-reminder.js [--today YYYY-MM-DD] [--body-file path]
//
// Prints a summary. With --body-file it writes the issue text there, and in
// GitHub Actions it sets the step output `due` to true or false.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { SUPPORT_MAX_AGE_DAYS } from './validate-data.js'

export const REMIND_DAYS_BEFORE = 30
export const ISSUE_TITLE = 'Re-check helplines'
const DAY = 86_400_000

const isoDay = (date) => date.toISOString().slice(0, 10)

/** Verified helplines whose re-check deadline is at most `within` days away (or passed). */
export function helplinesDue(entries, today = new Date(), within = REMIND_DAYS_BEFORE) {
  const start = Date.parse(isoDay(today))
  return entries
    .filter((e) => e.verified === true && /^\d{4}-\d{2}-\d{2}$/.test(e.last_verified ?? ''))
    .map((e) => {
      const deadline = Date.parse(e.last_verified) + SUPPORT_MAX_AGE_DAYS * DAY
      return {
        id: e.id,
        name: e.name?.en ?? e.id,
        country: e.country,
        source: e.source,
        lastVerified: e.last_verified,
        deadline: isoDay(new Date(deadline)),
        daysLeft: Math.round((deadline - start) / DAY),
      }
    })
    .filter((h) => h.daysLeft <= within)
    .sort((a, b) => a.daysLeft - b.daysLeft || a.id.localeCompare(b.id))
}

/** The issue text: what to check, by when, and how to record it. */
export function issueBody(due) {
  // The validator fails as soon as an entry is more than SUPPORT_MAX_AGE_DAYS
  // old, which is during the deadline day itself: re-check before it.
  const when = (h) =>
    h.daysLeft <= 0
      ? `**overdue: CI has failed since ${h.deadline}**`
      : `re-check before **${h.deadline}** (${h.daysLeft} day${h.daysLeft === 1 ? '' : 's'} left)`
  const first = due[0]
  return [
    `Some helplines in \`public/data/support.json\` need their regular re-check. From a helpline's deadline, \`npm run validate:data\` fails, and with it CI and every deploy, until the entry is re-checked.`,
    '',
    first.daysLeft <= 0 ? '**CI is already failing because of this.**' : `CI starts failing on ${first.deadline}.`,
    '',
    ...due.map((h) => `- [ ] **${h.name}** (\`${h.id}\`, ${h.country}): last checked ${h.lastVerified}, ${when(h)}. Source: ${h.source}`),
    '',
    'For each helpline:',
    '',
    '1. Open its official source page and compare every number, `dial` value, hour and language with the entry.',
    '2. Correct anything that changed, in every language. If the service has closed or the source cannot confirm it, set `"verified": false` (it is then hidden) and say why in `notes`.',
    '3. Set `last_verified` to the day you checked, run `npm run check`, and open a pull request with the helpline checklist.',
    '',
    'See "Helplines" in CONTRIBUTING.md. This issue was opened by the weekly helpline reminder; close it when the pull request is merged.',
  ].join('\n')
}

function main(argv) {
  const arg = (name) => {
    const i = argv.indexOf(name)
    return i >= 0 ? argv[i + 1] : undefined
  }
  const today = arg('--today') ? new Date(`${arg('--today')}T00:00:00Z`) : new Date()
  if (Number.isNaN(today.getTime())) throw new Error('--today must be YYYY-MM-DD')
  const root = join(dirname(fileURLToPath(import.meta.url)), '..')
  const entries = JSON.parse(readFileSync(join(root, 'public/data/support.json'), 'utf8'))
  const due = helplinesDue(entries, today)
  if (due.length === 0) console.log(`No helpline is due for a re-check within ${REMIND_DAYS_BEFORE} days.`)
  for (const h of due) console.log(`${h.id}: last checked ${h.lastVerified}, deadline ${h.deadline} (${h.daysLeft} days)`)
  const bodyFile = arg('--body-file')
  if (bodyFile && due.length) writeFileSync(bodyFile, issueBody(due))
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `due=${due.length > 0}\n`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2))
