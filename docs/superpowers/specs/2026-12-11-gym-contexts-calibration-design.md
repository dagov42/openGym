# Gym Contexts / Calibration — design

Date: 2026-12-11  
Status: first slice implemented 2026-12-13 (`lib/machine-calibration.js`, `CalibrationSheet`, `entry.loadCal`); PR/trend basis and Coach/MCP context remain.  
Related: upstream #1945 (pulley ratios), #602 (different gyms/brands), #988 (per-gym numbers),
#923 (equipment profiles), and the existing `gym-split`, `gym-inventory` and `stackWeights` code.

## 1. Problem

The same number on a stack is not the same resistance:

- a 2:1 cable pulley gives roughly half the handle load of a 1:1 pulley;
- a 4:1 pulley gives roughly a quarter;
- the handle, carriage and stack zero can add a fixed offset;
- two brands label and space their stacks differently;
- a machine may be relabelled or recalibrated after a service.

Today the fork already knows **which gym and which machine brand** an exercise was done at, and a
per-exercise “separate numbers per gym” split keeps last-time/progression from mixing them. What it
does not do is:

- record a machine's pulley ratio or calibration;
- show the stack load and the effective load together;
- decide what a PR or a trend means when the gym changes;
- keep the calibration snapshot with the workout, so history stays honest after a recalibration;
- carry that context through export/import, Coach and MCP.

Without this, a 60 kg stack at one gym and a 60 kg stack at another can look like the same lift and
produce a false PR, or the user can do the right thing and split their history but still see a
global PR that compares incomparable machines.

## 2. What already exists

Verified in this checkout:

- **Gyms are equipment profiles.** `S.equipProfiles` holds each gym's `equipment`, plates,
  dumbbells, bars and machine stacks; `activeEquipId` chooses the active gym. `gym-inventory.js`
  mirrors the top-level inventory to the active profile and stores each gym's copy.
- **A workout remembers its gym.** `active.gym = { id, name }` is stamped at start
  (`gym-inventory.js`), saved as `w.gym` (`finish-workout.js`), and the workout editor loads that
  gym's plates. A scoped `active.gym` overrides the active profile for `currentGymId`.
- **Per-exercise per-gym split.** `S.exGym[exId] = { split, brands: { [gymId]: brand }, _ts }`
  (`gym-split.js`). A split exercise filters history and progression by the current gym/brand;
  `lastEntryFor` and `nextPrescription` call `gymSplitView`. A session entry can carry `brand`;
  a workout carries `gym`.
- **Machine stacks exist per exercise.** `S.stackWeights[exId] = { unit, weights, _ts }` holds
  the machine's actual pin positions (`dumbbells.js` `stackOf`, `withStack`), and each gym's copy
  lives in its equipment profile through `INV_KEYS`.
- **Stack/plates/dumbbells are per gym.** `gym-inventory.js` already treats `stackWeights` as an
  inventory key, so a machine can have a different stack at each gym.
- **UI already has** per-gym exercise split/brand (`sheets.jsx` “Per gym”), exercise history place
  filters, and Settings → Your gym.

So this is not a greenfield “gyms” feature. It is a **calibration and comparability layer** on top
of the existing per-gym context. Do not build a second gym model.

## 3. Goals

- Record a user-entered pulley ratio and calibration offset per gym and exercise (or machine).
- Show both the **stack load** and the **effective load**, without implying more precision than the
  user entered.
- Keep the raw logged number and a snapshot of the calibration basis with the workout, so history
  never silently changes after a recalibration.
- Make the PR/trend rule explicit: compare only what is comparable; show why.
- Reuse `equipProfiles`, `active.gym`, `exGym`, `stackWeights`, `w.gym` and `entry.brand`.
- Keep flat/uncalibrated behaviour exactly as it is today.
- Carry enough context through export/backup, Coach and MCP without sending secrets.

## 4. Non-goals

- No automatic pulley detection, camera/OCR, brand database or “AI guesses your machine”.
- No inferring calibration from a single lift; unknown stays unknown.
- No rewriting old workout weights or old PRs.
- No new gym/equipment model; no separate “gym context” object beside `equipProfiles`.
- No cross-user machine database; no telemetry.
- No calibration wizard that forces every exercise through measurement.
- No new health/media surface.
- No attempt to normalise barbell plates or dumbbells by calibration; those stay physical loads.

## 5. Proposed model

### 5.1 Where calibration lives

Attach calibration to the existing per-exercise stack entry:

```js
S.stackWeights[exId] = {
  unit: 'kg',
  weights: [5, 10, 15, 20],            // the pin labels, as today
  cal: { ratio: 2, offset: 0, basis: 'stack', note: '' },
  _ts: 1760000000000
}
```

