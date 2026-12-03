// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import WeeklyChecklist from './WeeklyChecklist.jsx'
import { todayISO } from '../lib/format.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let host, root
const install = S => {
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root.render(<WeeklyChecklist S={S} />))
}
beforeEach(() => { document.body.innerHTML = '' })
afterEach(() => { act(() => root?.unmount()); host?.remove() })

describe('weekly checklist', () => {
  it('shows a cardio goal and a done check-in from the existing data', () => {
    const d = todayISO()
    install({
      unit: 'kg', weekStart: 1, workouts: [], cardioGoals: [{ kind: 'run', unit: 'km', v: 5 }],
      checkinReminder: { on: true, items: { weight: { every: 7, since: d } } },
      bodyweight: [{ d, w: 80, t: Date.now() }], measurements: [],
    })
    expect(host.textContent).toContain('Cardio goal')
    expect(host.textContent).toContain('Body weight')
    expect(host.textContent).toContain('Done')
  })

  it('renders nothing without goals or reminders', () => {
    install({ unit: 'kg', weekStart: 1, workouts: [], bodyweight: [], measurements: [] })
    expect(host.textContent).toBe('')
  })
})
