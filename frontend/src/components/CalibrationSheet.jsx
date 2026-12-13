// Machine calibration for one exercise at the active gym. The stack labels stay the logged number;
// the sheet only records the user's ratio/offset and previews the effective load. No inference.
import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { stackOf } from '../lib/dumbbells.js'
import { calOf, withCal, effectiveLoad, ratioLabel, cleanCal, CAL_RATIOS } from '../lib/machine-calibration.js'
import { Button, NumberField, Segmented, TextField, Row } from './ui.jsx'

export default function CalibrationSheet({ ex, close }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const toast = useUI(s => s.toast)
  const current = calOf(S, ex.id)
  const list = stackOf(S, ex.id)
  const unit = S.unit === 'lb' ? 'lb' : 'kg'
  const [ratio, setRatio] = useState(current?.ratio ?? 1)
  const [offset, setOffset] = useState(current?.offset ?? 0)
  const [basis, setBasis] = useState(current?.basis ?? 'stack')
  const [note, setNote] = useState(current?.note ?? '')
  const sample = list[0] ?? 0
  const cal = cleanCal({ ratio, offset, basis, note })
  const preview = cal ? effectiveLoad(sample, cal) : sample
  const save = () => {
    if (cal && sample && preview < 0) { toast(t('The offset would make the effective load negative.')); return }
    update(s => { s.stackWeights = withCal(s, ex.id, { ratio, offset, basis, note }) })
    close?.()
    toast(t('Calibration saved'))
  }
  const clear = () => {
    update(s => { s.stackWeights = withCal(s, ex.id, null) })
    close?.()
    toast(t('Calibration cleared'))
  }
  return <>
    <h3>{t('Machine calibration')}</h3>
    <p className="muted small" style={{ marginBottom: 12 }}>{t('The pin label stays what you log. The effective load is a display for comparing this machine with another.')}</p>
    <div className="small dim" style={{ marginBottom: 8 }}>{t('Pulley ratio')}</div>
    <div className="chips" style={{ flexWrap: 'wrap', overflow: 'visible', marginBottom: 8 }}>
      {CAL_RATIOS.map(r => <button key={r} type="button" className={'chip nocap' + (Number(ratio) === r ? ' on' : '')} aria-pressed={Number(ratio) === r} onClick={() => setRatio(r)}>{ratioLabel(r)}</button>)}
    </div>
    <div className="row" style={{ gap: 8, marginBottom: 10 }}>
      <NumberField className="input" decimal value={ratio} onChange={setRatio} aria-label={t('Custom pulley ratio')} placeholder={t('Ratio')} />
      <NumberField className="input" decimal value={offset} onChange={setOffset} aria-label={t('Calibration offset ({0})', unit)} placeholder={t('Offset ({0})', unit)} />
    </div>
    <div className="small dim" style={{ marginBottom: 6 }}>{t('What the number on the machine means')}</div>
    <Segmented className="seg-inline" value={basis} onChange={setBasis}
      options={[{ value: 'stack', label: t('Pin label is the load') }, { value: 'effective', label: t('Machine shows effective') }]} />
    <div style={{ height: 10 }} />
    <TextField value={note} onChange={e => setNote(e.target.value)} placeholder={t('Note (optional)')} aria-label={t('Calibration note')} maxLength={80} />
    <Row title={t('Effective preview')} value={cal ? `${sample} ${unit} → ${preview} ${unit}` : `${sample} ${unit} · ${t('not calibrated')}`} />
    {cal && <div className="small dim" style={{ margin: '4px 0 10px' }}>{t('Formula: (stack + offset) ÷ ratio.')}</div>}
    <Button variant="primary" onClick={save}>{t('Save calibration')}</Button>
    <div style={{ height: 8 }} />
    {current && <Button variant="ghost" icon="trash" onClick={clear}>{t('Clear calibration')}</Button>}
    <div style={{ height: 8 }} />
    <Button variant="ghost" onClick={() => close?.()}>{t('Cancel')}</Button>
  </>
}

export function calibrationSheet(ex) {
  useUI.getState().openSheet(close => <CalibrationSheet ex={ex} close={close} />)
}