Because `stackWeights` is an inventory key, this is automatically **per gym** through
`equipProfiles[].stackWeights`, and the active gym's copy is mirrored to the top level just like
today. No new top-level field, no new gym model, no new sync key.

Definitions:

- `ratio` — the pulley/lever multiplier the user says applies, default `1` when absent.
  v1 accepts `1`, `2`, `4` (and a positive number for a custom ratio if we choose to allow it).
- `offset` — a signed fixed load added before or after the ratio, in the stack's unit. Use it for
  a handle/carriage or a zero that is not a true zero. Default `0`.
- `basis` — `'stack'` (the number on the pin is the load; calibration only converts it) or
  `'effective'` (the machine displays/uses an effective load directly). Default `'stack'`.
- `note` — optional short user note (“handle 2.5 kg”, “serviced 2026-12”).
- `cal` is written only when the user sets it. Absent means **no calibration**: exactly today's
  raw stack behaviour.

Effective load formula for `basis: 'stack'`:

```
effective = (stackLoad + offset) / ratio
```

For `basis: 'effective'`, the number is already the effective load and ratio/offset are display
metadata only; do not apply the formula twice.

This formula is deliberately simple and must be shown in the UI so the user can check it. Do not
add undocumented coefficients.

### 5.2 What is logged

- The set row keeps the raw number the user lifted (`s.w`), as today. Never replace it with an
  effective number.
- The workout/entry keeps a **calibration snapshot** for the exercise, only when a calibration was
  active:

```js
entry.loadCal = { ratio: 2, offset: 0, basis: 'stack', unit: 'kg', version: 1 }
```

`loadCal` is a snapshot, not a reference: changing the machine later must not reinterpret old sets.
A workout without `loadCal` reads as an uncalibrated raw load, exactly as today.

- If the user changes calibration mid-session (unlikely), starts a new session; do not mix bases
  inside one entry.

### 5.3 Stack vs effective display

- In the stack/machine editor: both “Stack” and “Effective” rows, the formula, and a “Not
  calibrated” state. Unknown is not zero.
- On the workout card and history row: the raw stack number stays the primary logged number; the
  effective load is a secondary line, e.g. `60 kg stack · 1:1` or `60 kg stack · 2:1 → 30 kg
  effective`. In the user's unit; no raw `kg` label when the profile uses lb.
- In the exercise chart/records: group by the calibration basis (see 5.4); do not plot a mixed
  series as if one line were comparable.
- On print/watch: raw stack is the logged number; effective is a compact suffix only when
  calibrated.

### 5.4 PR and trend policy

Recommended v1 rule: **PRs and progression compare only within the same basis**.

- Basis key: gym id + exercise id + brand + calibration fingerprint
  (`ratio|offset|basis|version`).
- A PR badge says which place it was set at: “PR · Big Gym” / “PR · Life Fitness”.
- The “all-time” number is not silently the max across incomparable bases. Show:
  - `Best at this gym` (current basis), and
  - `All places` as a list/chooser, not a single merged PR.
- If two gyms have the same calibration fingerprint and the same exercise, they are comparable;
  the key can collapse to the calibration + exercise, not necessarily the gym id.
- Trend/e1RM/chart series: one line per basis, or a place filter (the existing `placesOf`/
  `onlyPlace` chooser). Never draw one trend mixing calibrated and uncalibrated points.
- Volume is physical work; if the user logs raw stack, calibrated effective volume is a display
  choice only, not a silent rewrite. Recommended: keep volume on the logged raw numbers unless the
  user explicitly chooses effective; label it.
- Progression already uses `gymSplitView`; extend it to consider calibration basis when the split
  is off? Recommended: no automatic change for unsplit exercises; only split history by the
  existing per-gym switch. Calibration affects comparisons, not the next weight, unless the user
  turns on per-gym split.

This avoids the two failure modes: fake PRs across 1:1/2:1 machines, and silently lowering a real
PR because a different calibration was chosen.

## 6. Routine/workout/UI

### 6.1 Settings → Your gym

- The gym/edit screen gets a **Calibration** section per exercise that has a stack or a machine
  type. It shows the stack list, ratio, offset, basis, effective preview and “Clear calibration”.
- Calibration belongs to the gym's inventory copy, so switching gyms changes it.
- A “Copy calibration from …” action mirrors the existing “Copy from Home gym” inventory copy.
- No global default ratio; a user may set 2:1 on a specific cable exercise at one gym only.

### 6.2 Exercise config / routine editor

