#!/usr/bin/env node
// Builds the app's exercise data from catalogue/, the one place exercises are edited.
//
//   node scripts/catalogue/build.mjs           write the generated files
//   node scripts/catalogue/build.mjs --check   fail if they are out of date (CI)
//
// catalogue/exercises/<id>.json   one exercise, in English (name, muscles, description, steps)
// catalogue/i18n/<lang>.json      { "<id>": { name, description, instructions } } per language
//
// Generated, never edited by hand:
//   frontend/src/lib/exercises-data.js        EXDB: the list the app indexes and searches
//   frontend/src/lib/exercise-groups-data.js  EXGROUPS/EXGROUP: the picker's movement families
//   frontend/src/lib/exercise-muscle-map.json muscle-map corrections (catalogue "muscleMap")
//   frontend/src/instr/<lang>.js              instruction steps, loaded with the language
//   frontend/src/exercise-names/<lang>.js     translated names, loaded with the language
//   frontend/src/exercise-desc/<lang>.js      descriptions, loaded when one is shown
// and then api/coach/core/library-data.js through build-coach-assets.mjs.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { validateCatalogue } from './validate.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const CAT = path.join(ROOT, 'catalogue')
const SRC = path.join(ROOT, 'frontend/src')
const check = process.argv.includes('--check')

const { exercises, i18n, problems } = validateCatalogue(CAT)
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}

// Old ids sort the way they always did (by name, as the dataset shipped); the list order is what
// the library shows before any filter, so it should not jump around between releases.
const rows = exercises
  .filter(e => !e.variantOf)
  .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : 1))
  .map(e => {
    const row = {
      id: e.id, n: e.name, bp: e.bodyPart, eq: e.equipment, tg: e.target,
      mg: e.secondaryMuscles[0] || '', sm: e.secondaryMuscles,
      img: e.id + '.webp', gif: e.id + '.mp4',
    }
    if (e.category) row.cat = e.category
    if (e.machineKind) row.mk = e.machineKind
    if (e.assisted) row.assisted = 1
    if (e.hold) row.hd = 1
    if (e.side) row.sd = 1
    if (e.track === 'distance') row.ds = 1
    if (e.needs) row.nd = e.needs
    if (e.femaleVariant) row.fv = e.femaleVariant
    if (e.maleVariant) row.mv = e.maleVariant
    return row
  })

// Movement families for the exercise picker. The curated file is the source of truth: a group is
// a presentation family only, so this never changes an exercise id or the catalogue rows.
const groupsFile = path.join(CAT, 'groups.json')
let groups
try {
  groups = JSON.parse(fs.readFileSync(groupsFile, 'utf8'))
} catch (e) {
  console.error(`catalogue/groups.json: ${e.message}`)
  process.exit(1)
}
const groupProblems = []
const rowById = new Map(rows.map(r => [r.id, r]))
const seenVariants = new Map()
const seenGroupIds = new Set()
const seenLabels = new Set()
if (groups?.version !== 1 || !Array.isArray(groups.groups)) groupProblems.push('groups.json: version 1 and a groups array are required')
for (const [i, g] of (Array.isArray(groups?.groups) ? groups.groups : []).entries()) {
  const where = `groups[${i}]`
  if (typeof g?.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(g.id)) groupProblems.push(`${where}: invalid id`)
  else if (seenGroupIds.has(g.id)) groupProblems.push(`${where}: duplicate id ${g.id}`)
  else seenGroupIds.add(g.id)
  if (typeof g?.label !== 'string' || !g.label.trim()) groupProblems.push(`${where}: label is required`)
  else if (seenLabels.has(g.label)) groupProblems.push(`${where}: duplicate label ${g.label}`)
  else seenLabels.add(g.label)
  if (typeof g?.bodyPart !== 'string' || !g.bodyPart.trim()) groupProblems.push(`${where}: bodyPart is required`)
  if (!Number.isFinite(g?.order)) groupProblems.push(`${where}: numeric order is required`)
  if (!Array.isArray(g?.variants) || g.variants.length < 2) groupProblems.push(`${where}: at least two variants are required`)
  for (const id of Array.isArray(g?.variants) ? g.variants : []) {
    const exercise = rowById.get(id)
    if (!exercise) { groupProblems.push(`${where}: variant ${id} is not a built-in exercise`); continue }
    if (seenVariants.has(id)) groupProblems.push(`${where}: ${id} is already in ${seenVariants.get(id)}`)
    else seenVariants.set(id, g.id)
    if (g.bodyPart && exercise.bp !== g.bodyPart) groupProblems.push(`${where}: ${id} is ${exercise.bp}, not ${g.bodyPart}`)
  }
}
if (groupProblems.length) {
  console.error(groupProblems.join('\n'))
  process.exit(1)
}
const groupRows = groups.groups
  .slice()
  .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label))
  .map(g => ({ id: g.id, label: g.label, bp: g.bodyPart, order: g.order, variants: g.variants.slice() }))
