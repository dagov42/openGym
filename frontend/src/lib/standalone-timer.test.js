import { describe, expect, it } from 'vitest'
import { fmtStopwatch, fmtCountdown, addLap, COUNTDOWN_PRESETS } from './standalone-timer.js'

describe('standalone timer text (#2116)', () => {
  it('a stopwatch reads mm:ss.t (and h:mm:ss.t past an hour)', () => {
    expect(fmtStopwatch(0)).toBe('00:00.0')
    expect(fmtStopwatch(41_300)).toBe('00:41.3')
    expect(fmtStopwatch(61_290)).toBe('01:01.2')
    expect(fmtStopwatch(3_723_400)).toBe('1:02:03.4')
    expect(fmtStopwatch(-50)).toBe('00:00.0')
  })

  it('a countdown rounds up until zero, so it does not show 0:00 early', () => {
    expect(fmtCountdown(20_000)).toBe('00:20')
    expect(fmtCountdown(19_001)).toBe('00:20')
    expect(fmtCountdown(1)).toBe('00:01')
    expect(fmtCountdown(0)).toBe('00:00')
    expect(fmtCountdown(300_000)).toBe('05:00')
  })

  it('a lap keeps its split and total, and the presets are the offered ones', () => {
    const one = addLap([], 41_300)
    const two = addLap(one, 90_000)
    expect(one).toEqual([{ n: 1, split: 41_300, total: 41_300 }])
    expect(two[1]).toEqual({ n: 2, split: 48_700, total: 90_000 })
    expect(COUNTDOWN_PRESETS).toEqual([20, 30, 60, 120, 300])
  })
})
