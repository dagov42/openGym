// Setup Doctor in Settings → Server & sync. It reads the two public answers (/api/health and
// /api/config) and the browser's own capabilities, then shows the checks with a next step. Copy
// report makes a support message without cookies, tokens or profile data.
import { useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { setupDoctor, nextStep } from '../lib/setup-doctor.js'
import { Button, Row, Section } from './ui.jsx'
import Icon from './Icon.jsx'

const LABELS = {
  https: 'HTTPS', health: 'Health check', config: 'Public config', origin: 'Page origin',
  rp_id: 'Passkey RP_ID', passkey: 'Passkeys', cookie: 'Cookies', push: 'Push notifications', clock: 'Clock',
}
const STEPS = {
  https: 'Open the app over HTTPS, or use localhost while setting it up.',
  health: 'The API is not healthy; check its log and that its data folder is writable.',
  config: 'The public config did not answer; check the reverse proxy and the API port.',
  origin: 'Set ORIGIN to this address in the server environment and restart it.',
  rp_id: 'Set RP_ID to this domain (or its parent domain) and restart the server.',
  passkey: 'Use a browser that supports passkeys, over HTTPS.',
  cookie: 'Allow cookies for this site, then try again.',
  push: 'This browser has no push support; notifications stay in-app.',
  clock: 'The phone and server clocks differ by more than five minutes.',
}

export function SetupDoctorSheet({ close }) {
  const toast = useUI(s => s.toast)
  const [facts, setFacts] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => {
    let live = true
    const url = typeof location !== 'undefined' ? location.origin : ''
    Promise.all([
      api('/api/health').catch(e => ({ error: e })),
      api('/api/config').catch(e => ({ error: e })),
    ]).then(([health, config]) => {
      if (!live) return
      const h = health?.error ? null : health
      const c = config?.error ? null : config
      setError(health?.error || null)
      setFacts(setupDoctor({
        url, health: h, config: c,
        healthError: health?.error ? String(health.error.message || health.error) : '',
        configError: config?.error ? String(config.error.message || config.error) : '',
        capabilities: {
          secureContext: typeof window !== 'undefined' ? window.isSecureContext : false,
          passkey: typeof window !== 'undefined' && !!window.PublicKeyCredential,
          cookieEnabled: typeof navigator !== 'undefined' ? navigator.cookieEnabled : true,
          push: typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window,
        },
        serverTime: h?.time, now: Date.now(),
      }))
    })
    return () => { live = false }
  }, [])
  const step = useMemo(() => nextStep(facts), [facts])
  const copy = async () => {
    if (!facts) return
    const report = 'openGym setup doctor\n' + facts.report
    try { await navigator.clipboard.writeText(report); toast(t('Setup report copied')) }
    catch { toast(t('Could not copy the report')) }
  }
  return <>
    <h3>{t('Check server setup')}</h3>
    <p className="muted small" style={{ marginBottom: 12 }}>{t('Checks the address, API, passkey settings and this browser. No tokens or personal data are included.')}</p>
    {!facts && <p className="muted">{error ? t('Could not reach the API.') : t('Checking…')}</p>}
    {facts && <Section>
      {facts.checks.map(c => <Row key={c.id} title={t(LABELS[c.id] || c.id)}
        subtitle={c.detail ? String(c.detail) : undefined}
        accessory={c.status === 'ok' ? 'check' : c.status === 'warn' ? 'warning' : 'xmark'} />)}
    </Section>}
    {step && <div className="small" style={{ margin: '10px 0', color: 'var(--gold-ink)' }}><Icon name="info" /> {t(STEPS[step] || 'Check the server environment and try again.')}</div>}
    <Button variant="primary" onClick={copy} disabled={!facts}>{t('Copy report')}</Button>
    <div style={{ height: 8 }} />
    <Button variant="ghost" onClick={() => close?.()}>{t('Close')}</Button>
  </>
}

export function setupDoctorSheet() {
  useUI.getState().openSheet(close => <SetupDoctorSheet close={close} />)
}