- The exercise's “Per gym” section gains a short calibration summary:
  “Big Gym · 2:1 · 30 kg effective”, with an edit link to Settings → Your gym.
- Do not duplicate the full stack editor inside every routine.
- A split exercise shows its current gym/brand as today; a calibration badge appears only when set.

### 6.3 Workout

- The stack stepper still moves over pin labels, not effective values.
- The card shows the raw stack as the set value and a small effective hint when calibrated.
- The ⋯ menu may offer “Calibrate this machine” (opens Settings/gym editor) in v1.5; not required
  for the first slice.
- A warning on a workout entry whose `loadCal` differs from the current machine calibration:
  “Logged with 2:1; this machine is now 1:1” and a “Keep historical” default. Never rewrite.

### 6.4 History and records

- A history row shows the place/brand and the calibration basis when it differs from the current.
- The “All gyms” filter already exists; add “All calibrations” only if needed later.
- PR labels include the place; the all-time list is not a single number across bases.
- The finish summary's PRs use the same rule.

## 7. Data, migration and compatibility

- No migration: absent `stackWeights[exId].cal` and absent `entry.loadCal` mean raw/uncalibrated.
- `stackWeights` remains one inventory key; adding `cal` is additive and goes through the existing
  gym mirror and sync stamps.
- Old workouts, plans, backups and exports remain readable; unknown `cal`/`loadCal` fields are
  ignored by older clients.
- Plan share/import: plans do not carry local machine calibration; keep it local. Backups and the
  full state export carry `equipProfiles`/`stackWeights` as today, including `cal`.
- CSV import: no calibration fields; imported sets are raw/uncalibrated.
- Workout delete/undo: `loadCal` travels with the entry; deleting a workout does not change the
  machine calibration.
- Per-gym split off: calibration still displays an effective hint, but the history is not split;
  the PR policy still avoids merging bases.
- A deleted gym's workouts keep `w.gym` and `entry.loadCal` by value; `gymView` returns S when the
  gym is gone.

## 8. Coach, MCP, print and watch

- Coach payload: include the calibration basis/effective display for the current exercise, and a
  warning when comparing across bases; do not invent a ratio.
- MCP read tools: expose `stack`, `effective`, `ratio`, `offset`, `basis`, `place` and the
  calibration snapshot; no write tool in this phase (that belongs to MCP write actions P2).
- Print: raw stack, effective suffix, place.
- Watch/Garmin: raw stack/load only; no new calibration UI/protocol. A phase/calibration label is
  not needed on the watch in v1.
- Backup/restore: per-gym inventory already covered; add a test that `cal` survives.

## 9. Conflicts and corner cases

| Case | Required behaviour |
|---|---|
| No calibration | Exactly today's raw behaviour |
| Ratio 1 / offset 0 | Equivalent to uncalibrated display; do not write a noisy `cal` unless the user set it |
| Custom ratio/offset | Validate positive ratio, finite offset, same unit; show formula |
| Negative offset | Allowed only if effective stays ≥ 0; otherwise refuse with the reason |
| Stack labels and effective values | Stepper uses labels; effective is secondary |
| Same brand at two gyms | Comparable by calibration fingerprint; still show the gym |
| Same gym, different brand | New basis; no silent PR merge |
| Calibration changed after logging | `loadCal` snapshot wins; show the difference |
| Calibration changed mid-session | Finish the session; start a new one; do not mix |
| Per-gym split off | Progress/history as today; PR policy still compares bases separately |
| Per-gym split on | Existing `gymSplitView`; add calibration basis where relevant |
| Exercise with no stack (barbell/dumbbell/bodyweight) | No calibration UI; no effective conversion |
| Assisted machine | Effective load semantics differ (assistance, not resistance); do not apply the same formula without a decision |
| Cardio machine | No calibration; speed/incline are already physical |
| Bands | No calibration; band color/resistance is a different model |
| Plate-loaded machine | Calibration may apply to the lever arm; user-entered only, no default |
| Units kg/lb | Store per gym in its unit; convert only for display; formula in the same unit |
| Stack unit differs from profile unit | Existing `stackOf` conversion stays; calibration uses the stack's unit |
| Gym renamed/deleted | Snapshot `w.gym`/`loadCal` keeps meaning; current editor may not find it |
| New gym | Uncalibrated until set; no inherited ratio |
| Copy inventory from another gym | Calibration copies with the stack only when explicitly chosen |
| Workout with multiple entries of same exercise | Each entry's `loadCal` snapshot; no cross-entry merge |
| Undo/redo or session edit | Do not drop `loadCal`; normal sync |
| PR set at old calibration | Show as historical PR for that basis, not current all-time |
| Backup/restore | `cal` and `loadCal` round-trip |
| Plan share | Calibration stays local; plan remains portable |
| Older client | Ignores new fields; raw behaviour |
| Screen reader | Ratio/offset fields labelled; effective preview announced |
| Locale | Calibration strings in all 26 packs |

