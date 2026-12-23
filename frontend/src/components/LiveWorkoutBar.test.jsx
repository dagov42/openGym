// @vitest-environment happy-dom
// #1312: a live workout bar for the screens between sets.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import LiveWorkoutBar from './LiveWorkoutBar.jsx'
import { DEF, useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'

const nav = vi.fn()
vi.mock('react-router-dom', () => ({ useNavigate: () => nav }))
globalThis.IS_REACT_ACT_ENVIRONMENT = true
let root, container
const active = () => ({
  id: 'live1', d: '2026-12-23', start: Date.now() - 65000, name: 'Push', bw: null, cur: 0,
  entries: [
    { id: '0025', target: { mode: 'reps', sets: 3, reps: 5 }, sets: [{ w: 60, r: 5, done: true }, { w: 60, r: 5, done: false }, { w: 60, r: 5, done: false }] },
    { id: '0027', target: { mode: 'reps', sets: 1, reps: 8 }, sets: [{ w: 45, r: 8, done: false }] },
  ],
})
const mount = path => {
  container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container)
  act(() => root.render(<LiveWorkoutBar path={path} />))
}
beforeEach(() => {
  nav.mockClear()
  useUI.setState({ timer: null })
  useStore.setState({ S: { ...JSON.parse(JSON.stringify(DEF)), active: active() }, user: null })
})
afterEach(() => {
  if (root) act(() => root.unmount())
  container?.remove(); root = container = null
  document.body.classList.remove('live-workout-on')
})

describe('the live workout bar (#1312)', () => {
  it('shows the exercise, set, rest, next exercise and elapsed time, and opens the workout', () => {
    useUI.setState({ timer: { left: 30, total: 90, endsAt: Date.now() + 30000, ready: false, paused: false } })
    mount('/plan')
    const bar = container.querySelector('#live-workout')
    expect(bar.textContent.toLowerCase()).toContain('barbell bench press')
    expect(bar.textContent).toContain('Set 2 of 3')
    expect(bar.textContent).toContain('Rest')
    expect(bar.textContent).toContain('Next:')
    expect(bar.textContent).toMatch(/1:0[0-9]/)
    expect(document.body.classList.contains('live-workout-on')).toBe(true)
    act(() => bar.click())
    expect(nav).toHaveBeenCalledWith('/workout')
  })

  it('moves to the next exercise once this one is done, and shows the rest countdown in seconds', () => {
    const S = useStore.getState().S
    S.active.entries[0].sets.forEach(s => { s.done = true })
    S.active.cur = 0
    useUI.setState({ timer: { left: 45, total: 90, endsAt: Date.now() + 45000, ready: false, paused: false } })
    mount('/stats')
    const bar = container.querySelector('#live-workout')
    expect(bar.textContent).toContain('Rest 45s')
    expect(bar.textContent).toContain('Next:')
    expect(bar.textContent).toContain('Done')
  })

  it('stays away on the workout screen, in a saved editor, after the fact, or without a session', () => {
    mount('/workout')
    expect(container.querySelector('#live-workout')).toBeNull()
    expect(document.body.classList.contains('live-workout-on')).toBe(false)
    act(() => root.unmount()); container.remove(); root = null
    useStore.setState(s => ({ S: { ...s.S, active: { ...s.S.active, editingWorkoutId: 'saved' } } }))
    mount('/plan')
    expect(container.querySelector('#live-workout')).toBeNull()
    act(() => root.unmount()); container.remove(); root = null
    useStore.setState(s => ({ S: { ...s.S, active: { ...s.S.active, editingWorkoutId: null, backfill: true } } }))
    mount('/plan')
    expect(container.querySelector('#live-workout')).toBeNull()
    act(() => root.unmount()); container.remove(); root = null
    useStore.setState(s => ({ S: { ...s.S, active: null } }))
    mount('/home')
    expect(container.querySelector('#live-workout')).toBeNull()
  })
})