const groupOf = Object.fromEntries(groupRows.flatMap(g => g.variants.map(id => [id, g.id])))

const files = {}
const header = '// generated by scripts/catalogue/build.mjs from catalogue/ — do not edit\n'
// A drawing that is not an exercise of its own (a female figure of a male exercise) still has an
// id. The app never stores one, but a plan file or an import could carry it: it resolves to the
// exercise it draws, so that id can never land on "Unknown exercise".
const alias = Object.fromEntries(exercises.filter(e => e.variantOf).map(e => [e.id, e.variantOf]).sort())
// The data goes out as JSON.parse('…') rather than as an object literal: a JS engine parses a JSON
// string about a third faster than the same data as code (V8: ~300 -> ~190 ms for EXDB on pve),
// and EXDB is parsed on every start of the app.
const jsonLiteral = v => "JSON.parse('" + JSON.stringify(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029') + "')"
files['frontend/src/lib/exercise-groups-data.js'] = header +
  'export const EXGROUPS=' + jsonLiteral(groupRows) + '\n' +
  'export const EXGROUP=' + jsonLiteral(groupOf) + '\n'
files['frontend/src/lib/exercises-data.js'] = header + 'export const EXDB=' + jsonLiteral(rows) + '\n' +
  'export const EXALIAS=' + jsonLiteral(alias) + '\n'

const muscleMap = {}
for (const e of exercises) {
  if (!e.muscleMap) continue
  const m = e.muscleMap
  muscleMap[e.id] = {
    ...(m.bodyPart ? { bp: m.bodyPart } : {}),
    ...(m.primaries ? { primaries: m.primaries } : {}),
    ...(m.secondaries ? { secondaries: m.secondaries } : {}),
    ...(m.weights ? { muscleWeights: m.weights } : {}),
  }
}
files['frontend/src/lib/exercise-muscle-map.json'] = JSON.stringify(muscleMap, null, 1) + '\n'

const pack = (obj) => header + 'export default ' + jsonLiteral(obj) + '\n'
const byId = (pick) => Object.fromEntries(exercises.filter(e => !e.variantOf).map(e => [e.id, pick(e)]).filter(([, v]) => v && (!Array.isArray(v) || v.length)))
// Russian is written in sentence case inside a title: only the first letter of the whole name is
// capitalised, and the words stay lower-case; proper names are the exception. CSS `capitalize`
// cannot do that, so the ru pack is cased here and `ru` joins CASED_NAME_LANGS in i18n-core.
// Keep the list in step with the language's proper names and title-case rules.
const RU_PROPER = [
  'арнольд', 'брэдфорд', 'джефферсон', 'жиронд', 'зерчер', 'оттис', 'паллоф', 'пендлей',
  'поликвин', 'роки', 'свенд', 'скотт', 'смит', 'тейт', 'франкенштейн', 'зоттман', 'янда',
]
const ruCore = part => part.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '').toLocaleLowerCase('ru')
const ruProperSet = names => {
  const set = new Set(RU_PROPER)
  for (const name of Object.values(names)) {
    String(name).split(/\s+/u).forEach((part, i) => {
      // A capital inside a source name (not the sentence's first word) is the catalogue's own
      // proper-name marker: preserve it instead of guessing every transliteration.
      if (i > 0 && /\p{Lu}/u.test(part)) {
        const core = ruCore(part)
        if (/^\p{L}+$/u.test(core)) set.add(core)
      }
    })
  }
  return set
}
const ruFirst = (segment, upper) => {
  const chars = [...segment]
  const at = chars.findIndex(ch => /\p{L}/u.test(ch))
  if (at < 0) return segment
  return chars.slice(0, at).join('') +
    (upper ? chars[at].toLocaleUpperCase('ru') : chars[at].toLocaleLowerCase('ru')) +
    chars.slice(at + 1).join('').toLocaleLowerCase('ru')
}
const ruName = (name, proper) => {
  let word = 0
  return String(name).split(/(\s+)/u).map(part => {
    if (!part || /^\s+$/u.test(part)) return part
    const chars = [...part]
    const at = chars.findIndex(ch => /\p{L}/u.test(ch))
    if (at < 0) return part
    const prefix = chars.slice(0, at).join('')
    const core = chars.slice(at).join('')
    const first = word++ === 0
    const segments = core.split('-')
    return prefix + segments.map((segment, i) => {
      const key = ruCore(segment)
      const properWord = [...proper].some(p => key === p || key.startsWith(p))
      const upper = first ? i === 0 : i === 0 && properWord
      return ruFirst(segment, upper)
    }).join('-')
  }).join('')
}
files['frontend/src/instr/en.js'] = pack(byId(e => e.instructions))
files['frontend/src/exercise-desc/en.js'] = pack(byId(e => e.description))
for (const [lang, rowsOf] of Object.entries(i18n)) {
  const pick = key => Object.fromEntries(Object.entries(rowsOf).filter(([, r]) => r[key] && (!Array.isArray(r[key]) || r[key].length)).map(([id, r]) => [id, r[key]]))
  const instr = pick('instructions'), names = pick('name'), desc = pick('description')
  const proper = lang === 'ru' ? ruProperSet(names) : null
  const casedNames = lang === 'ru'
    ? Object.fromEntries(Object.entries(names).map(([id, n]) => [id, ruName(n, proper)]))
    : names
  if (Object.keys(instr).length) files[`frontend/src/instr/${lang}.js`] = pack(instr)
  if (Object.keys(names).length) files[`frontend/src/exercise-names/${lang}.js`] = pack(casedNames)
  if (Object.keys(desc).length) files[`frontend/src/exercise-desc/${lang}.js`] = pack(desc)
}