## 10. Risks

| Risk | Severity | Mitigation |
|---|---|---|
| False precision from a guessed ratio | High | User-entered only; “Not calibrated”; formula visible |
| A wrong calibration creates fake PRs | High | PR basis; no silent rewrite; warnings |
| History changes after calibration edit | High | `loadCal` snapshot; never recompute old sets |
| Duplicating the gym model | High | Reuse `equipProfiles`, `exGym`, `stackWeights`, `w.gym` |
| Assisted/cardio misuse | High | No calibration on those in v1; explicit decision |
| Unit/stack-label confusion | Medium | Keep raw label; display effective in the right unit |
| Per-gym split/PR inconsistency | Medium | One basis helper; tests |
| Export/import loses `cal` | Medium | Backup/full state tests; plans local-only |
| Coach/MCP infer a ratio | Medium | Read-only context; no inference |
| UI overload | Medium | One summary row; detailed editor in Settings |
| Old clients drop fields | Low | Additive; raw fallback |

**Main blocker:** PR policy and what is logged. Do not code until section 12 is answered.

## 11. Acceptance

- A user can set 2:1 and an offset per gym/exercise and see stack + effective.
- A workout logged under calibration stores a snapshot; changing the machine later does not alter
  old sets.
- PRs/trends do not merge incomparable bases; the UI explains the basis.
- Uncalibrated/flat behaviour is unchanged; old backups/plans still load.
- Per-gym split continues to work; calibration is per gym.
- Export/import/backup round-trips `cal`/`loadCal`.
- 26 locales, accessibility, tests, UAT.

## 12. Open decisions

1. **Input model:** ratio + offset (recommended) or measured calibration points/curve? Recommended:
   ratio + offset first; points later.
2. **What is logged:** raw stack + `loadCal` snapshot (recommended) or effective load only?
3. **PR policy:** split by calibration basis and show “best at this place” (recommended), or compare
   effective loads across all calibrated gyms?
4. **All-time display:** remove the single all-time PR and show a per-basis list (recommended), or
   keep a global raw PR with a warning?
5. **Volume:** keep raw logged volume (recommended), or show effective volume when calibrated?
6. **Calibration scope:** per gym + exercise (recommended) or a machine/brand shared across gyms?
7. **Assisted machines:** exclude from calibration in v1 (recommended) or model assistance
   separately?
8. **UI depth:** Settings summary + stack editor (recommended), or a full calibration wizard with
   test sets?
9. **Coach/MCP:** read-only context in this phase (recommended); no calibration writes until the
   write-actions specs are accepted.

Recommended defaults: ratio+offset per gym/exercise; raw logged + snapshot; PRs per basis; no single
all-time merged PR; raw volume; exclude assisted/cardio; Settings summary; read-only Coach/MCP.

## 13. Implementation plan

### Phase 0 — decisions

Answer section 12. No code.

### Phase 1 — pure model (2–3 days)

- New `frontend/src/lib/machine-calibration.js`: parse/validate `cal`, effective formula, basis key,
  snapshot, place label, effective display helpers.
- `stackWeights` read/write helpers; per-gym mirror; tests.
- Add `entry.loadCal` on session build/finish without touching old records.

### Phase 2 — UI (3 days)

- Settings → Your gym calibration editor; stack + effective preview; clear/copy.
- Exercise “Per gym” summary; workout effective hint; warning after recalibration.
- 8–10 strings across 26 locales.

### Phase 3 — history/PR/trends (3 days)

- Basis-aware records, finish PRs, e1RM/chart series and place filter.
- No merged all-time PR; labels say the place.
- Tests for same/different basis, calibration change, old records.

### Phase 4 — surfaces (2 days)

- Backup/full export, print, Coach payload, MCP read fields; plan share remains local.
- Watch raw only; no new protocol.
- Tests: backup, plan import, Coach/MCP, print.

### Phase 5 — UAT (1–2 days)

- Two gyms, 1:1 vs 2:1, same stack label, offset, recalibration, PR/trend, backup, old workout.
- Full frontend/API/MCP suite, build, locale checks.

### Out of scope

Auto-detection, machine database, calibration wizard, assisted/cardio calibration, merged all-time
PRs, MCP/Coach writes.
