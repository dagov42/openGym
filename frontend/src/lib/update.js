// Update check — compares the installed version (__APP_VERSION__) against
// the latest release on GitHub and optionally downloads + installs the APK.
//
// The GitHub releases API is public, so no token is needed (60 requests an hour per address,
// and the check runs once per app session). GitHub is openGym's home since v1.4.0; the GitLab
// mirror stopped getting releases, so a phone that asked it saw no update.
// On Android (Capacitor) the APK is downloaded by Android's DownloadManager into the app's
// external files directory (an APK with the animations is ~300 MB: read into the WebView's memory
// it ran phones out of it, and github.com's download redirect has no CORS headers for a WebView
// fetch anyway). The system owns the transfer, so it survives the app being backgrounded or
// killed; the native side checks SHA-256 and the Install plugin checks it once more before handing
// the file to the package installer.

import { logRequest } from './net-log.js'
import { MOBILE } from './mobile.js'
import { APK_VARIANTS, APK_VARIANT } from './apk-variant.js'

// Which repository's releases update this build: openGym's own, unless the build names another —
// a fork passes VITE_UPDATE_REPO=someone/openGym so its phones update from its own releases.
// (This fork defaults to itself: dagov42/openGym.)
export const updateRepo = (env = import.meta.env || {}) => env.VITE_UPDATE_REPO || 'dagov42/openGym'
const REPO = updateRepo()
const LATEST_URL = `https://api.github.com/repos/${REPO}/releases/latest`
export const RELEASES_PAGE = `https://github.com/${REPO}/releases/latest`

/**
 * Compares two semver strings (e.g. "1.2.11" vs "1.3.0").
 * Returns  1 if a > b, -1 if a < b, 0 if equal.
 *
 * Build metadata is dropped first. A version that says which build it came from carries it as
 * semver build metadata ("1.3.8+2026-09-18.2"), and splitting that on "." makes the patch NaN —
 * which read as 0, so a release tagged that way compared as 1.3.0 and a real update went
 * unnoticed. Semver says the metadata plays no part in precedence, so "1.3.7+anything" and
 * "1.3.7" are the same version here. Dropped on both operands, so it holds whichever side
 * carries it.
 */
export function compareSemver(a, b) {
  const pa = a.replace(/^(?:fork-)?v/, '').split('+')[0].split('.').map(Number)
  const pb = b.replace(/^(?:fork-)?v/, '').split('+')[0].split('.').map(Number)
  // A fourth component is a patch revision (1.4.8.1): compare every component either side
  // carries, so a revision of the running version still counts as newer.
  const n = Math.max(pa.length, pb.length)
  for (let i = 0; i < n; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0)
    if (diff > 0) return 1
    if (diff < 0) return -1
  }
  return 0
}

/**
 * Checks GitHub for a newer version. `releases/latest` is the newest release that is neither a
 * draft nor a pre-release, so a beta never offers itself as an update.
 * Returns { hasUpdate, latestVersion, apkUrl, hashUrl, apkApiUrl, hashApiUrl, apkName, sumsUrl,
 * sumsApiUrl } or throws on network failure.
 *   - hasUpdate: true if the latest release tag is newer than the running build
 *   - latestVersion: the semver string of the latest release (without the v or fork-v prefix)
 *   - apkUrl: direct download URL of this build's kind of .apk asset, or null
 *   - hashUrl: direct download URL of the .apk.sha256 hash file, or null
 *   - apkName: the chosen APK's file name, or null
 *   - sumsUrl: direct download URL of the combined SHA256SUMS file when the release has no
 *     per-APK .sha256 (v1.4.5 shipped only that), or null; sumsApiUrl is its API link
 */
