// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({ loadLink: vi.fn(), refresh: vi.fn(), daysIn: vi.fn(), FRESH_MS: 30 * 60e3 }))
vi.mock('./sister-nutrition.js', () => mock)
import { nutritionForCoach } from './coach-nutrition.js'

const now = Date.parse('2026-12-18T12:00:00')
const shared = { coach: { share: { nutrition: true } } }

beforeEach(() => {
  vi.clearAllMocks()
  mock.refresh.mockResolvedValue(null)
})

describe('nutritionForCoach', () => {
  it('is null while the Coach food switch is off', async () => {
    expect(await nutritionForCoach({ coach: { share: {} } }, { now })).toBe(null)
    expect(mock.loadLink).not.toHaveBeenCalled()
  })

  it('refreshes the 28-day window and sends only numeric day fields', async () => {
    mock.loadLink.mockReturnValue({ url: 'https://nutrition.secret', hint: 'abcd', at: now - 1000, error: null })
    mock.daysIn.mockReturnValue([
      { date: '2026-12-17', kcal: 2300, protein: 130, carbs: 235, fat: 75, partial: false, target: { kcal: 2300, protein: 130 }, proteinMeals: 3, note: 'private meal' },
    ])
    const out = await nutritionForCoach(shared, { to: '2026-12-18', now })
    expect(mock.refresh).toHaveBeenCalledWith({ from: '2026-11-21', to: '2026-12-18', now })
    expect(out.source).toBe('opennutrition')
    expect(out.asOf).toBe(now - 1000)
    expect(out.stale).toBe(false)
    expect(out.days).toEqual([{ date: '2026-12-17', kcal: 2300, protein: 130, carbs: 235, fat: 75, partial: false, target: { kcal: 2300, protein: 130 } }])
    expect(out.coverage).toEqual({ calendarDays: 28, logged: 1, complete: 1, partial: 0 })
    expect(JSON.stringify(out)).not.toMatch(/secret|hint|abcd|private meal|proteinMeals/)
  })

  it('keeps stale/error metadata but never invents a block without a link', async () => {
    mock.loadLink.mockReturnValue({ url: 'https://nutrition.secret', hint: 'abcd', at: now - 40 * 60e3, error: 'unreachable' })
    mock.daysIn.mockReturnValue([])
    const out = await nutritionForCoach(shared, { to: '2026-12-18', now })
    expect(out.stale).toBe(true)
    expect(out.error).toBe('unreachable')
    expect(out.days).toEqual([])
    mock.loadLink.mockReturnValue(null)
    expect(await nutritionForCoach(shared, { to: '2026-12-18', now })).toBe(null)
  })
})
