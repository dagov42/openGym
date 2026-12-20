import { describe, expect, it } from 'vitest'
import { filterRoutines } from './routine-search.js'

const routines = [
  { id: 'a', name: 'Upper Push' },
  { id: 'b', name: 'Ноги' },
  { id: 'c', name: 'Pull — back & biceps' },
  { id: 'd', name: 'Légères jambes' },
]

describe('filterRoutines', () => {
  it('returns the same list when the query is empty or whitespace', () => {
    expect(filterRoutines(routines, '')).toBe(routines)
    expect(filterRoutines(routines, '   ')).toBe(routines)
  })
  it('matches names case-insensitively, including non-Latin names', () => {
    expect(filterRoutines(routines, 'push').map(r => r.id)).toEqual(['a'])
    expect(filterRoutines(routines, 'НОГ').map(r => r.id)).toEqual(['b'])
    expect(filterRoutines(routines, 'BACK').map(r => r.id)).toEqual(['c'])
  })
  it('ignores accents and repeated spaces', () => {
    expect(filterRoutines(routines, 'legeres  JAMBES').map(r => r.id)).toEqual(['d'])
    expect(filterRoutines(routines, 'upper   push').map(r => r.id)).toEqual(['a'])
  })
  it('returns no rows for a query that matches nothing', () => {
    expect(filterRoutines(routines, 'legs?')).toEqual([])
  })
})
