// The sideloaded APK's update: the download and install that Settings → About runs, and the same
// offer made when the app is opened (lib/update-notice.js decides when).
import { useRef, useState, forwardRef } from 'react'
import { t } from '../lib/i18n.js'
import { MOBILE, isAndroid } from '../lib/mobile.js'
import { getChannel } from '../lib/channel.js'
import { checkForUpdate, downloadUpdate, installDownloadedUpdate, fetchChecksum, compareSemver } from '../lib/update.js'
import { offerNow, readSeen, writeSeen } from '../lib/update-notice.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { confirmSheet } from '../sheets.jsx'
import Icon from './Icon.jsx'

// A system download outlives the WebView. Keep the release info next to the hash in persistent
// browser storage so a re-created page can show the same download and, after it finishes, know
// which release the file belongs to. The native plugin separately keeps DownloadManager's id.
const PENDING_UPDATE_KEY = 'opengym_update_download_v1'
const HASH_RE = /^[0-9a-f]{64}$/i

function readPendingUpdate() {
  try {
    const saved = JSON.parse(localStorage.getItem(PENDING_UPDATE_KEY) || 'null')
    return saved?.info?.latestVersion && HASH_RE.test(saved.sha256 || '') ? saved : null
  } catch {
    return null
  }
}

function writePendingUpdate(info, expectedHash) {
  try {
    localStorage.setItem(PENDING_UPDATE_KEY, JSON.stringify({ info, sha256: expectedHash.toLowerCase() }))
  } catch { /* private storage can be full or unavailable; the native id still survives */ }
}

function clearPendingUpdate() {
  try { localStorage.removeItem(PENDING_UPDATE_KEY) } catch { /* nothing to clear */ }
}

function stillWanted(saved) {
  return typeof __APP_VERSION__ === 'undefined'
    || compareSemver(saved.info.latestVersion, __APP_VERSION__) > 0
}

function pendingFor(info = null) {
  const saved = readPendingUpdate()
  if (!saved) return null
  if (!stillWanted(saved)) {
    clearPendingUpdate()
    return null
  }
  if (info && (info.latestVersion !== saved.info.latestVersion || info.apkUrl !== saved.info.apkUrl)) return null
  return saved
}