// Which languages have instruction and name packs, for i18n-core (a pack may be partial: anything
// it lacks falls back to English one exercise at a time).
const packLangs = dir => ['en', ...Object.keys(files).filter(f => f.startsWith(`frontend/src/${dir}/`)).map(f => f.slice(`frontend/src/${dir}/`.length, -3)).filter(l => l !== 'en').sort()]
files['frontend/src/lib/catalogue-langs.js'] = header +
  `export const INSTR_LANGS = ${JSON.stringify(packLangs('instr'))}\n` +
  `export const EXERCISE_NAME_LANGS = ${JSON.stringify(packLangs('exercise-names').filter(l => l !== 'en'))}\n`

// catalogue/browse/: one page per body part, so contributors can find an exercise's id without
// running the app. Text only, with a plain link to each still: thousands of pictures inline on a
// few pages would be a gallery of the licensed media, which the licence does not allow.
const slug = s => s.replace(/\s+/g, '-')
const visible = exercises.filter(e => !e.variantOf)
const parts = [...new Set(visible.map(e => e.bodyPart))].sort()
const cell = s => String(s || '').replace(/\|/g, '\\|')
files['catalogue/browse/README.md'] = '# Browse the catalogue\n\n' +
  'Generated by `scripts/catalogue/build.mjs`, do not edit. Each exercise links to its picture, © Gym visual, licensed for openGym only (see [NOTICE](../media/NOTICE.md)).\n\n' +
  parts.map(p => `- [${p}](${slug(p)}.md) (${visible.filter(e => e.bodyPart === p).length})`).join('\n') + '\n'
for (const p of parts) {
  const list = visible.filter(e => e.bodyPart === p).sort((a, b) => (a.name < b.name ? -1 : 1))
  files[`catalogue/browse/${slug(p)}.md`] = `# ${p}\n\nGenerated by \`scripts/catalogue/build.mjs\`, do not edit. Click an id to edit that exercise. ` +
    'Pictures © Gym visual, licensed for openGym only (see [NOTICE](../media/NOTICE.md)).\n\n' +
    '| id | name | equipment | target | |\n|---|---|---|---|---|\n' +
    list.map(e => `| [${e.id}](../exercises/${e.id}.json) | ${cell(e.name)} | ${cell(e.equipment)} | ${cell(e.target)} | [picture](../media/still/${e.id}.webp) |`).join('\n') + '\n'
}

let stale = []
for (const [rel, body] of Object.entries(files)) {
  const p = path.join(ROOT, rel)
  const cur = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null
  // Git may check out generated files with CRLF on Windows; that is not stale content.
  if (cur?.replace(/\r\n/g, '\n') === body) continue
  stale.push(rel)
  if (!check) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body) }
}
if (check) {
  if (stale.length) { console.error('Out of date, run node scripts/catalogue/build.mjs:\n  ' + stale.join('\n  ')); process.exit(1) }
  console.log(`catalogue: ${rows.length} exercises, generated files up to date`)
} else {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-coach-assets.mjs')], { stdio: 'inherit' })
  console.log(`catalogue: ${rows.length} exercises, ${stale.length} file(s) rewritten`)
}
