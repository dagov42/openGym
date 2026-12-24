// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import PlanBalance from './PlanBalance.jsx'
import { useStore } from '../store/useStore.js'

vi.mock('react-router-dom', () => ({ useNavigate: () => () => {} }))
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const ex = (id, sets) => ({ id, sets, reps: 10 })
const routine = (id, name, exercises) => ({ id, name, ex: exercises })
const S = () => ({
  weekStart: 1,
  routines: [routine('r1', 'Push', [ex('0025', 4)]), routine('r2', 'Legs', [ex('0043', 8), ex('0463', 6)])],
  week: { 1: ['r1'], 2: ['r2'], 3: ['r2'] },
  dayPlan: {},
})
let host, root

beforeEach(() => {
  useStore.setState({ S: S() })
  host = document.createElement('div'); document.body.appendChild(host)
  root = createRoot(host)
  act(() => root.render(<PlanBalance S={useStore.getState().S} />))
})
afterEach(() => { act(() => root.unmount()); host.remove() })

describe('the plan balance card', () => {
  it('shows the week warning and planned sets ranges', () => {
    expect(host.textContent).toContain('Weekly balance')
    expect(host.textContent).toMatch(/back to back|No rest day/)
    expect(host.textContent).toContain('/')
  })

  it('uses a fixed-column padded table so names cannot squeeze the numbers or status', () => {
    expect(host.querySelector('h2.sect-t')?.textContent).toBe('Weekly balance')
    const table = host.querySelector('table.plan-balance-table')
    expect(table).toBeTruthy()
    const rows = [...table.querySelectorAll('tbody tr')]
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every(r => r.querySelectorAll('th[scope="row"], td').length === 3)).toBe(true)
    const css = readFileSync('src/index.css', 'utf8')
    expect(css).toMatch(/\.plan-balance-table\{[^}]*table-layout:fixed/)
    expect(css).toMatch(/\.plan-balance-table th,\.plan-balance-table td\{padding:7px 14px/)
    expect(css).toMatch(/\.plan-balance \.sect-t\{[^}]*font-size:var\(--fs-title3\)/)
  })

  it('explains the ranges in Russian without the court-verdict wording', async () => {
    const { default: ru } = await import('../locales/ru.js')
    const text = ru['A starting point, not a verdict. Change the ranges in Settings → Plan & schedule.']
    expect(text).toContain('Это ориентир, а не жёсткие правила')
    expect(text).toContain('в разделе «Настройки → План и расписание»')
    expect(text).not.toContain('приговор')
  })
})
