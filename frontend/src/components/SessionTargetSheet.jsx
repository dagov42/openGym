import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { exerciseNameFor } from '../lib/i18n.js'
import { todayISO } from '../lib/format.js'
import { modeOf, isPerSide } from '../lib/history.js'
import { checkTarget, targetsFor } from '../lib/session-targets.js'
import { Button, NumberField } from './ui.jsx'
import Icon from './Icon.jsx'

// One session's exact rows (#972), edited in the app instead of through the synced profile.
// The sheet writes S.sessionTargets only; the routine and its progression are never touched.
// A target is refused whole by checkTarget, so the sheet shows the same reasons the start would.

const MAX_ROWS = 20

function workRows(cfg) {
  const n = Math.max(1, Math.min(MAX_ROWS, Math.round(Number(cfg?.sets)) || 1))
  const mode = modeOf(cfg)
  return Array.from({ length: n }, () => mode === 'time'
    ? { w: Math.max(0, Number(cfg?.weight) || 0), sec: Math.max(1, Math.round(Number(cfg?.sec)) || 45) }
    : { w: Math.max(0, Number(cfg?.weight) || 0), r: Math.max(1, Math.round(Number(cfg?.reps)) || 8) })
}

function entryFor(cfg, i, rows = null) {
  return { id: cfg.id, slot: i, rows: rows || workRows(cfg) }
}

function targetFor(S, routine, d) {
  const [existing] = targetsFor(S, routine.id, d)
  if (existing) {
    return {
      id: existing.id,
      target: {
        ...existing,
        ex: (existing.ex || []).map(e => ({
          ...e,
          slot: e.slot ?? (routine.ex || []).findIndex(x => x && x.id === e.id),
          rows: (e.rows || []).map(r => ({ ...r })),
        })),
      },
    }
  }
  return {
    id: `${routine.id}|${d}`,
    target: {
      rid: routine.id,
      d,
      unit: S?.unit === 'lb' ? 'lb' : 'kg',
      ex: (routine.ex || []).map((cfg, i) => modeOf(cfg) === 'cardio' || isPerSide(cfg) ? null : entryFor(cfg, i)).filter(Boolean),
    },
  }
}

function targetEntry(target, i, id) {
  return (target.ex || []).find(e => e.slot === i || (e.slot == null && e.id === id))
}

function setRow(target, slot, at, patch) {
  return {
    ...target,
    ex: (target.ex || []).map(e => e.slot === slot
      ? { ...e, rows: e.rows.map((r, i) => i === at ? { ...r, ...patch } : r) }
      : e),
  }
}

function withRows(target, slot, rows) {
  return { ...target, ex: (target.ex || []).map(e => e.slot === slot ? { ...e, rows } : e) }
}

function removeEntry(target, slot) {
  return { ...target, ex: (target.ex || []).filter(e => e.slot !== slot) }
}

function addEntry(target, cfg, i) {
  if (targetEntry(target, i, cfg.id)) return target
  return { ...target, ex: [...(target.ex || []), entryFor(cfg, i)].sort((a, b) => a.slot - b.slot) }
}

function Field({ label, children }) {
  return <label className="small dim" style={{ display: 'block', marginBottom: 8 }}>
    <span style={{ display: 'block', marginBottom: 3 }}>{label}</span>
    {children}
  </label>
}

function RowEditor({ row, mode, onChange, onRemove }) {
  return <div className="row" style={{ gap: 6, alignItems: 'flex-end', marginBottom: 6 }}>
    <div style={{ flex: '1 1 0', minWidth: 64 }}>
      <span className="small dim">{t('Weight')}</span>
      <NumberField className="input" value={row.w ?? ''} onChange={v => onChange({ w: v ?? 0 })} aria-label={t('Weight')} />
    </div>
    {mode === 'time'
      ? <div style={{ flex: '1 1 0', minWidth: 64 }}>
        <span className="small dim">{t('Seconds')}</span>
        <NumberField className="input" value={row.sec ?? ''} onChange={v => onChange({ sec: v })} aria-label={t('Seconds')} />
      </div>
      : <div style={{ flex: '1 1 0', minWidth: 64 }}>
        <span className="small dim">{t('Reps')}</span>
        <NumberField className="input" value={row.r ?? ''} onChange={v => onChange({ r: v })} aria-label={t('Reps')} />
      </div>}
    <div style={{ flex: '1 1 0', minWidth: 64 }}>
      <span className="small dim">{t('Rest')}</span>
      <NumberField className="input" value={row.rest ?? ''} onChange={v => onChange({ rest: v == null ? undefined : v })} aria-label={t('Rest')} />
    </div>
    <button type="button" className="iconbtn" aria-label={t('Remove')} onClick={onRemove}><Icon name="trash" /></button>
  </div>
}

