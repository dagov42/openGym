import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { whatsNewReleaseProblems } from './whats-new-release-check.mjs'
import { RELEASES } from '../../frontend/src/lib/whats-new-releases.js'
import { NOTES } from '../../frontend/src/lib/whats-new-i18n.js'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const version = JSON.parse(read('../../frontend/package.json')).version

test('the current release has complete bilingual What\'s New notes drawn from its changelog', () => {
  assert.deepEqual(whatsNewReleaseProblems(`v${version}`, read('../../CHANGELOG.md'), RELEASES, NOTES), [])
})

test('a missing release key is a release-check error', () => {
  const changelog = '## v1.0.0\n\n- English line\n\n### По-русски\n\n- Русская строка\n'
  const found = whatsNewReleaseProblems('v1.0.0', changelog, {}, { en: {}, ru: {} })
  assert.ok(found.some(line => line.includes('no RELEASES entry for 1.0.0')), found.join('; '))
})

test('a missing or untranslated Russian item is a release-check error', () => {
  const releases = { '1.0.0': ['one'] }
  const notes = { en: { one: 'English line' }, ru: { one: 'English line' } }
  const changelog = '## v1.0.0\n\n- English line\n\n### По-русски\n\n- Русская строка\n'
  const found = whatsNewReleaseProblems('v1.0.0', changelog, releases, notes)
  assert.ok(found.some(line => line.includes('NOTES.ru.one is not translated')), found.join('; '))
})

test('What\'s New text that is absent from the matching release-notes block is rejected', () => {
  const releases = { '1.0.0': ['one'] }
  const notes = { en: { one: 'English line' }, ru: { one: 'Русская строка' } }
  const englishMissing = '## v1.0.0\n\n- Совсем другая строка\n\n### По-русски\n\n- Русская строка\n'
  const russianMissing = '## v1.0.0\n\n- English line\n\n### По-русски\n\n- Другая строка\n'
  assert.ok(whatsNewReleaseProblems('v1.0.0', englishMissing, releases, notes).some(line => line.includes('English text for one is not')))
  assert.ok(whatsNewReleaseProblems('v1.0.0', russianMissing, releases, notes).some(line => line.includes('Russian text for one is not')))
})

test('a release without the Russian notes block or with mismatched bullet counts is rejected', () => {
  const releases = { '1.0.0': ['one'] }
  const notes = { en: { one: 'English line' }, ru: { one: 'Русская строка' } }
  const noRussian = '## v1.0.0\n\n- English line\n'
  const found = whatsNewReleaseProblems('v1.0.0', noRussian, releases, notes)
  assert.ok(found.some(line => line.includes('no "### По-русски" block')), found.join('; '))
  const uneven = '## v1.0.0\n\n- English line\n- Extra English\n\n### По-русски\n\n- Русская строка\n'
  assert.ok(whatsNewReleaseProblems('v1.0.0', uneven, releases, notes).some(line => line.includes('different bullet counts')))
})
