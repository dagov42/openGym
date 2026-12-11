import { describe, it, expect } from 'vitest'
import { groupOf, groupMembers, groupPickerList, GROUPS } from './exercise-groups.js'

const ex = (id, name = id) => ({ id, name, bp: 'back' })

describe('exercise movement families', () => {
  it('maps a built-in exercise to its group and leaves a custom exercise alone', () => {
    expect(groupOf('0861').id).toBe('seated-row')
    expect(groupOf('0861').label).toBe('Seated row')
    expect(groupOf('custom-1')).toBeNull()
    expect(GROUPS.every(g => g.variants.length >= 2)).toBe(true)
  })

  it('keeps a group row where its first visible variant would be', () => {
    const rows = groupPickerList([
      ex('0001', 'before'),
      ex('0861', 'cable seated row'),
      ex('1350', 'lever seated row'),
      ex('0002', 'after'),
    ])
    expect(rows.map(r => r.type)).toEqual(['exercise', 'group', 'exercise'])
    expect(rows[1].group.id).toBe('seated-row')
    expect(rows[1].variants.map(e => e.id)).toEqual(['0861', '1350'])
    expect(rows[0].exercise.id).toBe('0001')
    expect(rows[2].exercise.id).toBe('0002')
  })

  it('does not emit the same group twice', () => {
    const rows = groupPickerList([ex('0861'), ex('1350'), ex('0219'), ex('1454')])
    expect(rows.map(r => r.type)).toEqual(['group', 'group'])
    expect(rows.map(r => r.group.id)).toEqual(['seated-row', 'shoulder-press'])
  })

  it('keeps custom and ungrouped exercises as exact rows', () => {
    const rows = groupPickerList([ex('custom-1'), ex('0001'), ex('0861'), ex('1350')])
    expect(rows.map(r => r.type)).toEqual(['exercise', 'exercise', 'group'])
    expect(rows[0].exercise.id).toBe('custom-1')
  })

  it('renders a group of one as an exact row', () => {
    const rows = groupPickerList([ex('0861')])
    expect(rows).toEqual([{ type: 'exercise', exercise: ex('0861') }])
  })

  it('removes pinned favourites from the variants but keeps them on the marker', () => {
    const rows = groupPickerList([ex('0861'), ex('1350')], { pinned: [ex('0861')] })
    expect(rows[0].type).toBe('group')
    expect(rows[0].variants.map(e => e.id)).toEqual(['1350'])
    expect(rows[0].pinned.map(e => e.id)).toEqual(['0861'])
    expect(rows[0].total).toBe(2)
  })

  it('does not add a group row when every visible member is pinned', () => {
    const rows = groupPickerList([ex('0861'), ex('1350')], { pinned: [ex('0861'), ex('1350')] })
    expect(rows).toEqual([])
  })

  it('returns the visible members of a group in list order', () => {
    const all = [ex('1350'), ex('0861'), ex('9999')]
    expect(groupMembers(groupOf('0861'), all).map(e => e.id)).toEqual(['1350', '0861'])
  })
})