// One request per app session: Settings is opened often, GitHub does not need to hear
// about it every time. The promise is cached, a failure is not.
// `maxAge` (ms) asks again once the answer is older than that, counted from when it came: the
// check when the app comes back to the front passes it, so a release published while the app
// stayed open is still found. A request under way is always shared, however long it takes.
let cached = null
let cachedAt = 0
let asking = false
export function resetUpdateCheck() { cached = null; asking = false }
export async function checkForUpdate({ maxAge = Infinity } = {}) {
  if (!cached || (!asking && Date.now() - cachedAt > maxAge)) {
    asking = true
    const request = cached = fetchLatest().then(
      info => { if (cached === request) { asking = false; cachedAt = Date.now() } return info },
      e => { if (cached === request) { asking = false; cached = null } throw e },
    )
  }
  return cached
}
async function fetchLatest() {
  const res = await fetch(LATEST_URL, { headers: { Accept: 'application/vnd.github+json' } })
  // 404: the repository has no published release yet
  if (res.status === 404) return { hasUpdate: false, latestVersion: __APP_VERSION__, apkUrl: null, hashUrl: null }
  if (!res.ok) throw new Error(`GitHub API ${res.status}`)
  const latest = await res.json()
  const latestVersion = String(latest.tag_name || '').replace(/^(?:fork-)?v/, '')
  if (!latestVersion) return { hasUpdate: false, latestVersion: __APP_VERSION__, apkUrl: null, hashUrl: null }
  const hasUpdate = compareSemver(latestVersion, __APP_VERSION__) > 0
  const { apk, hash, sums } = pickApk(latest.assets || [])
  return { hasUpdate, latestVersion, apkUrl: apk?.browser_download_url || null, hashUrl: hash?.browser_download_url || null,
    apkApiUrl: apk?.url || null, hashApiUrl: hash?.url || null,
    apkName: apk?.name || null, sumsUrl: sums?.browser_download_url || null, sumsApiUrl: sums?.url || null }
}
// The API's link to an asset (assets[].url) answers with the file itself when asked for
// octet-stream. It is the fallback for when github.com's download link fails: on 2026-11-09 the
// 1.4.x checksum's github.com link answered 504 for hours while the API link served the file.
const API_ASSET = { Accept: 'application/octet-stream' }

/**
 * Since v1.4.2 a release carries three sideloaded APKs, the same app with different animations
 * built in: Standard (180 px, openGym-<v>.apk), Plus (240 px, openGym-Plus-<v>.apk) and HD
 * (360 px, openGym-HD-<v>.apk). Each installed APK only ever updates to its own kind, so a phone
 * that picked HD keeps HD, and nobody is handed a download twice the size they never asked for.
 * The build says which kind it is (lib/apk-variant.js).
 * The checksum is the one named after the chosen APK, never just the first .sha256 in the list.
 * A release without an APK of this kind: no direct download (the update row then opens the
 * releases page), rather than quietly swapping it for another kind.
 * Phones from before v1.4.2 take the first .apk of the list, and GitHub sorts assets by name:
 * "openGym-1…" comes before "openGym-HD-…" and "openGym-Plus-…", so they land on Standard.
 */
export { APK_VARIANTS, APK_VARIANT }
const tagged = (name, tag) => new RegExp(`(^|[-_.])${tag}([-_.]|$)`, 'i').test(name)
/** Which kind an APK file name is: 'hd', 'plus' or 'standard'. */
export const apkKind = name => tagged(name, 'hd') ? 'hd' : tagged(name, 'plus') ? 'plus' : 'standard'
export function pickApk(assets, variant = APK_VARIANT) {
  const apk = assets.find(a => /\.apk$/i.test(a.name) && apkKind(a.name) === variant) || null
  const hash = apk ? assets.find(a => a.name === `${apk.name}.sha256`) || null : null
  // The combined coreutils checksum file, read only when the release ships no per-APK .sha256
  // (v1.4.5 didn't, and every older app answered "checksum not available").
  const sums = apk && !hash ? assets.find(a => /^sha256sums$/i.test(a.name)) || null : null
  return { apk, hash, sums }
}

/**
 * The SHA-256 the release publishes next to its APK, as 64 hex characters, or null. In the app it
 * comes down natively like the APK itself (github.com answers a WebView fetch without CORS).
 */
// The browser link first, then the API link (`hashApiUrl`) when that one throws, answers an
// error, or gives no hash (a 504 page the native download wrote to the file). When the release
// carries no per-APK .sha256 at all, the combined SHA256SUMS (`sumsUrl`, its API link
// `sumsApiUrl`) is read instead, and the line naming `apkName` gives the hash.
export async function fetchChecksum(hashUrl, hashApiUrl = null, sumsUrl = null, sumsApiUrl = null, apkName = null) {
  if (!hashApiUrl && !sumsUrl && !sumsApiUrl) return readChecksum(hashUrl)
  const hex = (hashUrl ? await readChecksum(hashUrl).catch(() => null) : null)
    || (hashApiUrl ? await readChecksum(hashApiUrl, API_ASSET).catch(() => null) : null)
  if (hex || !apkName) return hex
  // Each response is parsed before the next link is tried: an error page is text too (a 504 the
  // native download wrote to the file), and the API link may still hold the real file.
  for (const [url, headers] of [[sumsUrl], [sumsApiUrl, API_ASSET]]) {
    const text = url ? await downloadText(url, headers).catch(() => null) : null
    const found = text && hashFromSums(text, apkName)
    if (found) return found
  }
  return null
}

