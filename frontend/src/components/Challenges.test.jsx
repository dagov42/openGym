// @vitest-environment happy-dom
// The monthly challenges on Home and Stats (components/Challenges.jsx, lib/challenges.js).
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createRoot } from 'react-dom/client'
import { DEF, useStore } from '../store/useStore.js'
import { ChallengesCard, ChallengesStatsCard } from './Challenges.jsx'
import { monthKeyOf, shiftMonth } from '../lib/challenges.js'
import { searchSettings } from '../views/settings-pages.js'
import { buildWidgetSnapshot } from '../lib/widgets.js'

const clone = v => JSON.parse(JSON.stringify(v))
// Mid-month, so the "new month" line stays out of it unless a test wants it.
const NOW = new Date(2026, 10, 15, 12)
const KEY = monthKeyOf(NOW)
const pad = n => String(n).padStart(2, '0')
const wo = (day, id = '0025') => ({ id: 'w' + day + id, d: `${KEY}-${pad(day)}`, start: new Date(2026, 10, day, 18).getTime(), end: new Date(2026, 10, day, 19).getTime(), entries: [{ id, sets: [{ w: 60, r: 10, done: true }] }] })
const PICKED = [{ id: 'workouts', n: 3 }, { id: 'newex', n: 3 }, { id: 'muscles', n: 6 }]

let root, host, matches = false
function Home() { const S = useStore(s => s.S); return <ChallengesCard S={S} now={NOW} /> }
function Stats() { const S = useStore(s => s.S); return <ChallengesStatsCard S={S} now={NOW} /> }
const render = (C = Home) => { act(() => root.render(<C />)); return host }
const setS = patch => useStore.setState({ S: { ...useStore.getState().S, ...patch } })
const S = () => useStore.getState().S

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  matches = false
  globalThis.matchMedia = () => ({ matches, addEventListener () {}, removeEventListener () {} })
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
  const s = clone(DEF)
  Object.assign(s, { unit: 'kg', workouts: [wo(2), wo(4)], routines: [], week: {}, dayPlan: {} })
  useStore.setState({ S: s, user: null, tourSandbox: false })
})
afterEach(() => { act(() => root.unmount()); host.remove(); delete globalThis.matchMedia })

