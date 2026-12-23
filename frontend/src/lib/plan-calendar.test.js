// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { planCalendarEvents, planCalendarIcs, foldIcs, icsText } from './plan-calendar.js'

const ROUTINE = {
  id: 'r1', name: 'Push Day', note: 'Warm up well.',
  ex: [{ id: '0025', sets: 2, reps: 5, weight: 60 }],
}
const ROW = { id: 'r2', name: 'Pull Day', ex: [{ id: '0027', sets: 2, reps: 8, weight: 50 }] }
const base = (over = {}) => ({
  unit: 'kg', workouts: [], week: {}, dayPlan: {}, routines: [ROUTINE, ROW],
  scheduleMode: 'week', ...over,
})
const at = (day, h, m = 0) => new Date(day + 'T00:00:00').setHours(h, m, 0, 0)
const done = (day, start, mins, id = 'r1') => ({
  id: 'w' + day, d: day, name: id, routineIds: [id], start, end: start + mins * 60000,
  entries: [{ id: '0025', sets: [{ w: 60, r: 5, done: true }] }],
})

describe('planCalendarEvents (#2141)', () => {
  it('mirrors a fixed week as one weekly recurring event per planned weekday', () => {
    const S = base({ week: { 1: ['r1'], 3: ['r2'] } }) // Monday and Wednesday; 2026-12-23 is a Wednesday
    const events = planCalendarEvents(S, { today: '2026-12-23' })
    expect(events.map(e => [e.title, e.date, e.rrule])).toEqual([
      ['Push Day', '2026-12-28', 'FREQ=WEEKLY'],
      ['Pull Day', '2026-12-23', 'FREQ=WEEKLY'],
    ])
    expect(events[0].description).toContain('Push Day')
    expect(events[0].description).toContain('Warm up well.')
    expect(events[0].description).toMatch(/bench press: .*2 × 5/i)
    expect(events[0].description).toContain('60 kg')
  })

  it('a combined weekday is one event, and its description holds both routines', () => {
    const S = base({ week: { 1: ['r1', 'r2'] } })
    const [e] = planCalendarEvents(S, { today: '2026-12-23' })
    expect(e.title).toBe('Push Day + Pull Day')
    expect(e.description).toContain('Push Day')
    expect(e.description).toContain('Pull Day')
    expect(planCalendarEvents(base({ week: { 1: ['missing'] } }), { today: '2026-12-23' })).toEqual([])
  })

  it('takes the start time and the average duration from the last matching workouts', () => {
    const S = base({ week: { 1: ['r1'] }, workouts: [
      done('2026-12-14', at('2026-12-14', 18, 30), 70),
      done('2026-12-07', at('2026-12-07', 18, 10), 50),
      done('2026-12-15', at('2026-12-15', 20, 0), 80, 'r2'),
    ] })
    const [e] = planCalendarEvents(S, { today: '2026-12-23' })
    expect(e.startMin).toBe(18 * 60 + 20)
    expect(e.durationMin).toBe(60)
  })

  it('uses an all-day event when there is no matching history, with the planned length as a fallback', () => {
    const [e] = planCalendarEvents(base({ week: { 1: ['r1'] } }), { today: '2026-12-23' })
    expect(e.startMin).toBeNull()
    expect(e.durationMin).toBeGreaterThan(0)
  })

  it('a rotation repeats the whole loop every N days, rest slots included, at the current position', () => {
    const S = base({ scheduleMode: 'rotation', week: {}, routines: [ROUTINE, ROW],
      rotation: { id: 'rot1', sequence: ['r1', 'rest', 'r2'], at: 2 } })
    const events = planCalendarEvents(S, { today: '2026-12-23' })
    expect(events.map(e => [e.title, e.date, e.rrule])).toEqual([
      ['Push Day', '2026-12-24', 'FREQ=DAILY;INTERVAL=3'],
      ['Pull Day', '2026-12-23', 'FREQ=DAILY;INTERVAL=3'],
    ])
    expect(events).toHaveLength(2)
  })

  it('uses the current pass startsOn as the rotation anchor', () => {
    const S = base({ scheduleMode: 'rotation', week: {}, routines: [ROUTINE, ROW],
      rotation: { id: 'rot1', sequence: ['r1', 'r2'], at: 0 },
      queue: { ids: ['r1', 'r2'], rotationId: 'rot1', startsOn: '2026-12-30', since: 1 } })
    const events = planCalendarEvents(S, { today: '2026-12-23' })
    expect(events.map(e => [e.title, e.date])).toEqual([['Push Day', '2026-12-30'], ['Pull Day', '2026-12-31']])
  })

  it('an external planner queue without a saved rotation still exports its loop', () => {
    const S = base({ scheduleMode: 'rotation', week: {}, routines: [ROUTINE, ROW],
      queue: { ids: ['r2', 'r1'], startsOn: '2026-12-23', since: 1 } })
    const events = planCalendarEvents(S, { today: '2026-12-23' })
    expect(events.map(e => [e.title, e.date, e.rrule])).toEqual([
      ['Pull Day', '2026-12-23', 'FREQ=DAILY;INTERVAL=2'],
      ['Push Day', '2026-12-24', 'FREQ=DAILY;INTERVAL=2'],
    ])
  })
})

describe('planCalendarIcs', () => {
  it('writes a valid recurring all-day event with escaped text and CRLF lines', () => {
    const S = base({ week: { 1: [{ ...ROUTINE, name: 'Push, Day' }].map(r => r.id) }, routines: [{ ...ROUTINE, name: 'Push, Day' }] })
    const ics = planCalendarIcs(S, { today: '2026-12-23', now: Date.UTC(2026, 11, 23, 12) })
    expect(ics).toMatch(/^BEGIN:VCALENDAR\r\nVERSION:2\.0\r\n/)
    expect(ics).toContain('DTSTART;VALUE=DATE:20261228\r\nDTEND;VALUE=DATE:20261229\r\nRRULE:FREQ=WEEKLY\r\n')
    expect(ics).toContain('SUMMARY:Push\\, Day\r\n')
    expect(ics).toContain('DESCRIPTION:')
    expect(ics).toContain('\r\nEND:VCALENDAR\r\n')
    expect(ics.split('\r\n').filter(l => l.length > 75)).toEqual([])
  })

  it('uses floating local times for a timed event', () => {
    const S = base({ week: { 1: ['r1'] }, workouts: [
      done('2026-12-14', at('2026-12-14', 18, 0), 60),
      done('2026-12-07', at('2026-12-07', 18, 0), 60),
    ] })
    const ics = planCalendarIcs(S, { today: '2026-12-23', now: 0 })
    expect(ics).toContain('DTSTART:20261228T180000\r\nDTEND:20261228T190000\r\n')
    expect(ics).not.toContain('DTSTART;VALUE=DATE')
  })

  it('escapes text, folds long lines at 75 octets and keeps a final CRLF', () => {
    expect(icsText('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne')
    const folded = foldIcs('X:' + 'a'.repeat(160))
    expect(folded.split('\r\n').every(l => l.length <= 75)).toBe(true)
    expect(folded.replace(/\r\n /g, '')).toBe('X:' + 'a'.repeat(160))
    expect(planCalendarIcs(base({ week: {} }), { today: '2026-12-23' })).toMatch(/END:VCALENDAR\r\n$/)
  })
})