// The combined file has one "<hash>  <name>" line per asset (coreutils sha256sum format, a "*"
// marks binary mode). The name must match exactly: another APK's hash is not a near miss, it is
// the wrong file — the install would be refused, or worse.
function hashFromSums(text, apkName) {
  for (const line of String(text).split('\n')) {
    const m = line.match(/^([0-9a-fA-F]{64})\s+\*?(\S.*?)\s*$/)
    if (m && m[2] === apkName) return m[1].toLowerCase()
  }
  return null
}

async function readChecksum(hashUrl, headers) {
  const text = await downloadText(hashUrl, headers)
  if (text == null) return null
  const hex = String(text).trim().split(/\s/)[0]
  return /^[0-9a-f]{64}$/i.test(hex) ? hex.toLowerCase() : null
}
async function downloadText(url, headers) {
  if (!url) return null
  if (MOBILE) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem')
    logRequest(url, { via: 'native' })
    await Filesystem.downloadFile({ url, path: 'opengym-update.apk.sha256', directory: Directory.Cache, ...(headers && { headers }) })
    return (await Filesystem.readFile({ path: 'opengym-update.apk.sha256', directory: Directory.Cache, encoding: Encoding.UTF8 })).data
  }
  const res = await (headers ? fetch(url, { headers }) : fetch(url))
  if (!res.ok) return null
  return await res.text()
}

/**
 * Computes the SHA-256 hash of an ArrayBuffer using the Web Crypto API.
 * Returns the hex-encoded digest string.
 */
export async function sha256(buffer) {
  const hash = await crypto.subtle.digest('SHA-256', buffer)
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('')
}


/**
 * Resolves once openGym is the app in front. The package installer is an activity, and Android
 * (10 and later) does not let an app start one from the background: it refuses without a word.
 * The APK is 300 to 760 MB, plenty of time to switch to another app while it comes down, and then
 * the download finished, the installer never opened and the progress sheet just closed. So the
 * installer waits for the person to come back. `app` is @capacitor/app (injected in tests).
 */
export async function whenInForeground(app) {
  const App = app || (await import('@capacitor/app')).App
  try { if ((await App.getState())?.isActive !== false) return } catch { return }
  await new Promise(resolve => {
    let handle = null, done = false
    const finish = () => { if (done) return; done = true; Promise.resolve(handle).then(h => h?.remove?.()).catch(() => {}); resolve() }
    // The listener first, then a second look: the app may have come back in between.
    handle = Promise.resolve(App.addListener('appStateChange', st => { if (st?.isActive) finish() })).catch(() => { finish(); return null })
    Promise.resolve(App.getState()).then(st => { if (st?.isActive) finish() }).catch(() => {})
  })
}

const installPlugin = async () => {
  const { registerPlugin } = await import('@capacitor/core')
  // Handed out inside an object: a plugin proxy answers `then`, and a promise resolved with
  // the bare proxy never settles (#42).
  return { Install: registerPlugin('Install') }
}

const downloadPlugin = async () => {
  const { registerPlugin } = await import('@capacitor/core')
  return { UpdateDownload: registerPlugin('UpdateDownload') }
}

// One file per release hash. A retry after the process was frozen or killed must never
// overwrite another download's half-written file, which is how a "resumed" APK used to arrive
// corrupted. The suffix is allowed by UpdateFile's name rule and by InstallPlugin.
export const updateFileFor = hash => `opengym-update-${String(hash).slice(0, 12).toLowerCase()}.apk`

/**
 * Downloads the APK from `url` into the cache directory, natively and straight to disk, and
 * hands it to the Install plugin, which checks it against `expectedHash` before the installer
 * opens. Only works on the MOBILE (Capacitor) build with Android.
 *
 * An APK that already came down and matches the hash (the installer did not show the last time,
 * or was dismissed) is installed again without downloading it twice. One that does not match is
 * deleted by the plugin and downloaded afresh.
 *
 * @param {string} url - Direct download URL for the APK
 * @param {string} expectedHash - Expected SHA-256 hex string (from the .sha256 asset)
 * @param {function|null} onProgress - Called with (received, total) bytes during download, or null
 * @param {string|null} apiUrl - The API's link to the same APK, used once when the
 *   download from `url` fails or the file it gave is refused (an error page saved as the APK)
 */