describe('Home card', () => {
  it('shows the month’s three with a bar each and keeps the picks', () => {
    const el = render()
    expect(el.querySelector('[data-challenges]')).toBeTruthy()
    expect(el.querySelectorAll('.ch-row')).toHaveLength(3)
    expect(el.querySelectorAll('[role="progressbar"]')).toHaveLength(3)
    expect(el.textContent).toContain('This month’s challenges')
    expect(S().challenges[KEY].picked).toHaveLength(3)
  })

  it('shows the month from an extra-only history', () => {
    setS({ workouts: [], extraLogs: { x: { d: `${KEY}-02`, exId: '0025', sets: [{ w: 60, r: 10 }], _ts: 1 } } })
    const el = render()
    expect(el.querySelector('[data-challenges]')).toBeTruthy()
    expect(el.querySelectorAll('.ch-row')).toHaveLength(3)
  })

  it('updates after a workout and celebrates a challenge done, once', () => {
    setS({ challenges: { [KEY]: { picked: PICKED, done: [], at: 1 } } })
    const el = render()
    const row = () => el.querySelector('[data-challenge="workouts"]')
    expect(row().textContent).toContain('2 / 3')
    expect(el.querySelector('.streak-party')).toBeNull()
    act(() => { useStore.getState().update(s => { s.workouts.push(wo(9)) }) })
    expect(row().textContent).toContain('3 / 3')
    expect(row().classList.contains('done')).toBe(true)
    expect(S().challenges[KEY].done).toEqual(['workouts'])
    const party = el.querySelector('.streak-party')
    expect(party.textContent).toContain('Bronze month. Two to go.')
    expect(party.classList.contains('still')).toBe(false)
    // the month's first badge is bronze, and the burst flies
    expect(party.querySelector('.medal-bronze')).toBeTruthy()
    expect(party.querySelectorAll('.burst i').length).toBeGreaterThan(6)
    // the bar carries its true ratio, done in full
    expect(row().querySelector('.pbar i').style.getPropertyValue('--p')).toBe('1')
    expect(row().querySelector('.ch-ok')).toBeTruthy()
    act(() => party.click())
    expect(el.querySelector('.streak-party')).toBeNull()
  })

  it('says gold when all three are done, and keeps still with reduced motion', () => {
    matches = true
    setS({ challenges: { [KEY]: { picked: [{ id: 'workouts', n: 3 }, { id: 'weeks', n: 1 }, { id: 'newex', n: 1 }], done: ['weeks', 'newex'], at: 1 } } })
    const el = render()
    act(() => { useStore.getState().update(s => { s.workouts.push(wo(9)) }) })
    const party = el.querySelector('.streak-party')
    expect(party.textContent).toContain('Gold month. All three done.')
    expect(party.classList.contains('still')).toBe(true)
    expect(party.querySelector('.sparks')).toBeNull()
    expect(el.textContent).toContain('Great results. You are worthy of praise.')
  })

  it('uses достоен/достойна from the profile sex', async () => {
    const { _setLangState } = await import('../lib/i18n-core.js')
    const { default: ru } = await import('../locales/ru.js')
    _setLangState('ru', ru, null, null)
    try {
      const gold = { picked: [{ id: 'workouts', n: 3 }, { id: 'weeks', n: 1 }, { id: 'newex', n: 1 }], done: ['weeks', 'newex'], at: 1 }
      for (const [sex, phrase] of [['male', 'Ты достоен похвалы.'], ['female', 'Ты достойна похвалы.'], ['', 'Ты достоен похвалы.']]) {
        setS({ sex: sex || undefined, challenges: { [KEY]: gold } })
        const el = render()
        act(() => { useStore.getState().update(s => { if (!s.workouts.some(w => w.id === 'w9')) s.workouts.push(wo(9)) }) })
        expect(el.textContent).toContain(phrase)
      }
    } finally { _setLangState('en', null, null, null) }
  })

  it('folds to a line, and the × hides it until next month', () => {
    const el = render()
    act(() => el.querySelector('.card-head-toggle').click())
    expect(S().challengesFold).toBe(true)
    expect(el.querySelector('.ch-list')).toBeNull()
    expect(el.querySelectorAll('.ch-mini span')).toHaveLength(3)
    act(() => el.querySelector('button[aria-label="Hide until next month"]').click())
    expect(S().challengesHidden).toBe(KEY)
    expect(el.querySelector('[data-challenges]')).toBeNull()
    setS({ challengesHidden: shiftMonth(KEY, -1) })
    expect(render().querySelector('[data-challenges]')).toBeTruthy()
  })

  it('is not there when switched off, or before the first workout', () => {
    setS({ monthlyChallenges: false })
    expect(render().querySelector('[data-challenges]')).toBeNull()
    expect(S().challenges).toBeUndefined()
    setS({ monthlyChallenges: true, workouts: [] })
    expect(render().querySelector('[data-challenges]')).toBeNull()
  })

  it('writes nothing during the app tour', () => {
    useStore.setState({ tourSandbox: true })
    render()
    expect(S().challenges).toBeUndefined()
  })

  it('lets last month’s challenge end quietly, and says new month in the first days', () => {
    const prev = shiftMonth(KEY, -1)
    setS({ challenges: { [prev]: { picked: PICKED, done: [], at: 1 } } })
    const early = new Date(2026, 10, 2, 9)
    function Early() { const st = useStore(s => s.S); return <ChallengesCard S={st} now={early} /> }
    const el = render(Early)
    expect(el.textContent).toContain('A month for the heart and the breath.')
    expect(el.textContent).not.toMatch(/missed|failed/i)
  })

  it('uses the return goals after two weeks away, and keeps them once stored', () => {
    setS({ workouts: [wo(1)], challenges: undefined })
    const el = render()
    expect(el.textContent).toContain('Return')
    expect(el.textContent).toContain('Back on the floor')
    expect(S().challenges[KEY].picked.map(p => p.id)).toEqual(['return-workouts', 'return-weeks', 'return-sets'])
    // A saved return month is still a return month after the first workout.
    act(() => { useStore.getState().update(s => { s.workouts.push(wo(14)) }) })
    expect(render().textContent).toContain('Return')
  })

  it('shows the bingo only after two quests, and folds with the card', () => {
    const picked = [{ id: 'workouts', n: 99 }, { id: 'weeks', n: 99 }, { id: 'newex', n: 99 }]
    setS({ challenges: { [KEY]: { picked, done: ['workouts'], at: 1 } } })
    expect(render().querySelector('[data-challenge-bingo]')).toBeNull()
    act(() => { useStore.getState().update(s => { s.challenges[KEY].done.push('weeks') }) })
    const el = render()
    expect(el.querySelector('[data-challenge-bingo]')).toBeTruthy()
    expect(el.querySelectorAll('.ch-bingo-cell')).toHaveLength(9)
    act(() => el.querySelector('.card-head-toggle').click())
    expect(el.querySelector('[data-challenge-bingo]')).toBeNull()
  })

  it('is found in Settings search', () => {
    expect(searchSettings('challenge', {}).map(r => r.title)).toContain('Monthly challenges')
  })
})

