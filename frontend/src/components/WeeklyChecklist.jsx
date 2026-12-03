import { useMemo } from 'react'
import { t } from '../lib/i18n.js'
import { todayISO, weekStartOf, startOfWeek, isoOf, fmtDate } from '../lib/format.js'
import { cardioGoalsOf, cardioWeekTotals, goalValue, shownUnit } from '../lib/cardio-goals.js'
import { reminderOf, lastLogged, checkinLabel } from '../lib/checkin-reminder.js'
import { progressText } from './CardioWeek.jsx'
import Icon from './Icon.jsx'

// A derived checklist for the current week (#1662): cardio goals and the check-ins the person
// already asked to be reminded about. Nothing is stored: a line is done when the same data the
// goal or reminder reads says it is. No goals and no reminders means no card.
export default function WeeklyChecklist({ S, onGoal = null, onCheckin = null }) {
  const items = useMemo(() => {
    const today = todayISO()
    const from = isoOf(startOfWeek(today, weekStartOf(S)))
    const out = []
    const weeks = cardioWeekTotals(S)
    const week = weeks[weeks.length - 1]
    for (const goal of cardioGoalsOf(S)) {
      const u = shownUnit(goal, S)
      const have = goalValue(week, goal)
      out.push({
        key: 'cardio:' + goal.kind + ':' + goal.unit,
        icon: 'figureRun',
        title: t('Cardio goal'),
        line: progressText(have, goal.v, u),
        done: goal.v > 0 && have >= goal.v,
        onClick: onGoal,
      })
    }
    const rem = reminderOf(S)
    if (rem.on) {
      for (const key of Object.keys(rem.items)) {
        const label = checkinLabel(S, key, t)
        if (!label) continue
        const last = lastLogged(S, key, today)
        out.push({
          key: 'checkin:' + key,
          icon: key === 'photos' ? 'camera' : 'ruler',
          title: label,
          line: last ? t('Last {0}', fmtDate(last, true)) : t('Not logged yet'),
          done: !!last && last >= from,
          onClick: onCheckin,
        })
      }
    }
    return out
  }, [S, onGoal, onCheckin])

  if (!items.length) return null
  return <div className="card" data-weekly-checklist>
    <div className="row between" style={{ alignItems: 'baseline', gap: 8 }}>
      <h2 style={{ margin: 0 }}>{t('This week’s checklist')}</h2>
      <span className="small muted">{t('One place to see what is left')}</span>
    </div>
    <div className="list" style={{ marginTop: 8 }}>
      {items.map(item => <button type="button" key={item.key} className="item row" style={{ gap: 10, textAlign: 'start' }} onClick={item.onClick || undefined} disabled={!item.onClick}>
        <span className="lrow-i" style={{ background: item.done ? 'var(--green)' : 'var(--surface-3)', color: item.done ? '#fff' : 'var(--label-2)' }}>
          <Icon name={item.done ? 'check' : item.icon} />
        </span>
        <span className="grow"><span className="lrow-t">{item.title}</span><span className="lrow-s">{item.line}</span></span>
        {item.done && <span className="tag acc">{t('Done')}</span>}
      </button>)}
    </div>
  </div>
}
