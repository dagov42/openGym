# Routine Slot Alternatives — design

Date: 2026-12-11  
Status: product decisions recorded 2026-12-11; ready for implementation planning. No code yet.  
Related: upstream #1548 (exercise alternatives in a routine slot), #1202 (disable an exercise),
#858 (per-set targets), and the existing planned backups (#649, #978, #1003).

## 1. Problem

A routine slot is one fixed exercise. When the machine is busy, a grip is unavailable or the user
wants a different variation today, the plan either has to list several exercises and cancel the
ones not done, or the user has to swap mid-workout and lose the "planned" shape of the routine.

Upstream #1548 asks for a slot with 2–5 alternatives: choose one in the workout, do not show the
others as skipped, and keep progression/history attached to the exercise actually performed.

The fork already has most of the storage and swap mechanics. The missing part is **presentation
and intent**: a first-class "this slot is a choice" state, and a clear way to choose without
pretending the alternatives were separate planned exercises.

## 2. What already exists

`lib/routine-backups.js` already stores, on a routine entry:

```js
{
  id: '0025',
  sets: 4, reps: 8, weight: 80, prog: 'double',
  subs: ['0289', '0047'],          // planned substitutes, max 5
  subCfg: { '0289': { sets: 3, reps: 10 } }, // optional own plan per substitute
  sg: '...'                         // optional superset
}
```

- `cleanBackups` removes self, duplicates, unknown exercises and caps at `MAX_BACKUPS = 5`.
- `subCfg` gives a substitute its own sets/reps/weight/rest/progression; without it the slot's plan
  is carried over by `backupSlotConfig` / `replaceSlotExercise`.
- `BackupsSheet` adds/removes substitutes and edits their own plans.
- The active workout's swap picker lists `subs` first as **Your backups**; the exercise menu offers
  one-tap "Swap to …"; `backupSlotConfig` makes the replaced exercise the first backup so switching
  back is one tap.
- Plan sharing preserves catalogue `subs` (not custom exercises, not `subCfg`); the Coach payload
  preserves `subs` but not `subCfg`.

So the feature is **not a second alternatives engine**. It is an intent flag on the existing
backup set, plus a discoverable choice UI.

## 3. Goals

- Let a routine slot hold a primary exercise and a curated set of alternatives.
- Let the user choose one during a workout without creating skipped entries or changing the routine
  silently.
- Keep history, PRs, progression, units, bands, per-side and warm-ups attached to the chosen
  exercise, never mixed with the primary's.
- Preserve the current backup behaviour for users who do not turn a slot into a choice.
- Survive sync, export/import, plan sharing, print, Coach and older clients without data loss.

## 4. Non-goals

- No new exercise IDs or synthetic "choice" exercise.
- No automatic switching based on gym availability in v1; the user chooses.
- No separate alternatives field beside `subs` in v1; that would duplicate data and sync.
- No forced chooser modal on every workout start in v1.
- No changes to how supersets, circuits, warm-up rows or per-set targets work internally.
- No removal of the existing backups UI or the flat "swap" path.

## 5. Proposed model

### 5.1 The flag

Add one boolean to the routine entry:

```js
{
  id: '0025',
  alt: true,
  subs: ['0289', '0047'],
  subCfg: { ... }
}
```

- `id` remains the primary/default exercise.
- `subs` remains the one and only alternative list; `alt: true` says "this slot is a choice".
- `alt` is absent on all existing routines; their backup behaviour is unchanged.
- `alt` is removed when fewer than one valid alternative remains, so a broken slot cannot claim to
  be a choice with nothing to choose.
- `MAX_BACKUPS` stays 5 unless the product decision changes it. That means primary + up to 5
  alternatives (6 choices) in v1.
- A choice with one alternative is valid; it is still a choice, and the UI says so plainly. The
  upstream "2–5 alternatives" wording is a product decision, not a data rule.

### 5.2 Editor semantics

The existing `BackupsSheet` becomes mode-aware:

