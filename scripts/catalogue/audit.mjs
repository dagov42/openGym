#!/usr/bin/env node
// Semantic audit of catalogue/ (run by CI next to validate.mjs):
//
//   node scripts/catalogue/audit.mjs
//   node scripts/catalogue/audit.mjs --out audit.csv
//   node scripts/catalogue/audit.mjs --check
//   node scripts/catalogue/audit.mjs --update-baseline
//
// validate.mjs answers "is this a valid exercise record?". This audit answers the slower
// questions: does the name agree with its target muscles and equipment, is a cardio exercise
// filed as cardio, are two names too similar, and is the localized name written in the case its
// language uses? Those are judgement calls, so the output is a contributor queue rather than a
// second schema validator.
//
// --check compares the current issue fingerprints with scripts/catalogue/audit-baseline.json and
// fails only on issues that are not in the baseline. The baseline is the known catalogue debt:
// adding a new exercise with a new semantic mismatch makes CI red until the row is fixed or the
// baseline is deliberately refreshed. It never hides a change that removes an issue.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '../..')
const CAT = path.join(ROOT, 'catalogue')
const BASELINE = path.join(HERE, 'audit-baseline.json')

const CASE_SENTENCE = new Set(['ru', 'uk', 'pl', 'cs', 'da', 'sv', 'lt', 'hu', 'tr', 'vi', 'id', 'es', 'fr', 'it', 'pt', 'pt-BR'])
const CASE_GERMAN = new Set(['de'])
const NO_CASE = new Set(['ar', 'bn', 'fa', 'hi', 'ja', 'ko', 'th', 'zh', 'zh-TW'])
const CASE_LANGS = new Set([...CASE_SENTENCE, ...CASE_GERMAN, ...NO_CASE])
const NO_KIND = new Set(['stretching', 'mobility', 'yoga', 'pilates', 'cardio', 'rehab'])

const asList = value => (Array.isArray(value) ? value : value ? [value] : [])
const norm = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const words = value => norm(value).replace(/[^a-z0-9]+/g, ' ').trim()
const hasAny = (list, values) => list.some(x => values.some(v => x === v))
const musclesOf = e => [...new Set([e.target, ...asList(e.secondaryMuscles)].filter(Boolean).map(norm))]

const MUSCLE_GROUPS = {
  calf: ['calves', 'calf'],
  curl: ['biceps', 'forearms', 'hamstrings', 'wrist flexors', 'wrist extensors', 'abs', 'shins', 'calves', 'feet'],
  row: ['lats', 'upper back', 'rhomboids', 'traps', 'trapezius', 'back'],
  squat: ['quads', 'quadriceps', 'glutes', 'hamstrings'],
  deadlift: ['glutes', 'hamstrings', 'quads', 'quadriceps', 'back', 'spine', 'upper back'],
  pull: ['lats', 'upper back', 'biceps', 'back'],
  bench: ['pectorals', 'chest'],
  overhead: ['front delts', 'side delts', 'deltoids', 'delts', 'triceps'],
  raise: ['front delts', 'side delts', 'rear delts', 'deltoids', 'delts'],
  triceps: ['triceps'],
  crunch: ['abs', 'abdominals', 'obliques', 'core', 'calves', 'shins', 'feet'],
  shrug: ['traps', 'trapezius'],
  fly: ['pectorals', 'chest', 'rear delts', 'side delts', 'deltoids', 'delts'],
  pushdown: ['triceps'],
}

// The name is the claim; the target/secondary muscles are the catalogue's answer. These rules
// only fire when the name makes a specific claim, so "raise" alone is not enough.
const NAME_MUSCLE = [
  { rule: 'name-muscle-calf', re: /\b(calf|calves)\b/, group: 'calf' },
  { rule: 'name-muscle-curl', re: /\bcurl\b/, group: 'curl' },
  { rule: 'name-muscle-row', re: /\b(row|rowing)\b/, group: 'row' },
  { rule: 'name-muscle-squat', re: /\bsquat\b(?!\s+(cage|position|row))/, group: 'squat' },
  { rule: 'name-muscle-deadlift', re: /\bdeadlift\b/, group: 'deadlift' },
  { rule: 'name-muscle-pull', re: /\b(pull.?up|chin.?up|pulldown|pull.?down)\b(?!\s*(cage|machine|bar))/, group: 'pull' },
  { rule: 'name-muscle-bench', re: /\b(bench|chest)\s*press\b/, group: 'bench' },
  { rule: 'name-muscle-overhead', re: /\b(overhead|military|shoulder)\s*press\b/, group: 'overhead' },
  { rule: 'name-muscle-raise', re: /\b(lateral|front|rear|side)\s*raise\b/, group: 'raise' },
  { rule: 'name-muscle-triceps', re: /\btriceps?\b.*\b(extension|pushdown)\b|\bpushdown\b/, group: 'triceps' },
  { rule: 'name-muscle-crunch', re: /\b(crunch|sit.?up)\b/, group: 'crunch' },
  { rule: 'name-muscle-shrug', re: /\bshrug\b/, group: 'shrug' },
  { rule: 'name-muscle-fly', re: /\b(fly|flye)\b/, group: 'fly' },
]