export async function downloadAndInstall(url, expectedHash, onProgress = null, apiUrl = null) {
  if (!MOBILE) {
    window.open(RELEASES_PAGE, '_blank', 'noopener')
    return
  }
  if (!/^[0-9a-f]{64}$/i.test(expectedHash || '')) throw new Error('no checksum to verify the download against')
  const sha256 = expectedHash.toLowerCase()
  const { Install } = await installPlugin()
  const fileName = updateFileFor(sha256)
  // The Install plugin streams the file through SHA-256 natively (300 MB never enter the
  // WebView) and refuses a mismatch, or a missing file, before the installer opens.
  try {
    await Install.installApk({ fileName, sha256 })
    return
  } catch { /* nothing usable in the cache yet: download it */ }
  await downloadUpdate(url, sha256, onProgress, apiUrl)
  try { await installDownloadedUpdate(sha256) } catch (e) {
    // A bad copy from github.com is replaced from the API link once, as before.
    if (!apiUrl) throw e
    await downloadUpdate(apiUrl, sha256, onProgress, null)
    await installDownloadedUpdate(sha256)
  }
}

/**
 * Downloads the APK into the app's external files directory and stops there; the caller can hide its
 * progress and ask before opening the installer. `installDownloadedUpdate` verifies it and opens the installer,
 * once the app is back in front. Kept separate so a 300 MB download no longer blocks the app.
 */
const activeDownloads = new Map()

/**
 * Downloads through Android's DownloadManager: a system-owned transfer with its own progress
 * notification. It keeps running when openGym is backgrounded, when the progress sheet is hidden
 * and when Android freezes the app, and it writes one file per release hash so a retry can never
 * interleave with a previous transfer.
 */
export async function downloadUpdate(url, expectedHash, onProgress = null, apiUrl = null) {
  if (!MOBILE) {
    window.open(RELEASES_PAGE, '_blank', 'noopener')
    return
  }
  if (!/^[0-9a-f]{64}$/i.test(expectedHash || '')) throw new Error('no checksum to verify the download against')
  const sha256 = expectedHash.toLowerCase()
  const fileName = updateFileFor(sha256)
  // One transfer per release hash: the direct link and the API fallback are the same APK. A second
  // caller (the progress sheet was hidden and opened again) joins the running transfer and gets
  // its own progress feed; it must not return the first caller's promise without listening.
  const key = sha256
  let job = activeDownloads.get(key)
  if (!job) {
    const listeners = new Set()
    job = { listeners, promise: null }
    activeDownloads.set(key, job)
    const run = (async () => {
      const { UpdateDownload } = await downloadPlugin()
      const download = async (from, headers) => {
        const listener = await UpdateDownload.addListener('progress', p => {
          for (const notify of [...listeners]) {
            try { notify(p.bytes, p.contentLength) } catch { /* a closed sheet must not break the transfer */ }
          }
        })
        try {
          logRequest(from, { via: 'native' })
          await UpdateDownload.download({ url: from, fileName, sha256, progress: true, ...(headers && { headers }) })
        } finally {
          await listener?.remove()
        }
      }
      try { await download(url) } catch (e) {
        if (!apiUrl) throw e
        await download(apiUrl, API_ASSET)
      }
    })()
    job.promise = run.finally(() => { if (activeDownloads.get(key) === job) activeDownloads.delete(key) })
  }
  if (onProgress) job.listeners.add(onProgress)
  try { return await job.promise } finally { if (onProgress) job.listeners.delete(onProgress) }
}

/** Hands the downloaded APK to the installer. Waits until the app is in front, as Android asks. */
export async function installDownloadedUpdate(expectedHash) {
  if (!MOBILE) return
  if (!/^[0-9a-f]{64}$/i.test(expectedHash || '')) throw new Error('no checksum to verify the download against')
  const sha256 = expectedHash.toLowerCase()
  const { Install } = await installPlugin()
  await whenInForeground()
  await Install.installApk({ fileName: updateFileFor(sha256), sha256 })
}

/**
 * Deletes a downloaded update once there is nothing newer to install: the APK stays in the app's
 * external files directory after the update went in, 300 to 760 MB of it.
 */
export async function forgetDownloadedUpdate() {
  if (!MOBILE) return
  try {
    const { UpdateDownload } = await downloadPlugin()
    await UpdateDownload.discard()
  } catch { /* none there, or an older build without the plugin */ }
}
