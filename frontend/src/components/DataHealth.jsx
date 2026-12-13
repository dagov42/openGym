// Read-only Data Health sheet: the profile's own state, with findings and a copyable report.
// No repair buttons: a finding names what is wrong and the report is for a person or an issue.
import { useMemo } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { dataHealth } from '../lib/data-health.js'
import { Button, Row, Section } from './ui.jsx'

const LABELS = {
  'broken-workouts': 'Workouts that cannot be read',
  'broken-routines': 'Routines that cannot be read',
  'duplicate-workouts': 'Duplicate workout ids',
  'duplicate-routines': 'Duplicate routine ids',
  'duplicate-exercises': 'Duplicate exercise ids',
  'orphan-routines': 'References to missing routines',
  'unknown-exercises': 'Exercises not in the catalogue',
}

export function DataHealthSheet({ close }) {
  const S = useStore(s => s.S)
  const toast = useUI(s => s.toast)
  const health = useMemo(() => dataHealth(S), [S])
  const copy = async () => {
    try { await navigator.clipboard.writeText(health.report); toast(t('Data report copied')) }
    catch { toast(t('Could not copy the report')) }
  }
  return <>
    <h3>{t('Check data')}</h3>
    <p className="muted small" style={{ marginBottom: 12 }}>{t('A read-only look for broken rows, duplicate ids and references to missing routines. Nothing is changed.')}</p>
    <Section title={t('What is here')}>
      <Row title={t('Workouts')} value={String(health.counts.workouts)} />
      <Row title={t('Routines')} value={String(health.counts.routines)} />
      <Row title={t('Custom exercises')} value={String(health.counts.customEx)} />
      <Row title={t('Weigh-ins')} value={String(health.counts.bodyweight)} />
      <Row title={t('Measurement check-ins')} value={String(health.counts.measurements)} />
    </Section>
    <Section title={t('Findings')}>
      {!health.problems.length
        ? <Row title={t('No problems found.')} value="✓" />
        : health.problems.map(p => <Row key={p.id} title={t(LABELS[p.id] || p.id)}
            subtitle={p.samples.length ? p.samples.join(', ') : undefined}
            value={String(p.count)} />)}
    </Section>
    <Button variant="primary" onClick={copy}>{t('Copy report')}</Button>
    <div style={{ height: 8 }} />
    <Button variant="ghost" onClick={() => close?.()}>{t('Close')}</Button>
  </>
}

export function dataHealthSheet() {
  useUI.getState().openSheet(close => <DataHealthSheet close={close} />)
}
