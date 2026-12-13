import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
const read = p => fs.readFileSync(new URL(p, import.meta.url), 'utf8')
describe('Wear APK cannot replace the phone app (#1687)', () => {
  it('keeps the watch versionCode below the phone, with no +10000 fallback left in the build', () => {
    const wear = read('../../android/wear/build.gradle')
    const phone = read('../../android/app/build.gradle')
    const phoneCode = Number(phone.match(/versionCode\s+(\d+)/)[1])
    const offset = Number(wear.match(/WEAR_VERSION_OFFSET\s*=\s*(\d+)/)[1])
    expect(offset).toBe(10000)
    expect(wear).toContain('versionCode phoneCode - WEAR_VERSION_OFFSET')
    expect(phoneCode - offset).toBeLessThan(phoneCode)
    expect(wear).not.toMatch(/versionCode\s+phoneCode\s*\+/)
  })
})
