// Setup Doctor: the checks a self-hosted setup can make from the browser before pairing or
// signing in. Pure over facts the caller collected, so the same answer is testable and the sheet
// never invents server internals. No secrets, no profile data, no telemetry.
const MIN = 60000

const norm = u => {
  try {
    const x = new URL(String(u || ''))
    return x.origin.replace(/\/+$/, '')
  } catch { return '' }
}
const host = u => { try { return new URL(u).hostname } catch { return '' } }
const localHost = h => h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1'

/** Whether the page's hostname is covered by the server's WebAuthn RP ID. */
export const rpCovers = (hostname, rpId) => {
  if (!hostname || !rpId) return false
  const h = hostname.toLowerCase(), r = String(rpId).toLowerCase().replace(/^\./, '')
  return h === r || h.endsWith('.' + r)
}

const check = (id, status, detail) => ({ id, status, detail })

/**
 * `facts`: { url, health, config, healthError, configError, capabilities: {
 *   secureContext, passkey, cookieEnabled, push }, serverTime, now }.
 * Returns { ok, checks, report } where status is 'ok' | 'warn' | 'fail'.
 */
export function setupDoctor(facts = {}) {
  const f = facts || {}
  const url = String(f.url || '')
  const origin = norm(url)
  const hn = host(url)
  const secure = origin.startsWith('https://') || localHost(hn)
  const health = f.health || null
  const config = f.config || null
  const caps = f.capabilities || {}
  const now = Number.isFinite(Number(f.now)) ? Number(f.now) : Date.now()
  const checks = []

  checks.push(secure
    ? check('https', 'ok', origin)
    : check('https', 'fail', origin || f.url || ''))
  checks.push(f.healthError
    ? check('health', 'fail', f.healthError)
    : health?.ok && health?.writable !== false
      ? check('health', 'ok', `${health.users ?? '?'} users`)
      : check('health', 'fail', 'not healthy'))
  checks.push(f.configError
    ? check('config', 'warn', f.configError)
    : config ? check('config', 'ok', '') : check('config', 'warn', 'no public config'))
  if (config?.origin) {
    checks.push(norm(config.origin) === origin
      ? check('origin', 'ok', origin)
      : check('origin', 'fail', `server expects ${norm(config.origin)}`))
  }
  if (config?.rp_id) {
    checks.push(rpCovers(hn, config.rp_id)
      ? check('rp_id', 'ok', config.rp_id)
      : check('rp_id', 'fail', `RP_ID ${config.rp_id} does not cover ${hn}`))
  }
  checks.push(caps.secureContext === false || !secure
    ? check('passkey', 'fail', 'needs https or localhost')
    : caps.passkey === false
      ? check('passkey', 'fail', 'this browser has no WebAuthn')
      : check('passkey', 'ok', ''))
  checks.push(caps.cookieEnabled === false
    ? check('cookie', 'fail', 'cookies are off')
    : config && config.signed_in === false ? check('cookie', 'warn', 'not signed in yet') : check('cookie', 'ok', ''))
  if (caps.push === false) checks.push(check('push', 'warn', 'no push in this browser'))
  else if (caps.push === true) checks.push(check('push', 'ok', ''))
  if (Number.isFinite(Number(f.serverTime))) {
    const skew = Math.abs(now - Number(f.serverTime))
    checks.push(skew <= 5 * MIN
      ? check('clock', 'ok', `${Math.round(skew / 1000)}s`)
      : check('clock', 'fail', `${Math.round(skew / MIN)} min`))
  }
  const failed = checks.filter(c => c.status === 'fail')
  return {
    ok: !failed.length,
    checks,
    report: checks.map(c => `${c.status.toUpperCase()} ${c.id}: ${c.detail}`).join('\n'),
  }
}

/** A short next step for the first failing check, as an id the UI translates. */
export const nextStep = result => (result?.checks || []).find(c => c.status === 'fail')?.id || null