- Off (`alt` absent): the current "Backups for …" copy, suggestions and one-tap add.
- On (`alt: true`): the same list under "Alternatives for …"; a switch at the top says "This slot
  is a choice".
- The primary exercise is shown as the default; it cannot be in `subs`.
- Each alternative keeps the existing per-alternative plan (`subCfg`) or follows the slot's plan.
- Turning the switch off keeps the `subs` as ordinary backups; turning it on makes them the choice
  set. The same data, two presentations.
- The routine row shows a small `Choice · N` chip so the choice is visible in Plan/print without
  opening the sheet.

### 5.3 Workout semantics

- A choice slot starts with its primary, exactly as a normal slot.
- The active exercise header/menu shows `Alternatives (N)` / `Choose exercise` when `alt` is set.
- Opening it uses the existing swap picker, not a new sheet. The picker receives the primary and
  the alternatives as its backup rows, plus a `defaultId` so the primary is marked "Default"; the
  current exercise stays the `like` exercise, so search begins on the same muscle and the full
  browser remains below with the existing grouped/flat rules. This needs one additive picker option
  (`defaultId`), not a second chooser sheet.
- Choosing an alternative calls the existing `backupSlotConfig` path: the active slot changes,
  the routine does not, and the replaced exercise becomes available to swap back.
- If sets are already logged, the existing swap confirmation applies.
- The alternatives are never separate workout entries, so they never become "skipped".
- The session logs the chosen exercise id; the finish summary, PRs and progression use that id.
- "Remember my choice" is not in v1: a later session starts from the primary again unless the user
  explicitly changes the routine.

### 5.4 Finish, repeat and update

- Finishing a session never rewrites the routine's primary. The history records what was performed.
- "Update routine" / "Save as routine" remains explicit. If the user chooses to save a session as a
  routine, the chosen exercise may become the primary in that new routine; the original routine is
  not silently changed.
- Repeat today starts from the saved session's chosen exercise for that day's copy, but the source
  routine's primary remains unchanged. The existing session-repeat rules win.

### 5.5 Sharing, Coach and print

- Plan share keeps `alt` and the catalogue `subs`; custom alternatives are dropped as today, and a
  choice with no surviving alternatives is exported as a normal slot.
- Coach payload gains `alt` (and, if cheap, the existing `subs`; `subCfg` remains out of scope, as it
  is today). The Coach treats the primary as the prescription and knows there are alternatives; it
  must not silently prescribe a different primary.
- Print shows the primary plus a compact "or: A, B" line; no separate printed exercise blocks.
- MCP reads the raw routine entries; `alt` travels automatically once routines are exposed. It is
  not a new MCP tool.

## 6. Data flow and compatibility

| Surface | Behaviour |
|---|---|
| `S.routines` | `alt` and `subs` are part of the existing entry; no new top-level state. |
| Sync | Routines sync as today; no new stamped field or migration. An older client may ignore/drop `alt`; primary and `subs` remain. |
| Backup/export | Included automatically with the routine; no new format. |
| Plan share/import | Add `alt` to the routine serializer and cleaner; absent means false; custom subs dropped as today. |
| Coach payload | Add `alt`; do not invent alternatives from names. |
| MCP | Raw state only; no new tool. |
| Print/report | Primary plus alternatives line. |
| Watch/Garmin snapshot | Watch keeps showing the primary; alternative choice is phone-only in v1. Document this. |
| Custom exercises | Allowed locally in `subs`; plan share still drops them. |
| Older app versions | Unknown `alt` is ignored; worst case the slot behaves as ordinary backups. Do not repurpose existing fields. |

## 7. Conflicts with existing features

