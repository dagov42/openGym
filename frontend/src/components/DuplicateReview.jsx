// "Possible duplicates": the review after an import (and from History). A group is a date and a
// routine whose workouts share most exercises; the three outcomes are merge into the earliest
// copy, keep both, or delete the extra copy. Nothing changes until a button is pressed, and
// "keep both" only dismisses this review for the session.
import { useMemo, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t, tn } from '../lib/i18n.js'
import { fmtDate } from '../lib/format.js'
import { duplicateGroups, mergeDuplicateGroup, deleteDuplicateGroup } from '../lib/duplicates.js'
import { Button } from './ui.jsx'
import Icon from './Icon.jsx'

const setsOf = w => (w?.entries || []).reduce((n, e) => n + (e.sets || []).length, 0)
const timeOf = w => {
  const d = new Date(w?.start || 0)
  return Number.isFinite(w?.start) ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : ''
}
const routineName = w => w?.name || (w?.routineIds || []).join(' + ') || t('Workout')

export default function DuplicateReview({ close }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const toast = useUI(s => s.toast)
  const [dismissed, setDismissed] = useState(() => new Set())
  const [confirming, setConfirming] = useState(null)
  const groups = useMemo(() => duplicateGroups(S).filter(g => !dismissed.has(g.key)), [S, dismissed])

  const merge = group => {
    let out
    update(s => { out = mergeDuplicateGroup(s, group) })
    setConfirming(null)
    if (out?.merged) toast(t('Merged duplicates.'))
  }
  const keep = group => setDismissed(prev => new Set([...prev, group.key]))
  const remove = group => {
    if (confirming !== group.key) { setConfirming(group.key); return }
    let removed = []
    update(s => { removed = deleteDuplicateGroup(s, group, group.workouts[0].id) })
    setConfirming(null)
    if (removed.length) toast(t('Deleted duplicate.'))
  }

  return <>
    <h3>{t('Possible duplicates')}</h3>
    <p className="muted small" style={{ marginBottom: 12 }}>
      {t('A few workouts look like copies of one session. Choose what to do with each group; nothing changes until you do.')}
    </p>
    {!groups.length && <p className="muted">{t('No probable duplicates.')}</p>}
    {groups.map(group => <div className="sect" key={group.key} style={{ marginBottom: 12 }}>
      <div className="sect-b">
        <div className="row between" style={{ alignItems: 'baseline' }}>
          <div className="tt">{fmtDate(group.date)} · {routineName(group.workouts[0])}</div>
          <div className="small dim">{tn('{0} copy', '{0} copies', group.workouts.length)}</div>
        </div>
        <div className="list" style={{ marginTop: 6 }}>
          {group.workouts.map((w, i) => <div className="item" key={w.id} style={{ paddingInline: 0 }}>
            <span className="grow"><span className="tt">{i === 0 ? t('Keep this one') : timeOf(w)}</span>
              <span className="ss">{tn('{0} set', '{0} sets', setsOf(w))}{w.note ? ' · ' + w.note.slice(0, 80) : ''}</span></span>
          </div>)}
        </div>
        <div className="row" style={{ gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          <Button size="sm" variant="tinted" icon="merge" onClick={() => merge(group)}>{t('Merge')}</Button>
          <Button size="sm" variant="ghost" onClick={() => keep(group)}>{t('Keep both')}</Button>
          <Button size="sm" variant="ghost" icon="trash" className="danger" onClick={() => remove(group)}>
            {confirming === group.key ? t('Confirm delete') : t('Delete copy')}
          </Button>
        </div>
      </div>
    </div>)}
    <div style={{ height: 8 }} />
    <Button variant="primary" onClick={() => close?.()}>{t('Done')}</Button>
  </>
}

/** Open the review over the current screen, from History or after an import. */
export function duplicateReviewSheet() {
  useUI.getState().openSheet(close => <DuplicateReview close={close} />)
}
