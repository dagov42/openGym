// @vitest-environment happy-dom
// #2014: with more than one equipment profile, Start asks which gym before building the session.
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
const autoGymHere = vi.hoisted(() => vi.fn(async () => false))
vi.mock('./lib/gym-auto.js', () => ({ autoGymHere }))
import { DEF, useStore } from './store/useStore.js'
import { useUI } from './store/useUI.js'
import { startFlow, startBuiltSession } from './sheets.jsx'

const clone = v => JSON.parse(JSON.stringify(v))
const mounted = []
const S = () => useStore.getState().S
const gym = (id, name) => ({ id, name, equipment: [] })
const install = (extra = {}) => {
  const st = clone(DEF)
  Object.assign(st, {
    routines: [{ id: 'A', name: 'Push', ex: [] }], week: {}, dayPlan: {}, active: null, workouts: [],
    weighIn: false, dailyForm: false,
    equipProfiles: [gym('home', 'Home gym'), gym('work', 'Work gym')], activeEquipId: 'home', invGym: 'home',
  }, extra)
  useStore.setState({ S: st, user: null })
}
const mountTopSheet = () => {
  const sheet = useUI.getState().sheets.at(-1)
  const host = document.body.appendChild(document.createElement('div'))
  const root = createRoot(host)
  mounted.push(root)
  act(() => root.render(sheet.render(() => useUI.getState().closeSheet(sheet.id))))
  return host
}
const click = el => act(() => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })))

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  useUI.setState({ sheets: [], toasts: [], toastMsg: '', timer: null, work: null })
})
afterEach(() => {
  mounted.splice(0).forEach(r => act(() => r.unmount()))
  document.body.innerHTML = ''
})

describe('choosing the gym when a workout starts', () => {
  it('asks with the active gym preselected and starts at the chosen gym', () => {
    install()
    act(() => startFlow([]))
    expect(S().active).toBeNull()
    expect(useUI.getState().sheets).toHaveLength(1)
    const host = mountTopSheet()
    const rows = [...host.querySelectorAll('.menu-item')]
    expect(rows.map(r => r.textContent)).toEqual([expect.stringContaining('Home gym'), expect.stringContaining('Work gym')])
    expect(rows[0].querySelector('.menu-on.is-on')).not.toBeNull()
    expect(rows[1].querySelector('.menu-on.is-on')).toBeNull()
    click(rows[1])
    expect(S().activeEquipId).toBe('work')
    expect(S().active).not.toBeNull()
    expect(S().active.gym).toMatchObject({ id: 'work', name: 'Work gym' })
    expect(S().routines.find(r => r.id === 'A').ex).toEqual([])
    expect(autoGymHere).not.toHaveBeenCalled()
  })

  it('starts immediately when there is only one gym, as before', () => {
    install({ equipProfiles: [gym('home', 'Home gym')] })
    act(() => startFlow([]))
    expect(useUI.getState().sheets).toHaveLength(0)
    expect(S().active).not.toBeNull()
    expect(S().active.gym).toMatchObject({ id: 'home', name: 'Home gym' })
  })

  it('asks the same question before a session built by the Session Builder', () => {
    install()
    act(() => startBuiltSession([{ id: '0025', sets: 3, reps: 8, weight: 60, mode: 'reps' }], 'Built'))
    expect(S().active).toBeNull()
    const host = mountTopSheet()
    click([...host.querySelectorAll('.menu-item')].find(r => r.textContent.includes('Work gym')))
    expect(S().active).not.toBeNull()
    expect(S().active.gym).toMatchObject({ id: 'work', name: 'Work gym' })
  })
})
