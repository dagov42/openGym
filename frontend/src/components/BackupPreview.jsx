// The backup preview: what the picked file contains, before any restore. It never writes; Continue
// goes to the existing conflict/replace confirmation.
import { useMemo } from 'react'
import { t, tn } from '../lib/i18n.js'
import { fmtDate } from '../lib/format.js'
import { backupPreview, previewChanges } from '../lib/backup-preview.js'
import { Button, Row, Section } from './ui.jsx'
import Icon from './Icon.jsx'

const ageLine = age => ({
  newer: t('This backup is newer than the profile on this device.'),
  older: t('This backup is older than the profile on this device.'),
  same: t('This backup is the same age as the profile on this device.'),
  unknown: t('The backup does not say when it was made.'),
}[age])

export default function BackupPreview({ read, current, close, onContinue }) {
  const p = useMemo(() => backupPreview(read, current), [read, current])
  const changes = previewChanges(p)
  return <>
    <h3>{t('Import backup?')}</h3>
    <p className="muted small" style={{ marginBottom: 12 }}>{t('Look inside before it replaces anything. Nothing has been changed yet.')}</p>
    <Section title={t('The backup')}>
      <Row title={t('Workouts')} value={String(p.counts.workouts)} />
      <Row title={t('Routines')} value={String(p.counts.routines)} />
      <Row title={t('Custom exercises')} value={String(p.counts.customEx)} />
      <Row title={t('Weigh-ins')} value={String(p.counts.bodyweight)} />
      <Row title={t('Measurement check-ins')} value={String(p.counts.measurements)} />
      {p.counts.activities > 0 && <Row title={t('Activities')} value={String(p.counts.activities)} />}
      {p.counts.extraLogs > 0 && <Row title={t('Extra sets')} value={String(p.counts.extraLogs)} />}
      <Row title={t('Last 30 days')} value={tn('{0} workout', '{0} workouts', p.recent)} />
      {p.first && <Row title={t('Dates')} value={p.first === p.last ? fmtDate(p.first, true) : fmtDate(p.first, true) + ' – ' + fmtDate(p.last, true)} />}
      {p.lastWorkout && <Row title={t('Last workout')} value={fmtDate(p.lastWorkout.d, true) + (p.lastWorkout.name ? ' · ' + p.lastWorkout.name : '')} />}
      {p.media.files > 0 && <Row title={t('Media files')} value={t('Files: {0}', p.media.files)} />}
    </Section>
    <Section title={t('Compared with this profile')}>
      <Row title={t('Age')} value={ageLine(p.age)} />
      {changes.map(c => <Row key={c.key + c.kind} title={t(c.kind === 'added' ? 'Added' : 'Removed')}
        value={String(c.n) + ' ' + t(c.label)} />)}
      {p.current.workouts > p.counts.workouts && <div className="row" style={{ gap: 8, padding: '7px 0' }}>
        <Icon name="warning" style={{ color: 'var(--gold-ink)' }} />
        <span className="small">{t('This backup has fewer workouts ({0}) than your profile ({1}).', p.counts.workouts, p.current.workouts)}</span>
      </div>}
      {p.dropped > 0 && <div className="row" style={{ gap: 8, padding: '7px 0' }}>
        <Icon name="warning" style={{ color: 'var(--gold-ink)' }} />
        <span className="small">{t('Broken rows will be skipped: {0}', p.dropped)}</span>
      </div>}
    </Section>
    <p className="small" style={{ margin: '10px 0' }}>
      <strong>{t('Import and replace replaces all current data with the backup file.')}</strong>{' '}
      {t('Export a copy first if you are not sure.')}
    </p>
    <Button variant="primary" onClick={() => onContinue?.()}>{t('Continue')}</Button>
    <div style={{ height: 8 }} />
    <Button variant="ghost" onClick={() => close?.()}>{t('Cancel')}</Button>
  </>
}
