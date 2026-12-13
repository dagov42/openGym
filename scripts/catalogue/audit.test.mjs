import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  nameKey, auditLocalizedName, auditExercise, auditDuplicates, auditCatalogue, toCsv,
} from './audit.mjs'

const base = {
  id: '0001', name: 'barbell bench press', bodyPart: 'chest', equipment: 'barbell',
  category: 'strength', target: 'pectorals', secondaryMuscles: ['triceps', 'front delts'],
}

test('nameKey keeps variant numbers but ignores punctuation and gender drawings', () => {
  assert.equal(nameKey('cable lying close-grip curl'), 'cable lying close grip curl')
  assert.equal(nameKey('cable lying close grip curl'), 'cable lying close grip curl')
  assert.notEqual(nameKey('barbell upright row'), nameKey('barbell upright row v. 2'))
  assert.equal(nameKey('barbell bench press (male)'), nameKey('barbell bench press (female)'))
})

test('localized names are checked against the locale convention', () => {
  assert.deepEqual(auditLocalizedName('ru', 'Жим лёжа', 'sentence'), [])
  assert.deepEqual(auditLocalizedName('ru', 'жим лёжа', 'sentence'), ['starts lowercase'])
  assert.deepEqual(auditLocalizedName('de', 'Bankdrücken', 'sentence'), [])
  assert.deepEqual(auditLocalizedName('fr', 'développé couché', 'lower'), [])
  assert.deepEqual(auditLocalizedName('fr', 'Développé couché', 'lower'), ['starts uppercase'])
  assert.deepEqual(auditLocalizedName('ja', 'ベンチプレス', 'sentence'), [])
})

test('name, muscle and equipment rules report a mismatch', () => {
  assert.equal(auditExercise(base).length, 0)
  const wrong = auditExercise({ ...base, name: 'barbell calf raise', target: 'biceps', secondaryMuscles: [] })
  assert.ok(wrong.some(x => x.rule === 'name-muscle-calf'))
  const dumbbell = auditExercise({ ...base, name: 'dumbbell bench press', equipment: 'body weight' })
  assert.ok(dumbbell.some(x => x.rule === 'name-equipment-dumbbell'))
  assert.ok(auditExercise({ ...base, bodyPart: 'chest', category: 'cardio' }).some(x => x.rule === 'cardio-category-body'))
})

test('a parenthetical modifier does not turn kit into the movement', () => {
  const calf = auditExercise({
    ...base, name: 'lever calf raise (bench press machine)', bodyPart: 'lower legs', equipment: 'leverage machine',
    target: 'calves', secondaryMuscles: ['soleus'],
  })
  assert.equal(calf.some(x => x.rule === 'name-muscle-bench'), false)
})

test('cardio-looking names outside cardio and obvious typos are reported', () => {
  assert.ok(auditExercise({ ...base, name: 'run on treadmill', bodyPart: 'chest', category: 'strength' })
    .some(x => x.rule === 'cardio-body-part'))
  assert.ok(auditExercise({ ...base, name: 'dumbell bench press' }).some(x => x.rule === 'name-typo'))
  assert.ok(auditExercise({ ...base, name: 'bench bench press' }).some(x => x.rule === 'name-repeated-word'))
  assert.equal(auditExercise({ ...base, name: 'dynamic 90 90 hip twist' }).some(x => x.rule === 'name-repeated-word'), false)
})

test('normalized duplicate names are reported but variant numbers are not', () => {
  const rows = [
    { ...base, id: '0001', name: 'cable lying close-grip curl' },
    { ...base, id: '0002', name: 'cable lying close grip curl' },
    { ...base, id: '0003', name: 'cable lying close grip curl v. 2' },
    { ...base, id: '0004', name: 'other movement', femaleVariant: '0005' },
    { ...base, id: '0005', name: 'other movement', variantOf: '0004' },
  ]
  const issues = auditDuplicates(rows)
  assert.equal(issues.length, 1)
  assert.equal(issues[0].id, '0002')
})

test('CSV output quotes commas and quotes', () => {
  const csv = toCsv([{ severity: 'warning', rule: 'r', file: 'f', id: '1', field: 'name', value: 'a,b"c', message: 'm' }])
  assert.match(csv, /"a,b""c"/)
})

test('auditCatalogue reads a small source tree end to end', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-audit-'))
  fs.mkdirSync(path.join(dir, 'exercises'))
  fs.mkdirSync(path.join(dir, 'i18n'))
  fs.writeFileSync(path.join(dir, 'exercises/0001.json'), JSON.stringify(base))
  fs.writeFileSync(path.join(dir, 'i18n/ru.json'), JSON.stringify({ '0001': { name: 'Жим лёжа' } }))
  const { issues, exercises } = auditCatalogue(dir)
  assert.equal(exercises.length, 1)
  assert.equal(issues.length, 0)
  const good = fs.readdirSync(dir).length
  assert.equal(good, 2)
  fs.rmSync(dir, { recursive: true, force: true })
})
