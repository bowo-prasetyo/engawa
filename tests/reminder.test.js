import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { ISSUE_TITLE, REMIND_DAYS_BEFORE, helplinesDue, issueBody } from '../scripts/helpline-reminder.js'

const entry = (id, lastVerified, verified = true) => ({
  id,
  country: 'JP',
  verified,
  last_verified: lastVerified,
  name: { en: `Line ${id}` },
  source: `https://example.org/${id}`,
})
const day = (iso) => new Date(`${iso}T12:00:00Z`)

describe('helpline re-check reminder', () => {
  const lines = [entry('a', '2026-12-13'), entry('b', '2027-01-20'), entry('c', '2026-01-01', false)]

  it('lists nothing while every deadline is more than 30 days away', () => {
    expect(helplinesDue(lines, day('2027-05-14'))).toEqual([])
  })

  it('lists a helpline from 30 days before its deadline, which is when validation starts failing', () => {
    const due = helplinesDue(lines, day('2027-05-15'))
    expect(due.map((h) => h.id)).toEqual(['a'])
    expect(due[0]).toMatchObject({ deadline: '2027-06-14', daysLeft: REMIND_DAYS_BEFORE, lastVerified: '2026-12-13' })
  })

  it('keeps listing overdue helplines, soonest first, and ignores unverified ones', () => {
    const due = helplinesDue(lines, day('2027-07-01'))
    expect(due.map((h) => [h.id, h.daysLeft])).toEqual([['a', -17], ['b', 21]])
  })

  it('agrees with the validator about the deadline', async () => {
    const { validateSupport } = await import('../scripts/validate-data.js')
    const real = JSON.parse(readFileSync('public/data/support.json', 'utf8'))
    for (const h of helplinesDue(real, new Date('2100-01-01'))) {
      const entries = real.filter((e) => e.id === h.id)
      expect(validateSupport(entries, new Date(`${h.deadline}T00:00:00Z`)).errors, h.id).toEqual([])
      expect(validateSupport(entries, new Date(`${h.deadline}T00:01:00Z`)).errors.join(), h.id).toMatch(/re-check it/)
    }
  })

  it('writes an issue with a checkbox, deadline and source per helpline', () => {
    const body = issueBody(helplinesDue(lines, day('2027-06-04')))
    expect(body).toContain('- [ ] **Line a** (`a`, JP): last checked 2026-12-13, re-check before **2027-06-14** (10 days left). Source: https://example.org/a')
    expect(body).toContain('CI starts failing on 2027-06-14.')
    const overdue = issueBody(helplinesDue(lines, day('2027-06-20')))
    expect(overdue).toContain('**CI is already failing because of this.**')
    expect(overdue).toContain('overdue: CI has failed since 2027-06-14')
  })

  it('uses the same issue title as the workflow, so it never opens two', () => {
    const workflow = readFileSync('.github/workflows/helpline-reminder.yml', 'utf8')
    expect(workflow).toContain(`title='${ISSUE_TITLE}'`)
    expect(workflow).toContain('labels[]=support')
  })
})

describe('repository labels', () => {
  const labels = JSON.parse(readFileSync('.github/labels.json', 'utf8'))

  it('defines every label the issue forms use', () => {
    const names = new Set(labels.map((l) => l.name))
    for (const file of readdirSync('.github/ISSUE_TEMPLATE').filter((f) => f.endsWith('.yml') && f !== 'config.yml')) {
      const used = /^labels:\s*\[(.*)\]/m.exec(readFileSync(`.github/ISSUE_TEMPLATE/${file}`, 'utf8'))?.[1] ?? ''
      for (const name of used.split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean)) {
        expect(names.has(name), `${file} uses "${name}"`).toBe(true)
      }
    }
  })

  it('gives each label a hex colour and a description GitHub accepts', () => {
    for (const l of labels) {
      expect(l.color, l.name).toMatch(/^[0-9a-f]{6}$/)
      expect(l.description.length, l.name).toBeLessThanOrEqual(100)
    }
  })
})
