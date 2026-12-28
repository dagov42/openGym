// @vitest-environment happy-dom
// "Edit for today" compares the saved slot with the routine's (lib/day-entry.js dayDiff): a ceiling
// lost on the way read as another way of doing the exercise, and the session did not count.
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { EXIDX, EXDB } from './lib/exercises.js'
import { useStore } from './store/useStore.js'
import { useUI } from './store/useUI.js'
import { exConfigSheet } from './sheets.jsx'

const mounted = []
function render(sheet) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  mounted.push([root, host])
  act(() => root.render(sheet.render(() => useUI.getState().closeSheet(sheet.id))))
  return host
}
const save = host => act(() => [...host.querySelectorAll('button')].find(b => b.textContent.trim() === 'Save').click())

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  useUI.setState({ sheets: [] })
  useStore.setState(s => ({ S: { ...s.S, unit: 'kg' } }))
  document.body.innerHTML = ''
})
afterEach(() => { act(() => { mounted.splice(0).forEach(([root, host]) => { root.unmount(); host.remove() }) }) })

describe('a rep ceiling the exercise sheet does not show (#2287)', () => {
  it.each([
    ['a loaded lift', { id: '0025', weight: 60 }],
    ['a band', { id: '1503', weight: 0, bodyweight: false }],
    ['a bodyweight lift with weight added', { id: '0652', weight: 10, bodyweight: true }],
  ])('is kept on save: %s', (_, own) => {
    const slot = { sets: 3, reps: 5, repsMax: 8, mode: 'reps', ...own }
    const onSave = vi.fn()
    exConfigSheet(EXDB.find(e => e.id === own.id), slot, onSave)
    const host = render(useUI.getState().sheets.at(-1))
    save(host)
    expect(onSave.mock.calls[0][0].repsMax).toBe(8)
  })
})
