import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { Button, TextField } from './ui.jsx'

const nOf = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n) : null }

/** The user confirms optional active-kcal targets; the Coach never invents them. */
export function EnergyGoal({ close }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const goal = S.energyGoal && typeof S.energyGoal === 'object' ? S.energyGoal : {}
  const [session, setSession] = useState(goal.sessionActiveKcal ? String(goal.sessionActiveKcal) : '')
  const [weekly, setWeekly] = useState(goal.weeklyActiveKcal ? String(goal.weeklyActiveKcal) : '')
  const [error, setError] = useState('')
  const save = () => {
    const sessionActiveKcal = session.trim() ? nOf(session) : null
    const weeklyActiveKcal = weekly.trim() ? nOf(weekly) : null
    if ((session.trim() && sessionActiveKcal == null) || (weekly.trim() && weeklyActiveKcal == null)) {
      setError(t('Enter a positive number in kcal.'))
      return
    }
    update(s => {
      s.energyGoal = sessionActiveKcal == null && weeklyActiveKcal == null ? null : { sessionActiveKcal, weeklyActiveKcal }
    })
    close()
  }
  return <>
    <h3>{t('Energy goal')}</h3>
    <p className="muted small" style={{ marginBottom: 14 }}>{t('Optional targets for active energy. Nothing is inferred from your weight or food.')}</p>
    <label className="sect-t" style={{ display: 'block' }}>{t('Active energy per workout')}</label>
    <TextField type="number" inputMode="numeric" min="1" value={session} onChange={e => setSession(e.target.value)} placeholder={t('No goal')} />
    <label className="sect-t" style={{ display: 'block', marginTop: 12 }}>{t('Active energy per week')}</label>
    <TextField type="number" inputMode="numeric" min="1" value={weekly} onChange={e => setWeekly(e.target.value)} placeholder={t('No goal')} />
    <p className="small muted">{t('Both are optional. Leave both empty to clear the goal.')}</p>
    {error && <p className="small" role="alert" style={{ color: 'var(--red)' }}>{error}</p>}
    <div style={{ height: 14 }} />
    <Button variant="primary" onClick={save}>{t('Save')}</Button>
  </>
}

export function energyGoalSheet() {
  useUI.getState().openSheet(close => <EnergyGoal close={close} />)
}