// On Stats the card is folded to one line (stats redesign); a tap opens the rows and the shelf.
const unfold = el => {
  const fold = el.querySelector('.card-fold')
  if (fold.getAttribute('aria-expanded') !== 'true') act(() => fold.click())
  return el
}

describe('Stats', () => {
  it('folds to the month and how many are done, and opens on a tap', () => {
    setS({ challenges: { [KEY]: { picked: PICKED, done: [], at: 1 } } })
    const el = render(Stats)
    const fold = el.querySelector('.card-fold')
    expect(fold.getAttribute('aria-expanded')).toBe('false')
    expect(fold.textContent).toMatch(/^Challenges.+0 of 3/)
    expect(el.querySelectorAll('.ch-row')).toHaveLength(0)
    unfold(el)
    expect(fold.getAttribute('aria-expanded')).toBe('true')
    expect(el.querySelectorAll('.ch-row').length).toBeGreaterThan(0)
  })

  it('shows this month and the trophy shelf, gold months crowned', () => {
    setS({ challenges: { [KEY]: { picked: PICKED, done: [], at: 1 }, '2026-10': { picked: PICKED, done: ['workouts', 'newex', 'muscles'], at: 1 }, '2026-09': { picked: PICKED, done: ['newex'], at: 1 } } })
    const el = unfold(render(Stats))
    expect(el.querySelector('[data-challenge-shelf]')).toBeTruthy()
    const months = el.querySelectorAll('.ch-month')
    expect(months).toHaveLength(2)
    expect(months[0].classList.contains('gold')).toBe(true)
    expect(months[0].getAttribute('aria-label')).toMatch(/^Gold month: .*3 of 3 challenges$/)
    // one medal per month, not one per completed challenge
    expect(months[1].querySelectorAll('.ch-medals > .got')).toHaveLength(1)
    expect(months[1].querySelector('.ch-medals > .got').classList.contains('medal-bronze')).toBe(true)
    expect(months[1].querySelector('.ch-count').textContent).toBe('1 / 3')
    expect(months[0].querySelectorAll('.ch-medals > .medal-gold')).toHaveLength(1)
    expect(months[0].querySelector('.ch-count').textContent).toBe('3 / 3')
    expect(months[0].querySelector('.ch-crown')).toBeTruthy()
  })

  it('keeps the shelf when switched off, says what it is for when empty', () => {
    setS({ monthlyChallenges: false, challenges: { '2026-10': { picked: PICKED, done: ['newex'], at: 1 } } })
    let el = unfold(render(Stats))
    expect(el.querySelectorAll('.ch-row')).toHaveLength(0)
    expect(el.querySelectorAll('.ch-month')).toHaveLength(1)
    setS({ monthlyChallenges: true, challenges: undefined })
    el = unfold(render(Stats))
    expect(el.textContent).toContain('Finish one challenge for bronze, two for silver, three for gold.')
    expect(el.querySelectorAll('.ch-shelf-empty .medal-locked')).toHaveLength(3)
  })
})

describe('widgets', () => {
  it('carry the month’s challenges, or null when they are off', () => {
    setS({ challenges: { [KEY]: { picked: PICKED, done: [], at: 1 } } })
    const snap = buildWidgetSnapshot(S(), { today: `${KEY}-15` })
    expect(snap.challenges).toMatchObject({ month: KEY, done: 0, total: 3, line: '0 of 3 done' })
    expect(snap.challenges.items[0]).toMatchObject({ id: 'workouts', count: '2 / 3', pct: 67, done: false })
    expect(snap.challenges.next).toBe('Hold the rhythm · 2 / 3')
    expect(snap.labels.kinds.challenges).toBe('Challenges')
    expect(buildWidgetSnapshot({ ...S(), monthlyChallenges: false }, { today: `${KEY}-15` }).challenges).toBeNull()
  })
})