const EQ_GROUPS = {
  barbell: ['barbell', 'ez barbell', 'olympic barbell', 'trap bar', 'smith machine', 'landmine'],
  dumbbell: ['dumbbell'],
  kettlebell: ['kettlebell', 'clubbell', 'macebell'],
  cable: ['cable', 'leverage machine', 'smith machine'],
  smith: ['smith machine'],
  band: ['band', 'resistance band'],
  machine: ['leverage machine', 'sled machine', 'smith machine', 'stationary bike', 'elliptical machine', 'stepmill machine', 'skierg machine', 'upper body ergometer'],
}
const NAME_EQ = [
  { rule: 'name-equipment-barbell', re: /\bbarbell\b/, group: 'barbell' },
  { rule: 'name-equipment-dumbbell', re: /\bdumbbell\b/, group: 'dumbbell' },
  { rule: 'name-equipment-kettlebell', re: /\bkettlebell\b/, group: 'kettlebell' },
  { rule: 'name-equipment-cable', re: /\bcable\b/, group: 'cable' },
  { rule: 'name-equipment-smith', re: /\bsmith\b/, group: 'smith' },
  { rule: 'name-equipment-band', re: /\b(band|resistance band)\b/, group: 'band' },
  { rule: 'name-equipment-machine', re: /\bmachine\b/, group: 'machine' },
]

const CARDIO_MACHINE = /\b(treadmill|elliptical|stepmill|stationary bike|rowing machine|rower|ski erg|skierg|assault bike|upper body ergometer)\b/
const CARDIO_WORDS = /\b(run|jog|walk|sprint|hike|cycle|cycling|bike|swim|rowing|rower|treadmill|elliptical|stepmill|jump rope|skipping)\b/
const STRENGTH_EQ = new Set(['barbell', 'dumbbell', 'ez barbell', 'olympic barbell', 'trap bar', 'smith machine', 'sled machine', 'weight plate', 'landmine'])
const STRENGTH_CAT = new Set(['strength', 'olympic', 'calisthenics'])
const TYPO_WORDS = new Map([
  ['dumbell', 'dumbbell'], ['dumbel', 'dumbbell'], ['barbel', 'barbell'], ['barbelll', 'barbell'],
  ['recieve', 'receive'], ['seperate', 'separate'], ['weigth', 'weight'], ['wieght', 'weight'],
  ['machin', 'machine'], ['exercize', 'exercise'], ['presss', 'press'], ['squatt', 'squat'],
])

const issue = (severity, rule, file, id, field, value, message) => ({ severity, rule, file, id, field, value, message })
const fingerprint = x => [x.rule, x.file, x.id, x.field, x.value].join('|')

