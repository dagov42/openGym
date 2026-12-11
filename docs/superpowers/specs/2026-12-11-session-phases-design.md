# Session Phases — design

Date: 2026-12-11  
Status: proposal for product/engineering review. No implementation until the decisions in section 12
are answered.  
Related: upstream #57 (mobility / work / accessory / cooldown), #610 (the larger workout-phases
patch), #1005 (separate warm-up/cooldown routines), and the existing guided warm-up (#706).

## 1. Problem

A workout today has two levels:

- per-exercise **warm-up sets** (`phase: 'warmup'` on the set row) and **work sets**;
- an optional **guided warm-up** block before the routine's exercises.

It has no session-level structure for whole exercises: mobility, main work, accessory work and
cooldown all sit in one flat `routine.ex` list. A user who wants a mobility block, an accessory
block or a cooldown either puts those exercises in the routine and accepts that they look like
ordinary work, or keeps them outside the plan.

#57 proposes ordered phases of whole exercises. #610 goes further with custom phases, colours,
reordering, skip/resume and a per-phase “counts as training work” switch.

This spec deliberately separates the **minimum useful phase model** from the full #610 patch. The
full patch is large and conflicts with current work; it should not be merged wholesale.

## 2. What the fork actually has

Verified in this checkout:

- `set.phase` is `'warmup'` or `'work'` (plus legacy `warmup: true`); `isWarmupRow`, `phaseForSet`
  and the metrics already rely on it.
- A routine can carry a `warmup` object for the **guided warm-up** (`warmup.steps`), separate from
  working exercises.
- `routine.ex` is a flat list; supersets/circuits are represented by `sg`/`sgCircuit`.
- There is **no `routine.phases` field in the current fork**, despite #57's statement that routines
  can already carry one. Plan share/import currently do not round-trip phases.
- The workout/session data stores entries and set rows; no entry-level phase vocabulary exists.
- History, stats, fatigue, PR and progression helpers all read the set-level `phase`.

So the first implementation task is a real data-model addition, not just a UI change.

## 3. Goals

- Let a routine opt into ordered phases of whole exercises.
- Keep existing flat routines byte-for-byte unchanged in behaviour.
- Let the workout show phase boundaries, progress and skip/resume for the current session.
- Keep logged sets and history immutable; old workouts keep meaning `work`.
- Make phase semantics explicit: which phases count for volume, PRs, progression and fatigue.
- Keep supersets, circuits, warm-up ramps, focus/cards/list, plan sharing, Coach and print coherent.
- Ship behind an opt-in routine field; no global feature flag and no new top-level state.

## 4. Non-goals

