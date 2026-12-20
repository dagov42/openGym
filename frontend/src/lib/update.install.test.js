import { describe, it, expect, vi, beforeEach } from 'vitest'

// The Android half of the updater: download the APK natively, then hand it to the Install plugin.
// The plugins are stand-ins; what is checked is the order of things and when the installer opens.
const m = vi.hoisted(() => ({
  active: true, appListeners: [], progressListeners: [], calls: [],
  installApk: null, download: null, discard: null,
}))
vi.mock('./mobile.js', () => ({ MOBILE: true }))
vi.mock('@capacitor/core', () => ({ registerPlugin: name => name === 'Install'
  ? { installApk: a => m.installApk(a) }
  : {
      addListener: (event, fn) => {
        if (event === 'progress') {
          m.progressListeners.push(fn)
          return Promise.resolve({ remove: () => { m.progressListeners = m.progressListeners.filter(x => x !== fn) } })
        }
        return Promise.resolve({ remove: () => Promise.resolve() })
      },
      download: a => m.download(a), discard: () => m.discard(),
    } }))
vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Encoding: { UTF8: 'utf8' },
  Filesystem: {
    addListener: () => Promise.resolve({ remove: () => Promise.resolve() }),
    downloadFile: () => Promise.reject(new Error('Filesystem download should not be used')),
    deleteFile: () => Promise.resolve(),
  },
}))
vi.mock('@capacitor/app', () => ({
  App: {
    getState: () => Promise.resolve({ isActive: m.active }),
    addListener: (ev, fn) => { m.appListeners.push(fn); return Promise.resolve({ remove: () => { m.appListeners = m.appListeners.filter(f => f !== fn) } }) },
  },
}))

import { downloadAndInstall, downloadUpdate, installDownloadedUpdate, whenInForeground, forgetDownloadedUpdate, updateFileFor } from './update.js'

const HASH = 'a'.repeat(64)
const tick = async (n = 10) => { for (let i = 0; i < n; i++) await Promise.resolve() }
const comeBack = () => { m.active = true; for (const fn of [...m.appListeners]) fn({ isActive: true }) }

beforeEach(() => {
  m.active = true; m.appListeners = []; m.progressListeners = []; m.calls = []
  // Nothing in the cache yet: the plugin refuses the first call, as InstallPlugin.java does.
  m.cached = false
  m.installApk = vi.fn(async a => {
    m.calls.push('install')
    if (!m.cached) throw new Error('APK file not found: ' + a.fileName)
  })
  m.download = vi.fn(async () => { m.calls.push('download'); m.cached = true })
  m.discard = vi.fn(async () => {})
})

describe('download file names', () => {
  it('uses one file per release hash, which the native name rule accepts', () => {
    expect(updateFileFor(HASH)).toBe('opengym-update-aaaaaaaaaaaa.apk')
    expect(updateFileFor('AB'.repeat(32))).toBe('opengym-update-abababababab.apk')
  })
})

describe('separate download and install', () => {
  it('downloads without opening the installer, so the progress can be hidden', async () => {
    await downloadUpdate('https://x/a.apk', HASH)
    expect(m.calls).toEqual(['download'])
    expect(m.installApk).not.toHaveBeenCalled()
  })

  it('installs the downloaded APK when the person asks, after waiting for the app to be in front', async () => {
    m.cached = true
    m.installApk = vi.fn(async a => { m.calls.push('install') })
    m.active = false
    let done = false
    const run = installDownloadedUpdate(HASH).then(() => { done = true })
    await vi.waitFor(() => expect(m.appListeners).toHaveLength(1))
    await tick()
    expect(done).toBe(false)
    comeBack()
    await run
    expect(m.installApk).toHaveBeenCalledWith({ fileName: 'opengym-update-aaaaaaaaaaaa.apk', sha256: HASH })
  })

  it('still refuses a missing checksum before doing anything', async () => {
    await expect(downloadUpdate('https://x/a.apk', null)).rejects.toThrow(/checksum/)
    await expect(installDownloadedUpdate(null)).rejects.toThrow(/checksum/)
    expect(m.download).not.toHaveBeenCalled()
    expect(m.installApk).not.toHaveBeenCalled()
  })

  it('shares one native transfer but gives every current listener its own progress feed', async () => {
    let release
    m.download = vi.fn(() => new Promise(resolve => { release = resolve }))
    const first = vi.fn(), second = vi.fn()
    const one = downloadUpdate('https://x/a.apk', HASH, first)
    await vi.waitFor(() => expect(m.download).toHaveBeenCalledTimes(1))
    const two = downloadUpdate('https://x/a.apk', HASH, second)
    await tick()
    expect(m.download).toHaveBeenCalledTimes(1)
    expect(m.progressListeners).toHaveLength(1)
    m.progressListeners[0]({ bytes: 50, contentLength: 100 })
    expect(first).toHaveBeenCalledWith(50, 100)
    expect(second).toHaveBeenCalledWith(50, 100)
    release()
    await Promise.all([one, two])
    expect(m.progressListeners).toHaveLength(0)
  })
})