/** A name reduced to its meaningful words, for duplicate detection. */
export function nameKey(name) {
  return words(name)
    .replace(/\b(male|female)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Case problems in a localized name, by the locale's own convention. */
export function auditLocalizedName(lang, name, convention = 'sentence') {
  if (!CASE_LANGS.has(lang) || NO_CASE.has(lang) || typeof name !== 'string' || !name.trim()) return []
  const out = []
  const letters = [...name].filter(ch => /\p{L}/u.test(ch))
  if (!letters.length) return out
  const first = letters[0]
  const firstUpper = first.toUpperCase() === first && first.toLowerCase() !== first
  const firstLower = first.toLowerCase() === first && first.toUpperCase() !== first
  if (convention === 'lower' && firstUpper) out.push('starts uppercase')
  else if (convention !== 'lower' && firstLower) out.push('starts lowercase')
  const allCaps = letters.length > 2 && letters.every(ch => ch.toUpperCase() === ch && ch.toLowerCase() !== ch)
  if (allCaps) out.push('all caps')
  // German nouns are capitalised internally, so only sentence-case languages get this check.
  if (CASE_SENTENCE.has(lang) && convention !== 'lower' && firstUpper && letters.slice(1).some(ch => ch.toUpperCase() === ch && ch.toLowerCase() !== ch)) {
    out.push('internal capital')
  }
  return out
}

/** All issues for one English catalogue record. */
export function auditExercise(e) {
  if (!e || !e.id || e.variantOf) return []
  const file = `catalogue/exercises/${e.id}.json`
  const out = []
  const name = String(e.name || '')
  // A parenthetical is a modifier or the kit around the movement ("calf raise (bench press
  // machine)", "squat (inside squat cage)"). Rules read the movement, not those brackets.
  const movement = name.replace(/\([^)]*\)/g, ' ')
  const muscles = musclesOf(e)
  const cat = e.category || ''

  for (const rule of NAME_MUSCLE) {
    if (!rule.re.test(movement)) continue
    if (rule.group === 'raise' && /\b(leg|hip|knee|foot|toe)\b/.test(movement)) continue
    if (NO_KIND.has(cat)) continue
    if (hasAny(muscles, MUSCLE_GROUPS[rule.group])) continue
    out.push(issue('warning', rule.rule, file, e.id, 'muscles', muscles.join(';'),
      `${name} does not target ${MUSCLE_GROUPS[rule.group].join(' / ')}`))
  }

  for (const rule of NAME_EQ) {
    if (!rule.re.test(movement)) continue
    if (EQ_GROUPS[rule.group].includes(e.equipment)) continue
    out.push(issue('warning', rule.rule, file, e.id, 'equipment', e.equipment || '',
      `${name} names ${rule.group} but equipment is ${e.equipment || 'missing'}`))
  }

  if (e.bodyPart !== 'cardio' && STRENGTH_CAT.has(cat) && CARDIO_WORDS.test(name) && CARDIO_MACHINE.test(name)) {
    out.push(issue('warning', 'cardio-body-part', file, e.id, 'bodyPart', e.bodyPart || '',
      `${name} names cardio equipment but bodyPart is ${e.bodyPart || 'missing'}`))
  }
  if (e.bodyPart === 'cardio' && STRENGTH_EQ.has(e.equipment) && !CARDIO_MACHINE.test(name)) {
    out.push(issue('warning', 'cardio-equipment', file, e.id, 'equipment', e.equipment,
      `cardio exercise uses strength equipment ${e.equipment}`))
  }

  if (/\b([a-z]{2,})\s+\1\b/i.test(name)) {
    out.push(issue('warning', 'name-repeated-word', file, e.id, 'name', name, `repeated word in ${name}`))
  }
  for (const [bad, good] of TYPO_WORDS) {
    if (new RegExp(`\\b${bad}\\b`, 'i').test(name)) {
      out.push(issue('warning', 'name-typo', file, e.id, 'name', name, `${bad} should be ${good}`))
    }
  }

  if (e.category === 'cardio' && e.bodyPart !== 'cardio') {
    out.push(issue('warning', 'cardio-category-body', file, e.id, 'bodyPart', e.bodyPart || '',
      `category cardio but bodyPart is ${e.bodyPart || 'missing'}`))
  }
  return out
}

/** Duplicate normalized names, excluding the catalogue's explicit male/female drawings. */
export function auditDuplicates(exercises) {
  const seen = new Map()
  const out = []
  for (const e of exercises) {
    if (!e || e.variantOf || typeof e.name !== 'string') continue
    const key = nameKey(e.name)
    if (!key) continue
    const prev = seen.get(key)
    if (!prev) { seen.set(key, e); continue }
    if (prev.femaleVariant === e.id || e.femaleVariant === prev.id || prev.maleVariant === e.id || e.maleVariant === prev.id) continue
    out.push(issue('warning', 'duplicate-name', `catalogue/exercises/${e.id}.json`, e.id, 'name', e.name,
      `normalized name duplicates ${prev.id} (${prev.name})`))
  }
  return out
}

/** Localized-name casing across all language packs. */
export function auditI18n(i18n) {
  const out = []
  for (const [lang, rows] of Object.entries(i18n || {})) {
    if (!CASE_LANGS.has(lang) || NO_CASE.has(lang)) continue
    // Catalogue translations are not one style: most European packs are lower-case and a few
    // (German, Czech, Russian) are sentence/title case. Flag the minority, not the convention.
    let lower = 0
    let upper = 0
    for (const row of Object.values(rows || {})) {
      const name = row?.name
      if (typeof name !== 'string' || !name.trim()) continue
      const first = [...name].find(ch => /\p{L}/u.test(ch))
      if (!first) continue
      if (first.toLowerCase() === first && first.toUpperCase() !== first) lower++
      else if (first.toUpperCase() === first && first.toLowerCase() !== first) upper++
    }
    const convention = lower > upper ? 'lower' : 'sentence'
    for (const [id, row] of Object.entries(rows || {})) {
      if (!row || typeof row.name !== 'string') continue
      const problems = auditLocalizedName(lang, row.name, convention)
      for (const problem of problems) {
        out.push(issue('warning', `i18n-${problem.replace(/\s+/g, '-')}`, `catalogue/i18n/${lang}.json`, id,
          'name', row.name, `${lang}: ${problem}`))
      }
    }
  }
  return out
}

export function auditCatalogue(dir = CAT) {
  const exDir = path.join(dir, 'exercises')
  const i18nDir = path.join(dir, 'i18n')
  const exercises = fs.readdirSync(exDir).filter(f => /^\d{4,5}\.json$/.test(f)).sort()
    .map(f => JSON.parse(fs.readFileSync(path.join(exDir, f), 'utf8')))
  const i18n = {}
  if (fs.existsSync(i18nDir)) {
    for (const f of fs.readdirSync(i18nDir).filter(f => f.endsWith('.json')).sort()) {
      i18n[f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(i18nDir, f), 'utf8'))
    }
  }
  const issues = [
    ...exercises.flatMap(auditExercise),
    ...auditDuplicates(exercises),
    ...auditI18n(i18n),
  ].sort((a, b) => (fingerprint(a) < fingerprint(b) ? -1 : fingerprint(a) > fingerprint(b) ? 1 : 0))
  return { exercises, i18n, issues }
}