// Download progress sheet. It can be hidden: the download carries on, and when it is ready the
// page asks before opening the installer. Receives a ref callback that exposes a byte setter.
export const DownloadProgress = forwardRef(function DownloadProgress({ onHide }, ref) {
  const [pct, setPct] = useState(0)
  const [text, setText] = useState(t('Starting download…'))
  // Percent is derived from a byte high-water mark, not from each sample: DownloadManager can
  // report a smaller byte count after a resume, and its total can be 0 after it was known. A
  // total once seen is kept, so the line never falls back from "42 %" to a bare MB figure.
  const highWater = useRef({ bytes: 0, total: 0 })
  if (ref) ref(function update(received, total) {
    const r = Math.max(0, Number(received) || 0)
    const givenTotal = Math.max(0, Number(total) || 0)
    const h = highWater.current
    if (givenTotal > 0) h.total = Math.max(h.total, givenTotal)
    h.bytes = Math.max(h.bytes, h.total > 0 ? Math.min(r, h.total) : r)
    if (h.total > 0) {
      // 100 is reached only by the successful completion, never by a rounded sample.
      const p = Math.min(99, Math.floor((h.bytes / h.total) * 100))
      setPct(p)
      setText(t('{0} %', p))
    } else {
      setText(t('{0} MB', (h.bytes / 1_000_000).toFixed(1)))
    }
  })
  return (
    <div style={{ textAlign: 'center', padding: '8px 0' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <h3 style={{ margin: 0 }}>{t('Downloading update…')}</h3>
        <button type="button" className="iconbtn" onClick={onHide} aria-label={t('Hide')} title={t('Hide')}><Icon name="xmark" /></button>
      </div>
      <div style={{ margin: '16px 0', height: 6, borderRadius: 3, background: 'var(--fill-3)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: pct + '%', background: 'var(--acc)', borderRadius: 3, transition: 'width .2s' }} />
      </div>
      <div className="muted small">{text}</div>
      <div className="muted small" style={{ marginTop: 8 }}>{t('You can hide this and keep using the app. The download carries on.')}</div>
    </div>
  )
})

/** Ask before opening the installer, so a finished background download never interrupts a set. */
function askInstallDownloaded(info, expectedHash) {
  const install = () => installDownloadedUpdate(expectedHash)
    .catch(e => useUI.getState().toast(t('Update failed: {0}', e.message)))
  const busy = () => !!useStore.getState().S?.active || useUI.getState().sheets.length > 0
  if (busy()) {
    useUI.getState().toast(t('Update downloaded. Install it when you are ready.'), {
      action: t('Install'), onAction: install, ms: 20000,
    })
    return
  }
  confirmSheet({
    title: t('Update downloaded'),
    message: t('Install openGym {0} now?', info.latestVersion),
    confirmText: t('Install'),
    cancelText: t('Later'),
    onConfirm: install,
  })
}

// The running operation outlives its sheet: the X hides it, and opening the update again attaches
// a new sheet to the same job instead of starting a second native download or dropping the new
// progress callback. A re-created WebView gets the job back from PENDING_UPDATE_KEY.
let activeInstall = null

const sameUpdate = (a, b) => (a?.latestVersion || a?.apkUrl) === (b?.latestVersion || b?.apkUrl)

function hideProgress(job) {
  job.setProgress = null
  job.progressOpen = false
  const close = job.closeProgress
  job.closeProgress = null
  if (close) close()
}

function showProgress(job) {
  const sheets = useUI.getState().sheets
  const stillOpen = job.progressOpen && job.sheetId != null
    && (!Array.isArray(sheets) || sheets.some(sheet => sheet.id === job.sheetId))
  if (stillOpen) return
  job.progressOpen = true
  const opened = useUI.getState().openSheet(close => {
    job.closeProgress = close
    return <DownloadProgress ref={fn => { job.setProgress = fn }} onHide={() => hideProgress(job)} />
  }, { locked: false })
  job.sheetId = opened?.id ?? null
  job.closeProgress = opened?.close || job.closeProgress
}

/** Downloads `info`'s APK, checks it against the release's checksum and asks before installing. */
export function installUpdate(info, { expectedHash = null } = {}) {
  // Started by hand (About) or from the offer: either way this version has been offered.
  if (info?.latestVersion) writeSeen(info.latestVersion)
  if (activeInstall && sameUpdate(activeInstall.info, info)) {
    showProgress(activeInstall)
    return activeInstall.promise
  }
  const job = { info, expectedHash: HASH_RE.test(expectedHash || '') ? expectedHash.toLowerCase() : null }
  activeInstall = job
  showProgress(job)
  job.promise = (async () => {
    try {
      // The release always publishes the checksum next to the APK. Without it the file is
      // not installed: a sideloaded binary is exactly the thing that should be verified.
      // A restored download already has the hash it started with, so no network is needed here.
      let expectedHash = job.expectedHash
      if (!expectedHash) {
        let got = null
        try { got = await fetchChecksum(info.hashUrl, info.hashApiUrl, info.sumsUrl, info.sumsApiUrl, info.apkName) } catch (e) { /* reported below */ }
        if (HASH_RE.test(got || '')) expectedHash = got.toLowerCase()
      }
      if (!expectedHash) throw new Error(t('Checksum not available, so not installing'))
      job.expectedHash = expectedHash
      writePendingUpdate(info, expectedHash)
      await downloadUpdate(info.apkUrl, expectedHash, (received, total) => {
        if (job.setProgress) job.setProgress(received, total)
      }, info.apkApiUrl)
      hideProgress(job)
      clearPendingUpdate()
      if (activeInstall === job) activeInstall = null
      askInstallDownloaded(info, expectedHash)
    } catch (e) {
      hideProgress(job)
      clearPendingUpdate()
      if (activeInstall === job) activeInstall = null
      useUI.getState().toast(t('Update failed: {0}', e.message))
    }
  })()
  return job.promise
}

/** Settings → About's question before an update, also asked when the app opens. */
export function askToUpdate(info, { notNow = false } = {}) {
  if (activeInstall && sameUpdate(activeInstall.info, info)) {
    showProgress(activeInstall)
    return
  }
  const saved = pendingFor(info)
  if (saved) {
    void installUpdate(saved.info, { expectedHash: saved.sha256 })
    return
  }
  confirmSheet({
    title: t('Update to {0}?', info.latestVersion),
    message: t('The latest version will be downloaded. You can keep using the app while it downloads, then choose when to install it.'),
    confirmText: t('Download'),
    ...(notNow ? { cancelText: t('Not now') } : {}),
    onConfirm: () => installUpdate(info),
  })
}

/** When the app opens and each time it comes back to the front: a newer release of the sideloaded
 *  APK, not offered before, asks once (lib/update-notice.js). Other builds never ask: Play and
 *  F-Droid update the app themselves, and iOS and the web have no APK. */
// An answer this old is asked again when the app comes back to the front (GitHub allows 60 an hour).
const RECHECK_MS = 60 * 60000
let started = false
export async function initUpdateNotice() {
  if (!MOBILE || started) return
  started = true
  if (!(await isAndroid()) || (await getChannel()) !== 'sideload') return
  // Android's DownloadManager may have kept going while the app was killed. Bring the same
  // release's progress back instead of treating the transfer as new.
  const saved = pendingFor()
  if (saved) {
    void installUpdate(saved.info, { expectedHash: saved.sha256 })
  }
  // A workout open, or a sheet up (an update started from About is one): the offer waits.
  const busy = () => !!useStore.getState().S?.active || useUI.getState().sheets.length > 0
  // The update an offer is held back for: still offered if asking again fails meanwhile.
  let held = null
  let retrying = false
  const check = async () => {
    if (document.hidden) return
    const info = await checkForUpdate({ maxAge: RECHECK_MS }).catch(() => null) || held
    const now = offerNow(info, readSeen(), busy())
    held = now === 'wait' ? info : null
    if (now !== 'offer') return
    writeSeen(info.latestVersion)
    askToUpdate(info, { notNow: true })
  }
  // An offer held back is made once the workout is finished or the sheet closed.
  const retry = () => {
    if (!held || retrying || busy()) return
    retrying = true
    setTimeout(() => { retrying = false; check() }, 1000)
  }
  useStore.subscribe(retry)
  useUI.subscribe(retry)
  // A moment after start, so the app's own first screen and sheets come first.
  setTimeout(check, 4000)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(check, 1000) })
}