| Existing feature | Conflict | Resolution |
|---|---|---|
| Planned backups (`subs`, `subCfg`) | Same data, different intent | Reuse the list; `alt` only changes presentation and the workout chooser. Existing `subs` without `alt` keep today's backup behaviour. |
| Swap picker (`like`, `backups`) | Picker hides the current exercise; a choice needs the primary visible | Add an additive `defaultId` and include the primary as the Default row; do not build a second picker. |
| One-tap "Swap to …" menu | Uses `subs` and treats the replaced exercise as a backup | Keep the same `backupSlotConfig` path; for a choice, the primary joins the list so switching back is one tap. |
| Supersets/circuits (`sg`) | An alternative must stay in the group, but `subCfg` must not own group metadata | The slot owns `sg`; `subCfg` keeps excluding `sg`, `sgName`, `sgRest`, `sgGap`, `sgCircuit`. |
| Warm-up rows / ramp | Fixed warm-up weights belong to the old machine | Existing swap rules apply; own alternative warm-ups win; test the fixed-weight case. |
| Per-set targets, tempo, bands, units | Settings belong to the exercise actually performed | Chosen exercise's own history/config wins; never transfer a different exercise's weight/PR. |
| Plan share/import | `subs` are exported, `subCfg` is not; custom exercises are dropped | Export `alt` only with at least one valid catalogue alternative; import normalises; no new format version. |
| Coach payload | It preserves `subs` but not `alt`/`subCfg` | Add `alt`; keep primary as the prescription; do not derive alternatives. |
| Watch/Garmin snapshot | No alternative chooser protocol | Watch shows the primary in v1; phone choice only. Document the limitation. |
| Older clients/sync | Unknown `alt` may be ignored or dropped | Additive flag; primary and `subs` survive; no migration; test round-trip with the current client. |
| Routine update / repeat | A chosen alternative could accidentally become the primary | Never rewrite automatically; "Save as routine" remains explicit; repeat semantics use the chosen id only for that session copy. |

## 8. Corner cases

| Case | Required behaviour |
|---|---|
| `alt` with no valid `subs` | Remove `alt`; slot is a normal exercise |
| One alternative | Valid choice; primary + one alternative; UI says "1 alternative" |
| More than 5 alternatives | Keep first 5 from the editor; clean on load |
| Primary is also in `subs` | Remove the primary from the list |
| Duplicate alternatives | Deduplicate |
| Deleted/merged alternative | Drop it; if none remain, clear `alt` |
| Custom alternative | Kept locally; dropped from shared plan/Coach as today |
| Alternative unavailable at this gym | Show its gym state; do not auto-select |
| All alternatives unavailable | Primary remains; chooser shows the alternatives with their state |
| Alternative has no own `subCfg` | It takes the slot's plan via the existing backup path |
| Alternative has its own plan | Sets/reps/weight/rest/progression come from `subCfg` |
| Different mode (`time`, `cardio`, `reps`) | Allowed only with a valid own plan; editor warns; never carry an incompatible plan silently |
| Per-side or per-hand units | Chosen exercise's history/config wins; no weight transfer from a different exercise |
| Bands/dumbbells/bar type | Chosen exercise's own equipment; no forced carry-over |
| Slot in a superset | Primary and alternatives stay in the same `sg`; `subCfg` cannot own `sg` |
| Slot in a circuit/AMRAP/EMOM | Alternative keeps the group timing; if its mode is incompatible, show a warning and keep the slot's group |
| Warm-up rows | Slot warm-up rows carry; a fixed weight is dropped/mapped as a normal swap; own `subCfg` warm-ups win |
| Choice after sets logged | Existing swap confirmation; no loss of logged sets without confirmation |
| Switching back to primary | Primary returns with its history/plan; the alternative remains in the set |
| Finish session | History records the chosen id; routine primary unchanged |
| Update routine / save as routine | Explicit user action only; never silently rewrite the primary |
| Repeat today | Chosen id may be used for the repeated session; source routine unchanged |
| Sync while a session is active | Active session keeps its snapshot; routine changes do not overwrite the chosen exercise |
| Sync conflict | Existing merge rules; `alt` and `subs` travel together |
| Plan share with custom alternatives | Drop custom, keep catalogue; if none, export normal slot |
| Older plan without `alt` | Normal slot/backups; no migration |
| Coach proposes a plan | It may carry `alt` and catalogue `subs`; it must not drop the primary silently |
| Print | Show primary and "or" alternatives; no skipped rows |
| Watch | Shows primary only in v1; no new watch protocol |
| Screen reader | Choice chip and chooser named; `aria-expanded`/dialog semantics as existing swap |
| Empty search in chooser | All alternatives and primary visible; no empty dead end |
| Grouped picker in chooser | `backups`/`like` keeps the flat list, as the picker already does |
| User removes an alternative while the workout is active | Active session already chosen is unaffected; next workout sees the new list |
| User deletes the primary exercise from the catalogue | Existing exercise cleanup runs; alternatives may become the only valid choice; `alt` stays only if a valid primary + alternative remain |

