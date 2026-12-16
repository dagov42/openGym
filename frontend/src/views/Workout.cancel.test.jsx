// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Workout from './Workout.jsx'
import { DEF, useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'

vi.mock('../lib/sound.js', () => ({ beep: vi.fn(), chime: vi.fn(), vibrate: vi.fn(), alertBuzz: vi.fn(), unlock: vi.fn() }))
vi.mock('../lib/api.js', () => ({ api: vi.fn(() => Promise.resolve({})), appBase: () => '/' }))

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let root, container, sheetRoot, sheetContainer
const entry = done => ({ id: '0025', rid: null, target: { sets: 1, reps: 5, weight: 60 }, sets: [{ w: 60, r: 5, done }] })
function mount(done) {
  const S = JSON.parse(JSON.stringify(DEF))
  S.active = { id: 'cancel-test', d: '2026-12-16', start: Date.now(), routineId: null, name: 'Push', bw: null, cur: 0, entries: [entry(done)] }
  useStore.setState({ S, user: null })
  container = document.createElement('div'); document.body.appendChild(container)
  root = createRoot(container); act(() => root.render(<MemoryRouter><Workout /></MemoryRouter>))
}
const renderTop = () => {
  const sheet = useUI.getState().sheets.at(-1)
  sheetContainer = document.createElement('div'); document.body.appendChild(sheetContainer)
  sheetRoot = createRoot(sheetContainer)
  act(() => sheetRoot.render(sheet.render(() => useUI.getState().closeSheet(sheet.id))))
  return sheetContainer
}
const openMenu = () => { act(() => container.querySelector('button[aria-label="Workout options"]').click()); return renderTop() }

beforeEach(() => { localStorage.clear(); useUI.setState({ sheets: [], toastMsg: '', timer: null, work: null }) })
afterEach(() => { if (sheetRoot) act(() => sheetRoot.unmount()); if (root) act(() => root.unmount()); container?.remove(); sheetContainer?.remove() })

describe('cancel an accidentally started workout', () => {
  it('offers Cancel workout while nothing is logged and discards after confirmation', () => {
    mount(false)
    const menu = openMenu()
    const item = [...menu.querySelectorAll('.menu-item')].find(x => x.querySelector('.tt')?.textContent === 'Cancel workout')
    expect(item).toBeTruthy()
    act(() => item.click())
    const confirm = renderTop()
    act(() => [...confirm.querySelectorAll('button')].find(x => x.textContent.trim() === 'Discard').click())
    expect(useStore.getState().S.active).toBeNull()
  })
  it('does not offer it once a set is logged', () => {
    mount(true)
    const menu = openMenu()
    expect([...menu.querySelectorAll('.menu-item')].some(x => x.querySelector('.tt')?.textContent === 'Cancel workout')).toBe(false)
  })
})
