// @vitest-environment happy-dom
// Session phases in the routine editor: opt in, reorder/remove, assign an exercise, opt out.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const sheets = vi.hoisted(() => ({
  exConfigSheet: vi.fn(), exercisePicker: vi.fn(), glyphPicker: vi.fn(), confirmSheet: vi.fn(),
  supersetSheet: vi.fn(), printPlanSheet: vi.fn(), menuSheet: vi.fn(),
}))
vi.mock('../lib/api.js', () => ({ api: vi.fn(() => Promise.resolve({})) }))
vi.mock('../sheets.jsx', () => sheets)
vi.mock('../components/Media.jsx', () => ({ Thumb: () => null }))
vi.mock('../components/BodyMap.jsx', () => ({ default: () => null }))

import RoutineEdit from './RoutineEdit.jsx'
import { DEF, useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
const clone = value => JSON.parse(JSON.stringify(value))
const BENCH = '0025', ROW = '0027'
let root, host

beforeEach(() => {
  useUI.setState({ sheets: [], toasts: [] })
  const S = clone(DEF)
  S.routines = [{ id: 'r1', name: 'Push', emoji: 'dumbbell', ex: [
    { id: BENCH, sets: 4, mode: 'reps', reps: 6, weight: 80 },
    { id: ROW, sets: 3, mode: 'reps', reps: 10, weight: 50 },
  ] }]
  S.workouts = []
  useStore.setState({ S, user: null })
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root.render(<MemoryRouter initialEntries={['/plan/r/r1']}><Routes><Route path="/plan/r/:id" element={<RoutineEdit />} /></Routes></MemoryRouter>))
})
afterEach(() => { act(() => { root.unmount(); host.remove() }) })

const routine = () => useStore.getState().S.routines[0]
const click = el => act(() => el.click())

describe('session phases in the routine editor', () => {
  it('turns phases on, assigns an exercise and turns them off without losing it', () => {
    const sw = host.querySelector('[role=switch][aria-label="Session phases"]')
    expect(sw.getAttribute('aria-checked')).toBe('false')
    click(sw)
    expect(routine().phases).toEqual(['mobility', 'work', 'accessory', 'cooldown'])
    expect(routine().ex.map(e => e.phase)).toEqual(['work', 'work'])

    // The compact phase chip opens the assignment menu; choose Mobility for the first exercise.
    const chip = [...host.querySelectorAll('button.tag')].find(b => b.textContent.includes('Work'))
    click(chip)
    const menu = sheets.menuSheet.mock.calls.at(-1)[0]
    act(() => menu.items.find(i => i.label === 'Mobility').onClick())
    expect(routine().ex[0].phase).toBe('mobility')

    // Remove the optional Cooldown phase: its (empty) entries stay, the phase is gone.
    const remove = [...host.querySelectorAll('button[aria-label]')].find(b => b.getAttribute('aria-label') === 'Remove Cooldown')
    click(remove)
    expect(routine().phases).toEqual(['mobility', 'work', 'accessory'])

    // Off removes the phase list and every entry phase, leaving the two exercises.
    click(host.querySelector('[role=switch][aria-label="Session phases"]'))
    expect('phases' in routine()).toBe(false)
    expect(routine().ex.every(e => !('phase' in e))).toBe(true)
    expect(routine().ex).toHaveLength(2)
  })

  it('moves a phase with the arrow buttons and never removes Work', () => {
    click(host.querySelector('[role=switch][aria-label="Session phases"]'))
    const up = [...host.querySelectorAll('button[aria-label]')].find(b => b.getAttribute('aria-label') === 'Move Accessory up')
    click(up)
    expect(routine().phases).toEqual(['mobility', 'accessory', 'work', 'cooldown'])
    expect([...host.querySelectorAll('button[aria-label]')].some(b => b.getAttribute('aria-label') === 'Remove Work')).toBe(false)
  })
})