describe('downloadAndInstall (Android)', () => {
  it('opens the installer only once openGym is back in front (lampi_: downloaded, never installed)', async () => {
    // The person switched apps while the APK came down: Android would block the installer.
    m.download = vi.fn(async () => { m.calls.push('download'); m.cached = true; m.active = false })
    let done = false
    const run = downloadAndInstall('https://x/openGym-9.9.9.apk', HASH).then(() => { done = true })
    await vi.waitFor(() => expect(m.appListeners).toHaveLength(1))
    await tick(30)
    expect(m.calls).toEqual(['install', 'download'])   // the cache check, then the download
    expect(done).toBe(false)
    comeBack()
    await run
    expect(m.calls).toEqual(['install', 'download', 'install'])
    expect(m.installApk).toHaveBeenLastCalledWith({ fileName: 'opengym-update-aaaaaaaaaaaa.apk', sha256: HASH })
    expect(m.appListeners).toHaveLength(0)   // the listener is gone again
  })

  it('in front all along: downloads and opens the installer straight away', async () => {
    await downloadAndInstall('https://x/a.apk', HASH.toUpperCase())
    expect(m.calls).toEqual(['install', 'download', 'install'])
    expect(m.installApk).toHaveBeenLastCalledWith({ fileName: 'opengym-update-aaaaaaaaaaaa.apk', sha256: HASH })
  })

  it('an APK already downloaded and matching is installed again without a second download', async () => {
    m.installApk = vi.fn(async () => { m.calls.push('install') })
    await downloadAndInstall('https://x/a.apk', HASH)
    expect(m.calls).toEqual(['install'])
    expect(m.download).not.toHaveBeenCalled()
  })

  it('a failed install after the download still reaches the caller', async () => {
    m.installApk = vi.fn(async () => { throw new Error('SHA-256 mismatch') })
    await expect(downloadAndInstall('https://x/a.apk', HASH)).rejects.toThrow('SHA-256 mismatch')
    expect(m.download).toHaveBeenCalledTimes(1)
  })

  it('never without a checksum', async () => {
    await expect(downloadAndInstall('https://x/a.apk', null)).rejects.toThrow(/checksum/)
    expect(m.installApk).not.toHaveBeenCalled()
    expect(m.download).not.toHaveBeenCalled()
  })
})

describe('whenInForeground', () => {
  it('resolves at once when the app is in front, or when its state cannot be read', async () => {
    await whenInForeground({ getState: async () => ({ isActive: true }), addListener: vi.fn() })
    await whenInForeground({ getState: async () => { throw new Error('no plugin') }, addListener: vi.fn() })
  })

  it('in the background: waits for the app to become active', async () => {
    let fire = null
    const app = {
      getState: vi.fn(async () => ({ isActive: false })),
      addListener: vi.fn((ev, fn) => { fire = fn; return Promise.resolve({ remove: vi.fn() }) }),
    }
    let done = false
    const p = whenInForeground(app).then(() => { done = true })
    await tick()
    expect(done).toBe(false)
    fire({ isActive: false })
    await tick()
    expect(done).toBe(false)
    fire({ isActive: true })
    await p
    expect(app.addListener).toHaveBeenCalledWith('appStateChange', expect.any(Function))
  })
})

describe('forgetDownloadedUpdate', () => {
  it('deletes the update APK from the cache, and is quiet when there is none', async () => {
    await forgetDownloadedUpdate()
    m.deleteFile = vi.fn(async () => { throw new Error('File does not exist') })
    await expect(forgetDownloadedUpdate()).resolves.toBeUndefined()
    expect(m.discard).toHaveBeenCalled()
  })
})
