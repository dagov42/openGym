import { afterEach, describe, expect, it } from 'vitest'
import { _setLangState } from './i18n-core.js'
import { challengeTitle, themeLabel } from './challenge-copy.js'

afterEach(() => _setLangState('en', null, null, null))

describe('monthly challenge Russian labels', () => {
  it('keeps the variety theme and the Mix it up goal distinct instead of both reading «Разнообразие»', async () => {
    const { default: ru } = await import('../locales/ru.js')
    _setLangState('ru', ru, null, null)
    const goal = challengeTitle({ id: 'variety', n: 8 }, 'kg')
    expect(themeLabel('variety')).toBe('Разные упражнения')
    expect(goal).toBe('Попробуй новое')
    expect(themeLabel('variety')).not.toBe(goal)
    expect(themeLabel('variety')).not.toMatch(/Разнообразие/)
  })
})
