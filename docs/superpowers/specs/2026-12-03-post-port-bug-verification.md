# Post-port bug verification

Status: agreed 2026-12-03 for verification after the first and second upstream port echelons.
No fix is written until the bug is reproduced on the fork's current build.

The ported changes may already fix some of these. Each item is checked, then closed as
"already fixed", reproduced and fixed, or rejected as not applicable to the fork.

## 22a. Android rest-over chime is silent while the app is on screen

Upstream: #1651.

- Repro: start a rest, keep openGym on screen, let the rest end with sound on.
- Also check: app in foreground, background, screen off, silent mode, "Vibrate when silent".
- Expected: one chime at the end, no duplicate from the native and page paths.
- Likely area: RestAlert claim/`appInFront` ordering, page beep vs native alarm.
- Close if fixed by the new port; else add a failing test before the fix.

## 22b. Stats streak disagrees with "How streaks work" for progression-excluded workouts

Upstream: #1627.

- Repro: a workout excluded from progression (daily form/no-prog) on a planned day, then compare
  Home streak, Stats streak and the explanation.
- Check current week, previous week, freeze/excuse, paused week, bodyweight-only.
- Expected: all surfaces use one walk and one exclusion rule.
- Likely area: `api/coach/core/streak.js`, frontend wrapper, workout exclusion flag.
- Close if already consistent.

## 22c. Repeated set tick starts the superset round rest early

Upstream: #1623.

- Repro: superset round in progress, tick a set, untick and tick it again; repeat with a paused
  rest and with a set that already has a rest.
- Expected: no new rest starts for a repeated tick; existing rest is not shortened or replaced.
- Check per-side, drop/rest-pause, last set, circuit.
- Likely area: `supersetFlow.js`, `restAfterSet`, rest guards.
- Add a regression before changing rest logic.

## 22d. Imported exercises get `upper legs` and no muscles

Upstream: #1618.

- Repro: import a Hevy/Strong/CSV exercise unknown to the catalogue.
- Expected: no arbitrary body part; an explicit "unknown" state, or the importer's documented
  fallback; name/id preserved.
- Check custom exercise name, alias, later catalogue match, plan use, stats.
- Likely area: import mapping/catalogue fallback.
- Fix only if the fallback reaches stats/plan incorrectly.

## 22e. Settings/plan/exercise scrolls to the bottom on open

Upstream: #1688 (Chinese UI report).

- Repro: Settings → Language; Plan → add exercise; exercise detail. Test with keyboard open and
  closed, long lists, large text, Android and web.
- Expected: opens at the top/focused row; can scroll up.
- Likely area: focus/keyboard/scroll restoration, sheet mount.
- If reproducible, add a test to the affected view; if not, close as environmental.

## 22f. Watch APK overrides the phone install

Upstream: #1687.

- Repro: install the watch APK on the phone instead of the watch; check package/versionCode.
- Expected: it cannot replace the phone app, or the package is clearly separate.
- Check the current fork's Wear versionCode/package and release upload paths.
- Only fix if the fork ships a watch APK; otherwise close as not applicable.

## Verification constraints

- Use the test build, never the release build for verification.
- Record device, Android version, language, notifications state and exact steps.
- A fix needs one failing test (or a documented manual repro for native-only paths), a scoped
  patch and a note in `FORK_CHANGELOG.md`.
- Do not batch these bugs with feature PRs.
