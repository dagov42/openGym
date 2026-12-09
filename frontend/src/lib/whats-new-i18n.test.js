import { describe, expect, it } from 'vitest'
import { NOTES } from './whats-new-i18n.js'
import { LANGS, baseLang } from './i18n-core.js'
import { RELEASES } from './whats-new.js'

const keys = [...new Set(Object.values(RELEASES).flat())]

describe('What’s new translations', () => {
  it('has a complete text table for every release key in English', () => {
    expect(Object.keys(NOTES.en).sort()).toEqual(keys.sort())
    for (const key of keys) expect(NOTES.en[key].trim()).not.toBe('')
  })

  it('covers every language the app ships and every key it can show', () => {
    for (const lang of Object.keys(LANGS)) {
      const table = NOTES[baseLang(lang)]
      expect(table, lang).toBeTruthy()
      for (const key of keys) expect(table[key], `${lang}.${key}`).toBeTruthy()
    }
  })
})