## 9. Risks and blockers

| Risk | Severity | Mitigation |
|---|---|---|
| Duplicating backups with a new `alts` field | High | Reuse `subs` + `alt`; one source of truth |
| Users do not discover the choice | High | Visible `Choice · N` row chip and `Alternatives (N)` in the active exercise menu |
| A forced chooser adds friction | Medium | On-demand chooser in v1; no modal at workout start |
| Old clients drop `alt` | Medium | Data is additive; primary/subs still work; document compatibility |
| Plan sharing loses `alt` | Medium | Serializer/cleaner round-trip tests; absent means false |
| Coach ignores alternatives | Medium | Add `alt` to payload; primary remains the prescription |
| Progression/PR mixed across exercises | High | Chosen id owns history; never transfer weight/PRs; existing backupSlotConfig path |
| Superset/circuit timing breaks | High | Keep `sg` on the slot; test group swap and circuit |
| Warm-up weight belongs to old machine | High | Existing swap drops fixed warm-up weights; test alternatives |
| The editor's backup UI becomes ambiguous | Medium | Mode-aware labels and a switch; help line explains both |
| Custom alternatives in shared plans | Low | Existing policy: catalogue only; no change |
| Print/watch inconsistency | Low | Explicit v1 scope: print line, watch primary-only |
| Large `subs` from hostile data | Low | Existing `cleanBackups` cap and dedupe |
| Translation load | Medium | 5–7 new source strings; all 26 packs before merge |

**Main blocker resolved:** the product decisions are recorded in section 11 (reuse `subs`, on-demand
chooser, session-only choice). The remaining risk is implementation and compatibility, not scope.

## 10. Acceptance

Pure/model:

- `alt` normalisation: no valid subs removes it; max 5; self/duplicates/deleted removed.
- `withBackups` / `alt` round-trip through plan share, backup, sync merge.
- `backupSlotConfig` still works with `alt`; own `subCfg` wins; swapping back restores primary.
- Plan share keeps catalogue alternatives, drops custom, normal slot when none.
- Coach payload includes `alt` and `subs`; no `subCfg` leak.

UI/model:

- Editor: switch off/on, add/remove, own plan, primary cannot be an alternative, count chip.
- Routine row: `Choice · N` chip; normal row unchanged.
- Workout: chooser from header/menu, primary marked default, alternatives first, flat picker, no
  skipped entries, confirmation after logged sets, swap back.
- Finish: chosen id in history; routine primary unchanged.
- Print and plan preview show the primary plus alternatives.

Manual:

- Phone: busy-machine scenario, choose alternative, log a set, switch back, finish.
- Superset with an alternative chosen; circuit slot.
- Warm-up rows and own alternative plan.
- Sync between two devices; plan share; older plan import.

## 11. Decisions

Recorded with the product owner on 2026-12-11:

1. **Storage:** reuse `subs` + `subCfg` and add an `alt` flag. No parallel `alts` field.
2. **Count:** primary plus **1–5 alternatives**. One alternative is a valid choice; the existing
   `MAX_BACKUPS = 5` cap stays.
3. **Choice UI:** on-demand `Alternatives (N)` / `Choose` in the active exercise. No forced chooser
   at session start.
