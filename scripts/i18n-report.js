#!/usr/bin/env node
// Reports translated-string coverage for locale dictionaries and public datasets.
// Missing optional data translations are reported as intentional English fallbacks,
// not treated as errors. Required dictionary/data fields are enforced by tests/validator.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import en from '../src/i18n/en.js'
import ja from '../src/i18n/ja.js'
import id from '../src/i18n/id.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (name) => JSON.parse(readFileSync(join(root, 'public/data', name), 'utf8'))
const locales = { en, ja, id }
const dictionaryLeaves = (node) => {
  if (typeof node === 'string') return [node]
  if (Array.isArray(node)) return node.flatMap(dictionaryLeaves)
  if (node && typeof node === 'object') return Object.values(node).flatMap(dictionaryLeaves)
  return []
}
const rows = []
for (const [locale, dictionary] of Object.entries(locales)) {
  const values = dictionaryLeaves(dictionary)
  const translated = values.filter((value) => typeof value === 'string' && value.trim()).length
  rows.push({ source: 'interface', locale, translated, total: values.length })
}
const prompts = read('prompts.json')
const hours = read('hours.json')
const support = read('support.json')
const add = (source, records, getter) => {
  for (const locale of Object.keys(locales)) {
    const values = records.flatMap(getter)
    const present = values.filter((map) => typeof map?.[locale] === 'string' && map[locale].trim()).length
    rows.push({ source, locale, translated: present, total: values.length })
  }
}
add('prompt cards', prompts, (item) => [item.text])
add('lit-hour labels/places', hours, (item) => [item.label, item.place])
add('support resource names', support, (item) => [item.name])
for (const row of rows) {
  const percent = row.total ? ((row.translated / row.total) * 100).toFixed(1) : 'n/a'
  console.log(`${row.source.padEnd(24)} ${row.locale}: ${row.translated}/${row.total} (${percent}%)`)
}
const fallbacks = rows.filter((row) => row.locale !== 'en' && row.translated < row.total)
if (fallbacks.length) {
  console.log('Optional translations missing (English fallback applies):')
  for (const row of fallbacks) console.log(`  - ${row.source} / ${row.locale}: ${row.total - row.translated}`)
}