function ExerciseTarget({ cfg, i, target, onChange }) {
  const entry = targetEntry(target, i, cfg.id)
  const mode = modeOf(cfg)
  const invalid = mode === 'cardio' || isPerSide(cfg)
  return <div className="card" style={{ padding: 12, marginBottom: 10 }}>
    <div className="row" style={{ alignItems: 'center', gap: 8, marginBottom: 8 }}>
      <strong className="grow">{exerciseNameFor(cfg)}</strong>
      {invalid
        ? <span className="small dim">{t('This exercise cannot take a target.')}</span>
        : <Button size="sm" variant={entry ? 'ghost' : 'tinted'} icon={entry ? 'minus' : 'plus'} onClick={() => onChange(entry ? removeEntry(target, i) : addEntry(target, cfg, i))}>
          {entry ? t('Remove') : t('Add')}
        </Button>}
    </div>
    {entry && !invalid && <>
      {entry.rows.map((row, at) => <RowEditor key={at} row={row} mode={mode}
        onChange={patch => onChange(setRow(target, i, at, patch))}
        onRemove={() => entry.rows.length > 1 && onChange(withRows(target, i, entry.rows.filter((_, k) => k !== at)))} />)}
      <div className="row" style={{ gap: 6 }}>
        <Button size="sm" variant="ghost" icon="plus" disabled={entry.rows.length >= MAX_ROWS}
          onClick={() => onChange(withRows(target, i, [...entry.rows, { ...entry.rows.at(-1), warmup: false }]))}>{t('Add a row')}</Button>
        <Button size="sm" variant="ghost" icon="plus"
          onClick={() => onChange(withRows(target, i, [{ ...entry.rows[0], warmup: true }, ...entry.rows]))}>{t('Add a warm-up')}</Button>
      </div>
    </>}
  </div>
}

export function SessionTargetSheet({ routineId, close }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const toast = useUI(s => s.toast)
  const routine = S.routines.find(r => r.id === routineId)
  const [d, setD] = useState(todayISO)
  const [state, setState] = useState(() => routine ? targetFor(S, routine, d) : null)
  if (!routine || !state) return null
  const { id, target } = state
  const check = checkTarget(target, routine, { modeOf, isPerSide })
  const changeDate = next => {
    if (!next) return
    setD(next)
    setState(targetFor(S, routine, next))
  }
  const change = next => setState({ ...state, target: next })
  const save = () => {
    if (!check.ok) return
    const next = { ...target, _ts: Date.now() }
    update(s => { s.sessionTargets = { ...(s.sessionTargets || {}), [id]: next } })
    toast(t('Target saved'))
    close()
  }
  const remove = () => {
    update(s => {
      const old = s.sessionTargets?.[id]
      if (!old) return
      s.sessionTargets = { ...s.sessionTargets, [id]: { ...old, off: true, _ts: Date.now() } }
    })
    toast(t('Target removed'))
    close()
  }
  const existing = !!(S.sessionTargets && S.sessionTargets[id] && !S.sessionTargets[id].off)
  return <div data-session-target-sheet>
    <h3>{t('Session target')}</h3>
    <p className="muted">{t('Plan the exact rows for one session. Your routine and its progression stay as they are.')}</p>
    <Field label={t('Date')}><input className="input" type="date" value={d} onChange={e => changeDate(e.target.value)} /></Field>
    {(routine.ex || []).map((cfg, i) => <ExerciseTarget key={i} cfg={cfg} i={i} target={target} onChange={change} />)}
    {!target.ex.length && <p className="small dim">{t('No exercise selected.')}</p>}
    {!check.ok && <p className="small" style={{ color: 'var(--orange-ink)' }}>{check.errors.join(' · ')}</p>}
    <div className="row" style={{ gap: 8, marginTop: 12 }}>
      <Button variant="primary" disabled={!check.ok} onClick={save}>{t('Save target')}</Button>
      {existing && <Button variant="ghost" onClick={remove}>{t('Remove target')}</Button>}
      <Button variant="ghost" className="dim" onClick={close}>{t('Cancel')}</Button>
    </div>
  </div>
}

export const sessionTargetSheet = routineId => useUI.getState().openSheet(close => <SessionTargetSheet routineId={routineId} close={close} />)
