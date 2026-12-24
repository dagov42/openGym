// The plan's week at a glance: planned sets per main muscle against the profile's ranges, plus
// the three plan mistakes worth saying before the week starts: two heavy sessions back to back,
// no rest day at all, and routines that are not in this week.
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { t, tn } from '../lib/i18n.js'
import { fmtDate } from '../lib/format.js'
import { MUSCLE_NAME } from '../lib/muscles.js'
import { weeklyPlanBalance } from '../lib/weekly-plan.js'
import { Section, Button } from './ui.jsx'
import Icon from './Icon.jsx'

const statusWord = status => status === 'below' ? t('room for more') : status === 'above' ? t('above range') : t('in range')

export default function PlanBalance({ S }) {
  const nav = useNavigate()
  const data = useMemo(() => weeklyPlanBalance(S), [S.week, S.dayPlan, S.routines, S.rotation, S.queue, S.weekStart, S.muscleTargets, S.muscleSetsMain]) // eslint-disable-line react-hooks/exhaustive-deps
  const heavy = data.warnings.filter(w => w.kind === 'heavy')
  const noRest = data.warnings.some(w => w.kind === 'no-rest')
  const unplanned = data.warnings.find(w => w.kind === 'unplanned')
  if (!S.routines?.length) return null

  return <Section className="plan-balance" title={t('Weekly balance')}
    footer={t('A starting point, not a verdict. Change the ranges in Settings → Plan & schedule.')}>
    <div className="sect-b">
      <table className="plan-balance-table">
        <colgroup><col className="pb-muscle" /><col className="pb-sets" /><col className="pb-status" /></colgroup>
        <tbody>
          {data.muscles.map(row => <tr key={row.slug}>
            <th scope="row" className="tt">{t(MUSCLE_NAME[row.slug] || row.slug)}</th>
            <td className="small dim pb-num">{row.sets} / {row.lo}–{row.hi}</td>
            <td className={'small pb-stat ' + (row.status === 'in' ? 'accent' : 'dim')}>{statusWord(row.status)}</td>
          </tr>)}
        </tbody>
      </table>
    </div>
    {!!(heavy.length || noRest || unplanned) && <div className="sect-b" style={{ paddingTop: 0 }}>
      {heavy.map((w, i) => <div key={'h' + i} className="row" style={{ gap: 8, padding: '5px 0' }}>
        <Icon name="warning" style={{ color: 'var(--gold-ink)' }} />
        <span className="small">{t('Two heavy sessions back to back: {0} and {1}.', fmtDate(w.days[0], true), fmtDate(w.days[1], true))}</span>
      </div>)}
      {noRest && <div className="row" style={{ gap: 8, padding: '5px 0' }}>
        <Icon name="warning" style={{ color: 'var(--gold-ink)' }} />
        <span className="small">{t('No rest day in this week.')}</span>
      </div>}
      {unplanned && <div className="row" style={{ gap: 8, padding: '5px 0', alignItems: 'flex-start' }}>
        <Icon name="info" style={{ color: 'var(--blue)' }} />
        <span className="small grow">{tn('{0} routine is not in this week: {1}.', '{0} routines are not in this week: {1}.', unplanned.routines.length, unplanned.routines.map(r => r.name).join(', '))}</span>
      </div>}
    </div>}
    <div className="sect-b">
      <Button size="sm" variant="ghost" icon="chart" onClick={() => nav('/stats?focus=weekly-volume')}>{t('See completed weekly volume')}</Button>
    </div>
  </Section>
}
