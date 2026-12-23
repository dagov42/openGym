// Time text for the standalone Timer (views/Timer.jsx, #2116): a stopwatch reads to a tenth of
// a second, a countdown to whole seconds. Pure, so the clock in the view and its tests agree.

export const COUNTDOWN_PRESETS = [20, 30, 60, 120, 300]

const whole = ms => Math.max(0, Math.floor(Number(ms) || 0))
const clock = total => {
  const h = Math.floor(total / 3600)
  const m = Math.floor(total % 3600 / 60)
  const s = total % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

/** mm:ss.t (or h:mm:ss.t above an hour) for elapsed milliseconds, rounded down to a tenth. */
export function fmtStopwatch(ms) {
  const tenths = Math.floor(whole(ms) / 100)
  const totalSec = Math.floor(tenths / 10)
  return `${clock(totalSec)}.${tenths % 10}`
}

/** mm:ss (or h:mm:ss) for a countdown in milliseconds, rounded up so it reads 0:00 only at zero. */
export function fmtCountdown(ms) {
  return clock(Math.ceil(whole(ms) / 1000))
}

/** Append a lap at `ms` elapsed: its own split, and the running total at that tap. */
export function addLap(laps, ms) {
  const total = whole(ms)
  const prev = laps.length ? laps[laps.length - 1].total : 0
  return [...laps, { n: laps.length + 1, split: Math.max(0, total - prev), total }]
}