- No automatic mobility/cooldown suggestions in v1.
- No arbitrary custom phase types in the first slice; fixed phase kinds are enough to validate.
- No drag-and-drop reordering of individual sets across phases.
- No phase editing of historical workouts (only the current session's skip/resume).
- No new watch/Garmin phase UI in v1; the watch shows the primary exercise and phase label only if
  the existing snapshot already carries it.
- No migration of old workouts to new phase ids; absent means `work`.
- No merging of the set-level `phase` and the new exercise/session phase.

## 5. Proposed model

### 5.1 Routine fields

Add an optional ordered `phases` list to a routine:

```js
{
  id: 'r1',
  name: 'Push',
  phases: [
    { id: 'mobility', kind: 'mobility', name: 'Mobility', training: false },
    { id: 'work', kind: 'work', name: 'Work', training: true },
    { id: 'accessory', kind: 'accessory', name: 'Accessory', training: true },
    { id: 'cooldown', kind: 'cooldown', name: 'Cooldown', training: false }
  ],
  ex: [
    { id: '1365', phase: 'mobility', sets: 1, ... },
    { id: '0025', phase: 'work', sets: 4, ... },
    { id: '0289', phase: 'accessory', sets: 3, ... }
  ]
}
```

- `phases` absent or empty means a flat routine. No UI, no metrics change.
- `phase` on a routine entry is an exercise-level phase id; it is **not** the set-level
  `phase: 'warmup'|'work'` field. The two live on different objects.
- Every entry without a phase reads as `work`; old routines keep working unchanged.
- The default phase list is fixed: mobility, work, accessory, cooldown. `work` is mandatory; the
  optional ones can be omitted. v1 supports a curated list, not arbitrary user-created kinds.
- A phase can have a `training` boolean. Defaults: work and accessory true; mobility and cooldown
  false. The values are stored explicitly so later defaults do not rewrite old plans silently.
- `phases` order is the session order; entries are grouped by phase, preserving their order inside
  each phase.
- Supersets/circuits keep their `sg`/`sgCircuit` within one phase. A phase boundary cannot split a
  superset in v1.

### 5.2 Phase names and colours

v1 uses fixed localized names from the phase kind; no arbitrary rename or colour picker:

- Mobility, Work, Accessory, Cooldown.
- A colour token per kind (neutral/blue/green/purple) is presentation only.
- #610's custom names/colours/reorder are a later phase.

### 5.3 Workout fields

- Building a session copies the routine's phase definitions and each entry's phase onto the active
  entries (`phase` + a snapshot of the phase name/training flag).
- A session created from a flat routine has no phase fields. It renders exactly as today.
- `phase` on a workout entry is separate from `set.phase`; no consumer of set-level warm-up may
  start treating the entry phase as a warm-up.
- History stores the entry phase as it was at logging time. A legacy workout without one reads as
  `work`.
- Skip/resume is session-only: skipping the rest of a phase marks its remaining entries skipped for
  this session, keeps logged sets, and does not count as completing work or failing progression.

### 5.4 Metrics

Recommended defaults (product decision in section 12):

| Phase | Volume | PR / 1RM | Progression | Fatigue |
|---|---|---|---|---|
| Work | yes | yes | yes | yes |
| Accessory | yes | optional | optional | yes |
| Mobility | no | no | no | optional |
| Cooldown | no | no | no | optional |

The existing set-level warm-up remains excluded from PR/progression as today. A phase's `training`
flag controls whether its completed work feeds volume/fatigue; PR/progression still need a separate
decision for accessory.

Do not change old workouts because a routine later flips a phase's `training` flag: the flag is
snapshotted in the session and history.

## 6. Routine editor

- A routine with no `phases` shows a single “Use session phases” switch in the routine editor.
- Turning it on creates the default list and assigns every existing exercise to `work`.
- Turning it off removes the phase list but keeps exercises and their numbers; the routine returns
  to flat behaviour. It does not delete any exercise.
- With phases on:
  - ordered phase headers with a count;
  - add/remove optional phases (work mandatory);
  - move a phase up/down (v1; no free drag);
  - assign/move an exercise to a phase;
  - a compact phase chip on each exercise row;
  - collapse/expand a phase (presentation, not data).
- Per-exercise warm-up ramp rows stay; they are hidden for mobility/cooldown (or shown only when
  explicitly configured), because they are prep sets for a working exercise.
- Supersets must stay inside one phase. Moving a superset member across a phase boundary is refused
  with an explanation rather than silently breaking the group.
- Removing a phase moves its exercises to `work` (or asks where), never deletes them.

## 7. Workout UI

- If a session has no phases: exactly the current UI.
- With phases:
  - a phase divider with name, count and session progress;
  - exercises grouped in phase order;
  - current exercise highlights its phase;
  - skip/resume the remaining work of a phase (confirmation if sets are logged);
  - phase completion is derived from the entries; skipped work is not “done”;
  - no separate set rows for a phase.
- Cards, List, Compact and Focus must agree on order and completion. A phase is not a superset.
- The existing warm-up block (guided warm-up) stays before the first phase; it is not a phase.
- Rest timer/auto-next cross phase boundaries only after the current phase's unfinished work;
  skipped phases are passed over.

## 8. History, stats, Coach and sharing

| Surface | Behaviour |
|---|---|
| History | entry phase stored at logging; missing = work; old records unchanged |
| Stats/volume | respect phase `training` and the phase snapshot, not the routine's current settings |
| PR/1RM/progression | work always; accessory per decision; mobility/cooldown never |
| Fatigue/recovery | phase `training` flag; default mobility/cooldown off |
| Goals/challenges | exclude non-training phases; existing set-level warm-up rules stay |
| Plan share/import | round-trip `phases` and entry phase; absent = flat; unknown phase ids drop to work |
| Coach payload | include phase definitions and entry phase; Coach may plan phases but must preserve work |
| MCP | raw state plus phase fields; no new tool required |
| Print/PDF | phase headings and exercises; no skipped rows |
| Watch/Garmin | primary exercise and phase label if the snapshot supports it; no new protocol |
| Routine copy/merge | copy phases and entry assignment; stale phase ids normalize to work |
| Older clients | ignore unknown `phases`/entry `phase`; flat behaviour remains |

## 9. Conflicts and compatibility

| Conflict | Resolution |
|---|---|
| Set-level `phase` already means warmup/work | Use a separate **entry** phase and a routine `phases` list; never overload set `phase` |
| #57 says routines already carry `phases` | Not true in this checkout; treat as a new model and do not assume plan round-trip |
| #610 is a large patch with custom phases/colours/drag | Use it as a reference, not a wholesale merge; v1 fixed kinds, ordered list, skip/resume |
| Guided warm-up | Orthogonal; stays before the first phase, never becomes a phase |
| Supersets/circuits | Must stay within one phase; moving across is refused |
| Per-exercise warm-up ramps | Stay; hide for phases that are not training work unless explicitly configured |
| Flat routines | No phases field; every UI/metric path behaves as today |
| History edit | Does not invent phases for old workouts; entry phase snapshot only |
| Plan share/Coach | Add fields compatibly; absent/unknown means work |
| Watch | No phase protocol in v1; primary-only |
| Existing set-level metrics | Keep `phaseForSet` unchanged; new phase logic is layered above it |

## 10. Corner cases

| Case | Required behaviour |
|---|---|
| Routine has no phases | Flat UI and metrics, exactly today |
| Phase list empty / all optional removed | Fall back to flat; work entries remain |
| Entry has no phase | Work |
| Entry references a removed phase | Work, with a one-time editor warning |
| Phase contains no exercises | Show empty in editor; hide from workout, or show completed empty; decide |
| Work phase removed | Cannot remove it; at least one work phase |
| Duplicate phase ids/kinds | Normalize; work mandatory |
| Superset spans phases | Refuse the move; editor explains |
| Circuit/AMRAP/EMOM in one phase | Keep group timing; do not split across phases |
| Guided warm-up exists | Runs before phases; not counted as a phase |
| Per-exercise warm-up in mobility | No ramp rows by default; own explicit warm-up can remain |
| All exercises in a phase skipped | Phase skipped; no failed progression; logged sets stay |
| Skip a phase with logged sets | Confirm; keep logged sets; remaining entries skipped |
| Resume a skipped phase | Restore remaining entries; completed sets stay completed |
| Finish while a phase is skipped | History records phase as skipped; no completion credit |
| Repeat today | Preserve phases in the copied session; choice/skip state session-only |
| Update routine from session | Explicit user action; do not silently rewrite flat/phased shape |
| Sync while active | Active session keeps its phase snapshot; routine sync does not rewrite it |
| Plan from an older app | No phases; flat |
| Plan with unknown phase | Drop to work; keep exercise |
| Custom exercise phase | Fine; same rules |
| Cardio in mobility/cooldown | Allowed but training flag off; no volume credit |
| Per-side/timed set in non-work phase | Logged and shown; excluded from PR/volume per phase |
| Phase collapsed | Presentation state only; completion still computed |
| Drag/reorder not in v1 | Use move-up/down buttons; no free drag |
| Screen reader | Phase header and grouped list named; skip/resume labelled |
| Locales | 5–8 phase strings in all 26 packs |
| Older clients | Ignore phases; flat |

## 11. Risks and blockers

| Risk | Severity | Mitigation |
|---|---|---|
| Overloading the existing set `phase` | High | Separate entry phase and routine phases |
| Volume/PR semantics change silently | High | Snapshot phase `training`; tests; no historical rewrite |
| Supersets/circuits break at phase boundaries | High | Refuse cross-phase moves; keep group fields |
| Coach/plan share lose phases | High | Serializer/cleaner round-trip tests |
| Large #610 patch conflicts | High | Do not merge wholesale; small vertical slices |
| UI duplication across Cards/List/Focus | Medium | One phase model/helper; shared selectors |
| Existing guided warm-up confusion | Medium | Keep it separate; explicit labels |
| Old clients strip new fields | Medium | Additive fields; flat fallback |
| Translation load | Medium | 5–8 strings ×26 before merge |
| Watch/print divergence | Low | Primary/phase label only; document |
| Custom phases/colours scope creep | Medium | Fixed kinds v1; #610 later |

**Main blocker:** phase semantics and metric rules. Do not code until those are decided.

## 12. Open decisions

1. **Phase list:** fixed four kinds with optional inclusion and ordering (recommended v1), or
   arbitrary custom names/colours from #610 immediately?
2. **Accessory metrics:** count accessory as full training work (recommended), or exclude it from
   PR/progression but keep volume/fatigue?
3. **Mobility/cooldown:** excluded from volume/PR/progression (recommended) but visible in history
   and optional fatigue; confirm.
4. **Skip behaviour:** skip/resume the remaining phase work (recommended), or only collapse it in
   the UI without a session skip?
5. **Editor scope:** phase add/remove + move up/down + assign exercise (recommended), or require
   drag-and-drop and custom colours in the first merge?
6. **Warm-up ramp in non-work phases:** hide by default (recommended) or keep it?
7. **Print/watch:** phase headings in print and a phase label on the watch (recommended), or
   primary-only until later?

Recommended defaults: fixed four phases; accessory training work; mobility/cooldown excluded;
session skip/resume; no drag/custom colours v1; hide ramps in non-work phases; phase headings in
print, phase label on watch.

## 13. Implementation plan

### Phase 0 — decisions

Answer section 12. No code before phase semantics are agreed.

### Phase 1 — pure model (3–4 days)

- New `frontend/src/lib/session-phases.js`:
  - `PHASE_KINDS`, default phase list;
  - `normalizePhases(routine)`, `phaseOf(entry)`, `isTrainingPhase`;
  - `groupEntriesByPhase(entries)`, `phaseProgress`, `skipPhase` helpers;
  - stale phase id → work; superset/circuit boundary validation.
- `lib/session-start.js`: copy phase definitions and entry phase into the active session.
- Tests: pure phase model, metrics boundaries, old flat routine, stale ids.

### Phase 2 — routine editor (3–4 days)

- `RoutineEdit.jsx`: “Use session phases” toggle, default list, phase headers, add/remove optional
  phases, move up/down, assign exercise, chip; keep flat layout unchanged.
- `ExConfig`/routine menu: phase assignment without touching set-level warm-up.
- Strings and all 26 locale packs.
- Tests: flat unchanged, opt-in, remove phase, superset boundary, persistence.

### Phase 3 — workout UI (3–4 days)

- `Workout.jsx`/`FocusView.jsx`: phase dividers, grouped order, current phase, skip/resume.
- Cards/List/Compact/Focus agreement; rest auto-next across phases.
- Tests: no-phases path, phase rendering, skip/resume, logged sets, finish.

### Phase 4 — metrics and surfaces (3 days)

- `history.js`/`finish-workout.js`/`stats`/`muscles`/recovery: phase `training` and PR/progression rules.
- `plan-share.js`, `api/coach/core/payload.js`, print, MCP raw state, watch primary label.
- Sync/backup compatibility; old plans/workouts.
- Tests: volume/PR/fatigue, plan round-trip, Coach payload, print, history/backfill.

### Phase 5 — rollout

- Data-driven opt-in per routine; no global flag.
- Full frontend/API/MCP suite, build, device UAT (mobility/work/accessory/cooldown, skip/resume,
  superset, circuit, old flat routine).
- Update changelog/roadmap/spec.

### Test matrix

- `session-phases.test.js`.
- `RoutineEdit` tests, `Workout.test.jsx`, `FocusView` tests.
- `history.test.js`, `finish-workout.test.js`, `stats`, `muscles`, `recovery`.
- `plan-share.test.js`, Coach payload, print, sync/backup.
- Full frontend, API/MCP, build, locale checks.

### Out of scope for v1

- Arbitrary custom phase names/colours/drag ordering (#610).
- Automatic mobility/cooldown suggestions.
- Phase editing of historical workouts.
- A new watch/Garmin phase protocol.
- Merging #610 wholesale.