export function toCsv(issues) {
  const esc = value => `"${String(value ?? '').replace(/"/g, '""')}"`
  const head = ['severity', 'rule', 'file', 'id', 'field', 'value', 'message']
  return [head.join(','), ...issues.map(x => head.map(k => esc(x[k])).join(','))].join('\n') + '\n'
}

function printIssues(issues) {
  for (const x of issues) console.log(`${x.file}: ${x.message} [${x.rule}]`)
}

function readBaseline(file) {
  try { return new Set(JSON.parse(fs.readFileSync(file, 'utf8')).issues || []) } catch { return new Set() }
}

function writeBaseline(file, issues) {
  fs.writeFileSync(file, JSON.stringify({ version: 1, issues: [...new Set(issues.map(fingerprint))].sort() }, null, 2) + '\n')
}

function main() {
  const check = process.argv.includes('--check')
  const update = process.argv.includes('--update-baseline')
  const outIdx = process.argv.indexOf('--out')
  const out = outIdx >= 0 ? process.argv[outIdx + 1] : null
  const { exercises, issues } = auditCatalogue(CAT)
  const baseline = readBaseline(BASELINE)
  const known = new Set(baseline)
  const fresh = issues.filter(x => !known.has(fingerprint(x)))
  const byRule = {}
  for (const x of issues) byRule[x.rule] = (byRule[x.rule] || 0) + 1

  if (update) {
    writeBaseline(BASELINE, issues)
    console.log(`catalogue audit baseline updated: ${issues.length} issue(s)`)
    return
  }
  if (out) fs.writeFileSync(out, toCsv(issues))
  console.log(`catalogue audit: ${exercises.length} entries, ${issues.length} issue(s), ${fresh.length} new`)
  for (const [rule, n] of Object.entries(byRule).sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)} ${rule}`)
  if (fresh.length) { console.log('\nNew issue(s):'); printIssues(fresh) }
  if (check && fresh.length) {
    console.error(`\n${fresh.length} new catalogue issue(s); fix them or run --update-baseline deliberately.`)
    process.exitCode = 1
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
