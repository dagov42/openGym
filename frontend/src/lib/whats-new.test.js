// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { itemsFor, normalizeVersion, readSeen, RELEASES, shouldShow, writeSeen, SEEN_KEY } from './whats-new.js'

afterEach(() => { try { localStorage.removeItem(SEEN_KEY) } catch { /* no storage */ } })

describe('whats-new data', () => {
  it('finds the notes for a version and strips build metadata', () => {
    expect(itemsFor('1.4.8')).toHaveLength(4)
    expect(itemsFor('1.4.8.1+2026-11-18')).toEqual(itemsFor('1.4.8.1'))
    expect(normalizeVersion('1.4.6+2026-11-16')).toBe('1.4.6')
    expect(itemsFor('9.9.9')).toBeNull()
    RELEASES['0.0.1'] = []
    try { expect(itemsFor('0.0.1')).toBeNull() } finally { delete RELEASES['0.0.1'] }
  })

  it('localizes the notes for the app language, derived locales included', () => {
    expect(itemsFor('1.4.12', 'ru')[0]).toContain('Месячные челленджи')
    expect(itemsFor('1.4.12', 'de-CH')[0]).toContain('Monatliche Challenges')
    expect(itemsFor('1.4.12', 'xx')).toEqual(itemsFor('1.4.12', 'en'))
    expect(itemsFor('1.4.12', 'ru')).not.toEqual(itemsFor('1.4.12', 'en'))
  })

  it('has bilingual notes for 1.4.18 and the restored sheet in 1.4.19', () => {
    expect(itemsFor('1.4.18', 'ru')).toHaveLength(5)
    expect(itemsFor('1.4.18', 'ru')).not.toEqual(itemsFor('1.4.18', 'en'))
    expect(itemsFor('1.4.18', 'ru')[0]).toContain('Фильтры истории')
    expect(itemsFor('1.4.19', 'ru')).toHaveLength(5)
    expect(itemsFor('1.4.19', 'ru')[0]).toContain('Что нового')
    expect(itemsFor('1.4.19', 'en')).toHaveLength(5)
    expect(itemsFor('1.4.18', 'he')).toEqual(itemsFor('1.4.18', 'en'))
  })

  it('has bilingual notes for 1.4.20', () => {
    expect(itemsFor('1.4.20', 'ru')).toHaveLength(5)
    expect(itemsFor('1.4.20', 'en')).toHaveLength(5)
    expect(itemsFor('1.4.20', 'ru')[0]).toContain('Колесо чисел')
    expect(itemsFor('1.4.20', 'ru')).not.toEqual(itemsFor('1.4.20', 'en'))
  })

  it('shows only for a newer version with notes, and waits while busy', () => {
    expect(shouldShow('', '1.4.8', { firstRun: true })).toBe('no')
    expect(shouldShow('', '1.4.8')).toBe('no')
    expect(shouldShow('1.4.8', '1.4.8')).toBe('no')
    expect(shouldShow('1.4.7', '1.4.8')).toBe('show')
    expect(shouldShow('1.4.7', '1.4.8', { busy: true })).toBe('wait')
    expect(shouldShow('1.5.0', '1.4.8')).toBe('no')
    expect(shouldShow('1.4.8.1', '1.4.8')).toBe('no')
    expect(shouldShow('1.4.8', '9.9.9')).toBe('no')
  })

  it('reads and writes the device version without throwing', () => {
    expect(readSeen()).toBe('')
    writeSeen('1.4.8')
    expect(readSeen()).toBe('1.4.8')
  })
})
