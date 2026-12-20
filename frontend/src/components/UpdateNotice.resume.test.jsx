// @vitest-environment happy-dom
// A DownloadManager transfer outlives the WebView. On a fresh page the saved release and hash
// reopen its progress and attach to the same native request without asking to download again.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const HASH = 'a'.repeat(64)
const info = { hasUpdate: true, latestVersion: '9.9.9', apkUrl: 'https://example.invalid/app.apk', apkApiUrl: 'https://api.example.invalid/app.apk' }
const KEY = 'opengym_update_download_v1'

const m = vi.hoisted(() => ({ download: vi.fn(), check: vi.fn(), fetch: vi.fn(), confirm: vi.fn(), open: vi.fn() }))

vi.mock('../lib/i18n.js', () => ({ t: (s, ...a) => a.reduce((out, v, i) => out.replace(`{${i}}`, v), s) }))
vi.mock('../lib/mobile.js', () => ({ MOBILE: true, isAndroid: async () => true }))
vi.mock('../lib/channel.js', () => ({ getChannel: async () => 'sideload' }))
vi.mock('../lib/update.js', () => ({
  checkForUpdate: (...a) => m.check(...a),
  compareSemver: (a, b) => (a === b ? 0 : a > b ? 1 : -1),
  downloadUpdate: (...a) => m.download(...a),
  installDownloadedUpdate: vi.fn(),
  fetchChecksum: (...a) => m.fetch(...a),
}))
vi.mock('../store/useStore.js', () => ({ useStore: { getState: () => ({ S: {} }), subscribe: () => () => {} } }))
vi.mock('../store/useUI.js', () => ({
  useUI: { getState: () => ({ sheets: [], toast: vi.fn(), openSheet: (...a) => m.open(...a) }), subscribe: () => () => {} },
}))
vi.mock('../sheets.jsx', () => ({ confirmSheet: (...a) => m.confirm(...a) }))

beforeEach(() => {
  vi.useFakeTimers()
  vi.resetModules()
  vi.stubGlobal('__APP_VERSION__', '1.4.17')
  localStorage.clear()
  for (const fn of [m.download, m.check, m.fetch, m.confirm, m.open]) fn.mockReset()
  m.download.mockResolvedValue(undefined)
  m.check.mockResolvedValue({ hasUpdate: false })
  m.open.mockReturnValue({ id: 1, close: vi.fn() })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('a background update download after the app is re-created', () => {
  it('restores its progress and reuses the saved checksum without a new network check', async () => {
    localStorage.setItem(KEY, JSON.stringify({ info, sha256: HASH }))
    const { initUpdateNotice } = await import('./UpdateNotice.jsx')
    await initUpdateNotice()
    await vi.advanceTimersByTimeAsync(0)

    expect(m.open).toHaveBeenCalledTimes(1)
    expect(m.download).toHaveBeenCalledTimes(1)
    expect(m.download).toHaveBeenCalledWith(info.apkUrl, HASH, expect.any(Function), info.apkApiUrl)
    expect(m.fetch).not.toHaveBeenCalled()
    expect(m.confirm.mock.calls.at(-1)[0].title).toBe('Update downloaded')
    expect(m.check).not.toHaveBeenCalled()
  })

  it('drops a saved download whose release is already installed', async () => {
    localStorage.setItem(KEY, JSON.stringify({ info: { ...info, latestVersion: '1.0.0' }, sha256: HASH }))
    const { initUpdateNotice } = await import('./UpdateNotice.jsx')
    await initUpdateNotice()
    await vi.advanceTimersByTimeAsync(0)

    expect(m.open).not.toHaveBeenCalled()
    expect(m.download).not.toHaveBeenCalled()
    expect(localStorage.getItem(KEY)).toBe(null)
  })
})
