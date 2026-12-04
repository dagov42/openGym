import { afterEach, describe, expect, it } from 'vitest'
import { _setLangState } from './i18n-core.js'
import ru from '../locales/ru.js'
import { unitText, fmtUnit } from './format.js'
import { fmtDist } from './distance.js'
import { challengeTitle, challengeCount } from './challenge-copy.js'
import { volumeParts } from './wrapped-cards.js'

afterEach(() => _setLangState('en', {}, null, null))

describe('unit labels follow the UI language', () => {
  it('shows tonnes in Russian, not the English t', () => {
    _setLangState('ru', ru, null, null)
    expect(unitText('t')).toBe('т')
    expect(unitText('km')).toBe('км')
    expect(unitText('mi')).toBe('ми')
    expect(unitText('km/h')).toBe('км/ч')
    expect(unitText('mph')).toBe('миль/ч')
    expect(fmtDist(5, 'km')).toBe('5 км')
    expect(challengeTitle({ id: 'volume', n: 5000, u: 'kg' }, 'kg')).toContain('5 т')
    expect(challengeTitle({ id: 'volume', n: 5000, u: 'kg' }, 'kg')).not.toContain(' t')
    expect(challengeCount({ id: 'volume', n: 5000, u: 'kg', have: 2500 }, 'kg')).toContain('2,5 / 5 т')
    expect(volumeParts(5000, 'kg')).toEqual({ value: '5', unit: 'т' })
  })

  it('declines the Russian weigh-in challenge without the English preposition', () => {
    _setLangState('ru', ru, null, null)
    expect(challengeTitle({ id: 'weighins', n: 10 }, 'kg')).toBe('Взвешивайся 10 дней')
    expect(challengeTitle({ id: 'weighins', n: 2 }, 'kg')).toBe('Взвешивайся 2 дня')
    expect(challengeTitle({ id: 'weighins', n: 1 }, 'kg')).toBe('Взвешивайся 1 день')
  })

  it('keeps the symbols in English', () => {
    expect(fmtUnit('kg')).toBe('kg')
    expect(unitText('t')).toBe('t')
    expect(fmtDist(5, 'km')).toBe('5 km')
  })
})