4. **Persistence:** the choice lives only in the current session; the next session starts from the
   primary again.
5. **Mixed modes:** an alternative may have a different mode (reps/time/cardio) only with its own
   `subCfg`; otherwise the editor warns/blocks the save.
6. **Routine primary:** never rewritten automatically. "Use this as the primary" is not part of v1.
7. **Labels:** mode-aware. With `alt` the editor says "Alternatives"; without it the existing
   "Backups" wording stays.

These decisions remove the blockers in section 9. The remaining work is implementation and normal
review.

## 12. Implementation plan

### Phase 0 — decision gate (closed)

Section 11 records the decisions. Phase 1 can start; no second storage model or forced chooser is
in scope.

### Phase 1 — pure model (2–3 days)

- `frontend/src/lib/routine-backups.js`:
  - `isChoiceSlot(slot)`;
  - `withChoice(slot, on)`, `normalizeChoice(slot, known)`; clear `alt` when no valid sub;
  - keep `cleanBackups`, `cleanBackupConfigs`, `withBackups`, `backupSlotConfig`;
  - cap 5, self/duplicate/deleted rules.
- `frontend/src/lib/plan-share.js`: serialize/clean `alt`; absent false; custom subs policy.
- `api/coach/core/payload.js`: `alt` and catalogue `subs`.
- Tests: `routine-backups.test.js`, plan-share/backup round-trip, payload parity.

### Phase 2 — routine editor (3–4 days)

- `sheets.jsx` `BackupsSheet`: mode switch, copy, add/remove, own plan; reuse `exConfigSheet`.
- `views/RoutineEdit.jsx`: pass `alt` into save/clean; row chip; open the sheet from the exercise
  config and from the row menu.
- Strings and all 26 locale packs (5–7 keys).
- Tests: `sheets.backups.test.jsx` additions, `RoutineEdit` tests, row chip.

### Phase 3 — workout chooser (3–4 days)

- `Workout.jsx`/`FocusView.jsx`: `Alternatives (N)` chip/menu item when `alt`; open existing swap
  picker with the primary and `subs` as backup rows and a `defaultId`; keep flat picker.
- `sheets.jsx` `ExercisePicker`: additive `defaultId`/choice label; the primary row is marked
  Default, other rows keep their normal add/swap behaviour.
- `sheets.jsx` `swapActiveWorkoutExercise`/`swapActiveWorkoutToBackup`: use `backupSlotConfig`; no
  skipped rows; undo/swap-back; logged-set confirmation.
- Tests: `Workout.test.jsx`, `sheets.swap.test.jsx`, `sheets.backups.test.jsx`, `FocusView`.
- Device UAT: choose, log, switch back, finish; superset; circuit.

### Phase 4 — surfaces (2 days)

- Print/report "or" line; plan share; Coach payload; watch snapshot documented primary-only.
- Sync/backup compatibility tests; older plan import.
- Tests: plan-share, payload, print, sync merge.

### Phase 5 — rollout (1 day)

- Data-driven opt-in only: existing slots are unchanged until the user turns on "This slot is a
  choice". No global feature flag needed.
- Ship behind normal tests; no new `S` top-level key.
- Add changelog/roadmap/spec; run full frontend, API/MCP, build, device UAT.

### Test matrix

- `routine-backups.test.js`, `sheets.backups.test.jsx`.
- `sheets.swap.test.jsx`, `sheets.swap-same-muscle.test.jsx`, `sheets.swap-routine.test.jsx`.
- `Workout.test.jsx`/`FocusView` swap/backups; `RoutineEdit.replace`, `RoutineEdit.add-top`.
- `plan-share`, `sync-merge`, backup/import, Coach payload, print.
- `check-locales` and full frontend suite; API/MCP; build; device UAT.

### Out of scope for v1

- Automatic selection by gym availability.
- Remembering the last alternative.
- Per-alternative PR comparisons.
- Watch/Garmin alternative chooser.
- A new alternatives field or migration.
- Social/shared alternative libraries.
