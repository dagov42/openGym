## 2026-12-17 — Finish comparison and one-bell volume (#2095, #2097, #2099)

- Finish summary Last follows the "This routine" setting, falling back to any workout only when
  "Any workout" is selected.
- A bodyweight Linear session that adds a set at the top of the range reads as a step up, not
  lighter, when the reps per set reset.
- A dumbbell-assisted Bulgarian split squat counts as one dumbbell for volume, at both the
  per-bell and set row level.
- Tests: finish-compare and dumbbells suites.

## 2026-12-18 — Saved workout energy, units and the energy chart

- Every new workout now carries a saved `energy` snapshot: estimated active kcal, its basis/source,
  method, and the body weight + weight source used. Live kcal no longer counts a paused workout;
  Coach's running-session minutes follow the same elapsed-time rule.
- Finish, workout detail, Health export and the live kcal tile read the snapshot. Finish gets an
  Active energy tile with an estimate note and a fallback-weight hint; Health never writes total
  energy as active energy.
- Old workouts are backfilled once after boot with only `_f.energy` stamped, so an older client's
  real edits still win their fields and the snapshot survives a merge. Editing sets/cardio/RPE or
  duration re-estimates with the saved body weight; correcting the workout's own `bw` uses the new
  value; manual/measured snapshots are never replaced.
- New Energy unit setting (`kcal`/`kJ`) is display-only and syncs like other settings. kJ is not
  added to Health or any stored value; adding it means no weight conversion.
- Stats gains an Energy per workout chart after Body weight: one point per stored workout, missing
  snapshots are gaps, coverage shows with-energy/total, and delta compares the last two points.
- Extracted workout/session classification into `workout-type.js`, breaking the active-energy ↔
  Health import cycle. Backfill, estimator, energy units/stats and Health saved-energy paths have
  dedicated tests; the full frontend suite passes.

## 2026-12-17 — Typo checks, copied hold sides and best-set ranking (#2096, #2101, #2102, #2105)

- Typo warnings read only completed history rows for the historical best, and compare the same
  numbered set even when an earlier row was unchecked.
- Copy as text names the completed side of a timed hold, with a dash for the undone side.
- The Cards Best set reference ranks a per-side set by its completed reps, not the unchecked
  draft on the other side.
- Tests: typo-check, history, workout-text and exercise-history suites.

## 2026-12-17 — Adjust start time of a running workout (#2117)

- The workout menu now has Adjust start time under Pause. It moves the start to any second up
  to now, the running pause or the first ticked set, and Start now resets the clock to 0:00.
- Uses the app's TimeOfDayWheel, shows what the clock will read, keeps later pauses and drops or
  cuts earlier ones. The rest timer, holds, set times and saved length follow the workout clock.
- Tests: `DurationWheel.test.jsx`, `workout-pause.test.js`, `Workout.test.jsx`.

## 2026-12-17 — Phone Coach on private-use names (#2079, #2080)

- Phone Coach allows plain `http://` to `.internal` and `.home.arpa` names, alongside `.local`
  and the private IP ranges. Public `http://` stays refused.
- Tests: API URL checks and the frontend Coach cleartext suite. Docs note that iOS still refuses
  those suffixes through ATS, so use the IP or a `.local` name there.

## 2026-12-17 — Triple progression pair wording (#2107, #2113)

- At the heaviest owned dumbbells, triple progression logged as Total in both bells now calls it
  the heaviest pair (with the weight of each bell), not one dumbbell.
- Also take the upstream hold guard before a triple cycle raises the load, so the top of the rack
  reaches that hold line in the fork too.
- Tests: `dumbbell-inventory.test.js`; locale packs and the pt-BR fingerprint pass.

## 2026-12-17 — Linear rep range (#2119)

- Exercise settings under linear progression keep an existing lower rep bound: saving a `3 x 6-8`
  slot no longer drops it to `3 x 8` and makes the next session hold with "Plan changed".
- Test: `sheets.config-linear-range.test.jsx`.

## 2026-12-16 — Plate line exact per-side target

- When plates cannot make the target, the line shows the exact per-side weight beside the plate
  stack, so 59.5 kg and 60 kg are no longer both shown as 25 per side. Single-stack shortfalls stay
  labelled; per-side shortfalls are the difference between the target and the plates.

## 2026-12-16 — Extra sets, Slice 2

- Work-lens readers use workState(): Stats volume/work sets/muscles, exercise progress and
  history charts, PR/set records, exercise goals, work-based challenges and Coach muscle context.
- Workouts, week streaks, recent sessions and routine/plan readers keep reading S.workouts only.
- Tests cover extra-only histories in each work reader and prove session counts stay unchanged.

## 2026-12-16 — Extra sets, Slice 1

- Added S.extraLogs, validation and the Extra sets sheet: log/edit/delete a few sets outside a
  workout, with date, optional time/note, reps, timed holds, per-side rows and custom exercises.
- History, day view, exercise detail/history and Home link; backup preview counts; recovery
- Extra sets editor: the set rows now use labelled weight/reps fields with normal widths; per-side
  rows wrap as L/R groups instead of squeezing every number into a 1ch box.
- Extra sets editor: each set now uses the workout's -/+ steppers and done check; new rows must be
  confirmed before saving. Per-side sets show a check for each side.
- Removed the per-side toggle from the extra-set editor: it made one set look like two rows. A
  unilateral exercise still shows L/R automatically; normal exercises stay one row per set.
  consumes the blocks through the existing fatigue model.
- Sync/stamps parity, tombstones, backup round-trip, locale packs and isolation/recovery tests.

## 2026-12-16 — Lock Screen rest sound (#1832)

- RestTone files in Library/Sounds use noFileProtection, including existing files and user sound
  copies, so the notification daemon can read them while the phone is locked.

## 2026-12-16 — Watch rest screen edge padding (#1584)

- Back button gets leading padding inside the top safe area; RIR chips get horizontal padding from
  the rounded display edge.

## 2026-12-16 — Watch effort after timed sets (#1582)

- WatchCore Effort.canRate excludes cardio, timed holds and warm-up rows; the Watch store uses it.
- XCTest covers timed, cardio, working reps and warm-up sets.

## 2026-12-16 — Kept changes can be added back (#1730)

- Settings → Changes kept now offers Add them, merging the kept workouts into the signed-in
  profile and removing the stash once the push lands.

## 2026-12-16 — Advent door click fallback (#1653)

- BigDoor opens from click when pointer events are not the input, and in reduced-motion mode,
  guarded against double opening.

## 2026-12-16 — Pause and hold labels (#2042)

- Tempo bottom pause and hold timer get context-specific keys; Pause buttons and the Hold weight
  goal keep their own keys.
- Translations were derived from the existing `Pause at the bottom (s)` and `{0}: hold time` packs.

## 2026-12-16 — Superset rest retargeting (#2021)

- A paused/longer round rest survives the partner transition; useUI retargets its owner and Android
  notification title/cues.
- Workout tracks only newly started rests for hold/set backdating.
- Tests: retargeted paused rest and superset navigation.

## 2026-12-16 — Voice pitch and weekday world (#2042)

- Pitch slider uses −/+ so the shared Lower key no longer reads as the lowering phase.
- Recovery hint formats a weekday with Intl for its locale instead of the heading-style key.

## 2026-12-16 — More label contexts (#2042)

- Menu/heading More uses a separate key from the Less/More intensity legend.
- Finnish legend uses Enemmän; menu uses Lisää.

## 2026-12-16 — Date picker month names (#2042)

- Date picker uses Intl month names for the month grid and title instead of the shared `May` key.
- Tests: DateField suite.

## 2026-12-16 — Quick exercise reorder (#1957)

- Move up/down are in the exercise menu's first section during a workout.
- Pairing and superset actions stay under More.

## 2026-12-16 — Sentence case labels (#2042)

- Muscle, equipment and community exercise labels stop title-casing every word.
- Shared-item card lines normalise labels with sentenceCase.

## 2026-12-16 — Device-local integrations note (#2037)

- Integrations page explains which settings live on this device only.
- Locale packs carry the new note.

## 2026-12-16 — Count plurals (#2042)

- Counts of sets, sessions and days go through tnf so their plural form reads the number, not a
  preformatted string.
- Tests: existing plural suite and component screens.

## 2026-12-16 — Mixed-weight finish label (#1964)

- Next time compares reps only against sets at the top weight, so back-off reps do not cause a
  false down label; equal weight with higher reps now reads as a step up.
- Test: mixed top-set/back-off finish.

## 2026-12-16 — Share links, Settings config and i18n (#1978, #2038, #2042)

- Routine sharing always uses the public viewer link.
- Opening Settings refreshes the server config so API tokens and server features show on paired
  phones.
- Finished rest timer uses the Close label; the strength-level per-bell unit stays inside the
  translated phrase.

## 2026-12-16 — Calendar tests and Stats spacing (#2027, #2033)

- Pin the streak calendar test date and keep the missed-week lookup inside one month.
- Give Recent workouts the normal card bottom margin when reordered.

## 2026-12-16 — Per-side weights (#2046)

- Plan weights keep each side's gap; nextSideSet/ap prescription growth starts both limbs from their
  own loads; backoff keeps the lighter side on the loadable grid.
- Tests: setPlannedSideWeight/nextSideSet.

## 2026-12-16 — + Burst on rest-pause exercises (#2071)

- Exercise footer adds + Burst / + Mini-set for the last rest-pause set.
- Per-side cluster rows use the configured mini-set size instead of halving.

## 2026-12-16 — Superset rests and assistance warm-ups (#2051, #2028, #2045, #2054)

- Warm-up rows stay on their superset member before the rounds; re-checked warm-ups use a ramp rest.
- Own warm-up shares are mirrored on assistance machines and assisted re-ramping uses the mirror
  helper.
- Tests: superset flow, spoken cues and assisted own-row planning.

## 2026-12-16 — Assistance lighter and band resistance (#2028, #2048, #2050, #2062)

- `goLighter`/Coach weight cuts on assistance machines move help the other way and snap up.
- Finish trend adds known band resistance to the set's weight; unknown bands leave it to reps.
- Tests: assistance Coach/daily-form and band finish trend.

## 2026-12-16 — Second bug batch: #2049, #2064, #2065, #2066

- Finish summary treats assistance as help, shows per-side reps in Next time and keeps the total
  `r`; high-rep sets (13+) are included in the weekly performance trend.
- Calendar feed only attaches a floating queue session to today, not to past days of the pass.
- Tests: finish-compare assisted/per-side, deload high-rep, nextReps and API calendar.

## 2026-12-16 — First bug batch: #2057, #2070, #2072/#2073

- Cancel workout is available from the header menu while no set is logged, with confirmation.
- Per-set rests are kept by Update routine (`setRests`), rebuilt on the next session and carried
  through plan files.
- The auto-hold chain now selects the next set from the completed owner; switch rests start the
  other side of the same timed exercise. Tests cover multi-set auto chains, switch rests and
  manual per-set rests.

## 2026-12-15 — Catalan/Finnish catalogue text and What's New fallbacks

- Added Catalan/Finnish exercise-name and instruction assets from upstream; Finnish name casing is
  preserved, and `catalogue-langs` lists the new packs.
- What's New falls back to English for the new locales until translated.
- Tests: i18n-core and locale checks.

## 2026-12-15 — TM in finish summary and plan lines

- `finishCompare` uses the TM plan's top set, shows the AMRAP `+`, and classifies deload/TM-up
  correctly.
- `exLine` shows percent back-off weights, failure suffixes and AMRAP top rows are marked failure.
- Tests: finish-compare TM scenarios; existing plan-line/history tests.

## 2026-12-15 — Multi-routine dates across API and undo

- `api/day-pick.js` mirrors the first-id rule; queue pins, reminders, calendar feed and trainer
  projections read the combined list.
- Routine delete removes one routine from a combined date; snapshot/restore and Plan undo put the
  whole pick back.
- Tests: API queue/calendar multi-date and routine delete/restore.

## 2026-12-15 — Routine note in MCP, hold each rep in CSV

- `create_routine`/`update_routine` accept and `get_routine` returns the routine note;
  clearing the note with an empty string works.
- Workout CSV exports `rep_hold_sec` and imports it onto each set (the row's own hold wins).
- Tests: routine-write note, CSV round trip, MCP suite.

## 2026-12-15 — Failure-set picker UI

- The exercise sheet now offers None / Last set / All sets / Choose sets, with per-set chips;
  saves through `failureFieldsOf`.
- Tests: failure-set picker and module-parts regression tests.

## 2026-12-15 — Percent back-off and failure sets

- Added `failure-selection.js` (all / last / selected work sets) and wired it into the build plan.
- Back-off plans carry `backoffPct` and `backoffReps`, apply them to built rows and plan files.
- Exercise sheet exposes the back-off percentage and reps; plan files round-trip these fields.
- Tests: backoff/failure pure tests and plan round trip.

## 2026-12-15 — Several routines on one date

- Added `day-pick.js`: `S.dayPlan[iso]` keeps the first routine for older apps and
  `S.dayPlanIds[iso]` carries the whole list; a stale list is ignored when its first id no longer
  matches.
- `effectiveRoutineIds` and the Day sheet support multi-pick; the sheet toggles rows and has Done.
- `dayPlanIds` syncs per date and is in the plans token category.
- Tests: day-pick model and day-sheet multi-pick UI.

## 2026-12-15 — Hebrew, Finnish and Catalan

- Added `he`, `fi` and `ca` locale packs (29 total), registered in `i18n-core` with RTL for Hebrew.
- New packs carry the fork's current key set; missing fork-only strings use English values.

## 2026-12-15 — Routine notes and hold each rep

- Routines carry an optional note (`routine-note.js`), shown read-only at the top of a workout,
  folded to three lines, and carried through plan export/import and print.
- Rep exercises carry `repHold` seconds (1-120), shown in plan and set labels, with a hold guide
  in the workout and focus view; the exercise sheet adds a stepper, plan files and routine writes
  carry it.
- Tests: routine-note pure/UI, plan round trip, hold pure/UI.

## 2026-12-15 — Training max in MCP writes

- `routine-write` accepts exercise policy, reps_min, training max and increment, and the
  accumulation/intensification numbers; TM fields convert from the plan unit and are stored with
  `tmU`.
- MCP `create_routine`/`update_routine` schemas accept these fields and `get_routine` returns them.
- Tests: routine-write training-max cases; MCP suite green.

## 2026-12-15 — Training max: plan line, plan files and Coach

- Plan line shows TM for 5/3/1 and accumulation slots.
- Plan files carry TM, TM step and accumulation/intensification parameters with unit conversion.
- Coach validation/payload know `wendler` and `accumulation` as exercise rules; a routine or
  routine-prog still accepts only the routine policies.
- Tests: plan-line/plan-file round trip and Coach training-max validation.

## 2026-12-15 — Training max surfaces: plan line and plan file

- Plan line for `wendler` / `accumulation` shows `TM {value} {unit}` instead of the flat load.
- Plan export/import carries TM, TM unit, TM step and accumulation/intensification parameters;
  unit conversion handles TM and TM step.
- Tests: `plan-share.tm.test.js`; full history/plan-share tests.

## 2026-12-15 — Upstream port: routine drift

- Ported upstream 1.4.7 `routine-update` engine (`frontend/src/lib/routine-update.ts`) and its 30
  tests: add/remove/swap/order/sets/reps/weight changes, offer base guard, per-change apply and
  superset tidy-up.
- Finish summary now offers **Different from “routine”**, with per-change checkboxes, Keep N
  changes, Not now, stale-routine refusal and Undo. Additions remain separate when no other change
  exists.
- Added the missing translations for the new finish-summary strings and the type-only module
  imports; `slotFromEntry` uses the same copied slot as Save as routine.

## 2026-12-15 — Upstream port: training max

- Added `frontend/src/lib/training-max.js` with 5/3/1 (four-week cycle, AMRAP, deload, TM step)
  and accumulation / intensification rules, plus 15 pure tests.
- Registered `wendler` and `accumulation` as exercise-only progression policies; added
  `ROUTINE_POLICIES`, a training-max branch in `nextPrescription`, per-row weights in
  `readSession`/`applyPrescription`, and TM/week/phase/row stamps in `session-start`.
- Exercise settings expose training max, rounding step, accumulation/intensification percentages,
  sets, reps and good-session target.
- Tests: 3 progression/session integration tests; full frontend suite green.

## 2026-12-15 — Upstream port: All sets share image

- Ported upstream 1.4.7 `share-full` logic and the `full` share-card layout into the fork.
- Added the fifth **All sets** template to `ShareWorkout`, warm-up toggle, record trophies, long
  image cap, RTL layout and the same set labels as the detail sheet.
- Ported the upstream StreakCalendar test date pin (#2053) so the test suite is stable on every
  date.
- Tests: `share-full.test.js` (8), share card/ShareWorkout updates; full frontend suite green.

## 2026-12-13 — Setup Doctor and Data Health

### Setup Doctor

- `lib/setup-doctor.js`: HTTPS/localhost, `/api/health`, `/api/config`, page origin vs `ORIGIN`,
  hostname vs WebAuthn `RP_ID`, passkeys, cookies, push and clock skew, each with a next step.
- Settings → Account → Check server setup, with a copyable report that contains no tokens or
  profile data.
- `/api/config` now publishes `origin` and `rp_id`; `/api/health` carries `time`.

### Data Health

- `lib/data-health.js`: broken workout/routine rows, duplicate ids, orphan routine references in
  workouts/plans/rotation, unknown exercise ids. Read-only; no repair.
- Settings → Data health → Check data, with counts, findings and a copyable report.
- Settings search knows both new rows in all appearances.

### Проверка

- Frontend: 11 319 passed, 11 skipped; API: 1 177 passed; build and locale/source checks green;
  CI will confirm.

## 2026-12-13 — Gym calibration first slice

### Что добавлено

- `lib/machine-calibration.js`: user-entered ratio/offset/basis on `stackWeights[exId].cal`,
  effective load, fingerprint/basis key, snapshots, recalibration comparison.
- `CalibrationSheet` from the stack editor: 1:1 / 2:1 / 4:1 presets, custom ratio, offset, basis,
  note, effective preview and clear.
- Session entries keep `loadCal`; finished workouts keep it by value, so changing a machine later
  never rewrites old sets. Raw pin labels stay the logged number.
- Workout rows show an effective hint when calibrated; workout detail warns when an entry was
  logged under an older calibration; the exercise's Per gym section shows the calibration.
- Additive only: no new gym model; assisted/cardio have no calibration; backups carry `cal` and
  `loadCal` through the existing state.

### Осталось

- PR/e1RM/chart series by calibration basis and the all-time per-place chooser.
- Coach/MCP read-only calibration context; print/watch suffix.
- Full UAT with two gyms and a real recalibration.

## 2026-12-13 — Backup preview before restore

### Что добавлено

- `lib/backup-preview.js`: counts, date range, last workout, recent workouts, custom exercises,
  measurements, media files, dropped broken rows, comparison with the current profile and `_ts`
  age.
- `readBackupFile` now returns the number of broken rows dropped by `dropBrokenRows`.
- `BackupPreview` opens before `confirmBackupImport` writes anything: the existing conflict /
  replace confirmation follows only after Continue.
- The preview says when the backup is older or smaller than the current profile and that Import
  and replace replaces all current data.
- 26-locale strings and tests (`backup-preview.test.js`, `BackupPreview.test.jsx`).

### Проверка

- Full frontend suite, build, locale/source-string checks.

## 2026-12-13 — Duplicate review and weekly plan balance

### Разбор дублей после импорта

- `lib/duplicates.js`: группы по дате + рутине + пересечению упражнений, точные и вероятные копии.
- Действия: merge в более раннюю копию (уникальные подходы и metadata), keep both, delete copy.
- `DuplicateReview` открывается после импорта и из History; счётчик дублей показывает кнопку.
- Тесты: `duplicates.test.js`, `DuplicateReview.test.jsx`.

### Недельный баланс плана

- `lib/weekly-plan.js`: запланированные подходы по мышцам против `muscle-targets.js`, две тяжёлые
  сессии подряд (`>= 12` подходов), отсутствие дня отдыха, рутины вне недели/цикла.
- `PlanBalance` в Plan: диапазоны, предупреждения и переход к выполненному недельному объёму.
- Тесты: `weekly-plan.test.js`, `PlanBalance.test.jsx`.

### Проверка

- Full frontend suite, build, 26 locale packs, source strings.
- Новые строки переведены на 26 языков; plural-формы ru/uk/pl/lt добавлены.

## 2026-12-13 — MCP/Coach write actions, first v1 layer

### Что добавлено

- Общий контракт `frontend/src/lib/ai-write.js`: operation/target/payload binding, stable hashes,
  one-use preview envelope, active-session fingerprint, note bounds and scope mapping.
- MCP: every existing write now goes preview → confirmation → apply; the confirmation is bound to
  operation, target, payload, revision, profile and live-session fingerprint, expires in five
  minutes and is single-use. A local JSONL audit records operation/target/revision/hashes only.
- Новые MCP tools: `set_note`, `update_workout`, `update_equipment`; equipment profiles are now
  writable under `plans: apply` in `api/tokens.js`.
- Coach: per-change `before` stale checks, a compact `coach.sessionUndo` for the changed entries,
  an Undo action after applying session changes, the `note` adapt change type and plan notes.
- Routine writes accept per-side, up to five alternatives, session phases and contiguous
  same-phase supersets; alternative ids are validated against the catalogue and the primary
  exercise, and never become a self-backup.
- `mcp/README.md` documents the confirmation flow, the audit and the three new tools.

### Осталось

- Extended routine schema still does not write per-alternative plans or circuit metadata; routine
  writes now cover per-side, alternatives, phases and supersets.
- Durable server-side confirmation store/audit for all transports; MCP currently keeps the
  confirmation in-process and audits locally (`OPENGYM_AUDIT`/`OPENGYM_DATA`).

## 2026-12-13 — Post-port bugs 22a–22f

### Что исправлено

- **22a (#1651):** Android rest-over chime is silent while the app is in front. The native
  alarm now checks `RestAlertPlugin.appInFront()` before claiming the end, so the page plays the
  tone and the alarm only rings when the app is away. Source regression in
  `rest-alert-early.test.js`; Android Java compile passed.
- **22b (#1627):** Stats now reads the attendance streak from the full workout log, while
  exercise metrics keep using `countedS`. A finished workout excluded from progression counts
  for the week streak and the calendar. Regression in `Stats.sections.test.jsx`.
- **22c (#1623):** a re-check inside a superset round passes `roundDone` to `restOnRecheck`; no
  round rest starts while another member still owes a set. Regression in
  `supersetFlow.test.js`.
- **22d (#1618):** unknown Hevy muscle groups no longer invent `upper legs`; the custom exercise
  keeps `bp: ''`, like the CSV importer. Regression in `import-hevy.hostile.test.js`.
- **22e (#1688):** not reproduced on the current code. Sheets focus themselves with
  `preventScroll`, and route entry goes to the top in the same pass; covered by
  `Modals.focus.test.jsx`, `App.scroll.test.jsx` and `Modals.test.jsx`. No code change; recheck
  on a device if it returns.
- **22f (#1687):** already fixed in the fork: the Wear `versionCode` is the phone's minus 10000.
  Added `wear-version.test.js` and corrected the stale `+ 10000` comment in
  `scripts/android/build-wear.sh`.

### Проверка

- Full frontend suite: 11 266 passed, 11 skipped.
- Targeted 22a–22d/22f tests: 134 passed.
- Android `compileSideloadReleaseJavaWithJavac`: BUILD SUCCESSFUL.
- Web build and locale/source-string checks green.

## 2026-12-13 — Classification invariants and catalogue audit

### Что добавлено

- Полные регрессионные инварианты каталога для cardio и assisted: точный набор 11 assisted
  упражнений, отсутствие пересечения assisted/cardio, классификация всех 101 cardio-записей,
  намеренные cardio-дриллы без kind и запрет считать кардио assistance-машиной.
- `scripts/catalogue/audit.mjs`: CSV-очередь семантических расхождений имя ↔ мышцы/оборудование,
  кардио-классификация, нормализованные дубликаты, опечатки и капитализация по локали.
- `audit-baseline.json` хранит 1 411 известных расхождений; CI падает только на новом
  fingerprint, печатает очередь и загружает её артефактом `catalogue-audit`.

### Проверка

- `node --test scripts/catalogue/audit.test.mjs` — 8 tests.
- `node scripts/catalogue/audit.mjs --check` — 6 554 entries, 1 411 issues, 0 new.
- `node scripts/catalogue/validate.mjs`, `build.mjs --check`, полный frontend suite.

# Журнал фиксов форка openGym

Этот файл ведётся только в форке [dagov42/openGym](https://github.com/dagov42/openGym).
Здесь фиксируется всё, что приходит из апстрима [DuarteSantos8/openGym](https://github.com/DuarteSantos8/openGym)
и что исправляется локально: что за баг, как проявлялся, чем починен и где лежит.

Формат записи:

```
## ГГГГ-ММ-ДД — короткое название синхронизации

### Причина / что было сломано
### Исправление
### Ссылки (PR / issue / коммиты)
### Проверка (тесты, сборка)
```

План фич и порядок: [FORK_ROADMAP.md](FORK_ROADMAP.md). Схема версий форка:
[FORK_VERSIONING.md](FORK_VERSIONING.md).

---

## 2026-12-12 — Working steps from previous sessions

### Что добавлено

- Loaded rep exercises with at least two sets now open their work rows as a lightest-to-top
  pyramid on every session, including a hold. The step is the observed step between the previous
  work weights, with a progression/10% fallback for a flat history; the load is rounded to the
  active gym's plates, dumbbells or stack. The number of work rows follows the previous session's
  completed work-set count, falling back to the routine's count without history; weighted
  bodyweight exercises are included, assisted machines are not.
- Warm-up rows stay separate and are built toward the flat top before the work steps are applied.
- The generated steps live in `target.pyramid` / `target.pyramidWeight` only, so the routine keeps
  progressing from its normal flat target. They count as work volume; a manual pyramid, back-off,
  intensifier, bodyweight or assisted set keeps its existing behaviour.
- Working steps are on by default (`autoSteps !== false`), with a per-exercise opt-out in the
  exercise settings; plans carry the opt-out through export/import and Coach.
- Added `lib/auto-steps.js`, session-start integration, plan/Coach fields, UI switch and 26-locale
  strings.

### Проверка

- `auto-steps.test.js`, session-start default/opt-out tests, plan round-trip, UI switch test.
- Full frontend suite and Android build before release.

## 2026-12-12 — Android updater background download

### Причина / что было сломано

- `filesystem.downloadFile` writes on a thread owned by the WebView process and always targets the
  same `opengym-update.apk` cache file. When Android freezes or kills the backgrounded app, the
  transfer stops partway; a retry or the API fallback can then rewrite the same file, leaving an
  APK whose bytes no longer match the release hash. The in-app progress sheet hid the symptom until
  installation failed.

### Исправление

- A sideload-only `UpdateDownloadPlugin` uses Android `DownloadManager`: the system owns the
  transfer and its notification, so it continues in the background and survives the app process.
- One destination per release SHA-256 (`opengym-update-<hash12>.apk`), so a retry cannot interleave
  with an earlier transfer. The native side verifies SHA-256 and InstallPlugin verifies it again
  before opening the package installer.
- JS single-flight per hash, API fallback retained, progress events from DownloadManager, and a
  discard of stale update files from cache and app-specific external storage.
- Added `<external-files-path>` for the FileProvider and external-file lookup in InstallPlugin.

### Проверка

- `update.install.test.js`: file naming, native download path, fallback, install, discard.
- `UpdateNotice.install.test.jsx`: hide sheet still does not cancel the download.
- Android `compileSideloadReleaseJavaWithJavac`: success.
- Full frontend/API/MCP suites and a fresh build before the next release.

## 2026-12-11 — Release v1.4.14

### Что вошло

- Guided warm-up, fixed-weight warm-up rows, exercise goals, modular screens.
- Routine slot alternatives and session phases, including phase-aware metrics and plan sharing.
- Japanese UI, Chinese catalogue, Hevy links, skills/ladders, RENPHO and the grouped exercise
  picker enabled by default.
- All interface strings translated in 26 locale packs.

### Проверка

- Frontend: **11243 passed, 11 skipped**; API: **1177**; MCP: **173 passed, 1 skipped**.
- `release-check v1.4.14`: all versions agree.
- APK signed with `opengym-release.p12`, certificate SHA-256
  `e723f29a4766bcdfb1e9f5f9b8626b49e3caab2a1134a13b5841434322f02c0b`.

### Артефакты

- `openGym-1.4.14.apk` 229,861,905 bytes, versionCode 20056.
- SHA-256 `41dde2c4fe638401bf32651c1a5b63945d8f6f97bb20a66dd2349589bdf78ff2`.
- `.apk.sha256`, `SHA256SUMS`, `SHA256SUMS.asc`.

## 2026-12-11 — Session Phases (P2)

### Что добавлено

- Routine can opt into ordered phases of whole exercises: Mobility, Work, Accessory, Cooldown.
  Work is mandatory; the others are optional and reorderable.
- Routine entry `phase` is separate from the set-level `phase: warmup|work`; a flat routine keeps
  exactly its old shape and every legacy entry reads as Work.
- Routine editor: phase switch, phase manager with counts/add/remove/move, assignment chip on each
  exercise; turning phases off removes the list and entry phases without losing exercises.
- Workout: phase bar with current phase and progress, phase headers in the list, Skip/Resume for
  the current phase; skipped work stays in history and does not mark sets done.
- Metrics: Mobility and Cooldown are outside volume, PR/1RM, progression, muscle load and fatigue;
  Accessory counts as full training work.
- Plan share/import, Coach plan payload/canonical plan, print labels and the session snapshot carry
  phases; history stores each entry's phase.
- New phase strings translated in all 26 locale packs.

### Проверка

- Pure: `session-phases.test.js` (normalisation, groups, skip pointer, training flag), session
  build/merge/finish, plan round-trip, Coach payload, metrics.
- UI: routine phase editor, Workout phase bar/skip, History/Workout regressions.
- Frontend: **11243 passed, 11 skipped**; API: **1177**; MCP: **173 passed, 1 skipped**.
- Device UAT: 25069PTEBG, Android 16 — enabled phases, assigned «Бег» to Mobility, started the
  workout, saw Mobility 0/1 and the phase bar, skipped Mobility, saw Work and the Resume control,
  resumed, discarded the workout without sets, restored the routine to flat.

## 2026-12-11 — Routine Slot Alternatives

### Что добавлено

- Routine entry can be a choice: `alt` on the existing `subs`/`subCfg` list. Primary remains the
  default; one to five alternatives are supported.
- Routine editor: switch «Этот слот — выбор», mode-aware Alternatives/Backups labels, its own plan
  per alternative, and a `Choice · N` chip on the routine row.
- Workout: on-demand «Выберите упражнение»/Alternatives; the primary is shown as «По умолчанию»,
  alternatives first, the full picker below; choosing one changes only the active session and
  switching back is one tap. Alternatives never become separate skipped entries.
- Shared plans keep `alt` and catalogue alternatives; Coach payload carries `alt`; custom
  alternatives and their own `subCfg` stay local, as before.
- Five new source strings translated in all 26 locale packs.

### Проверка

- Pure: `routine-backups.test.js` (choice normalization, swap/back, altPrimary, plan round-trip).
- UI: `sheets.backups.test.jsx` (switch, alternatives label, picker Default row), RoutineEdit,
  Workout, plan-share and Coach payload tests.
- Frontend: **11226 passed, 11 skipped**; API: **1176 passed**; MCP: **173 passed, 1 skipped**.
- Device UAT: 25069PTEBG, Android 16 — toggled a slot to choice, added an alternative, started a
  workout, saw Default/alternative rows, chose the alternative, switched back; active workout was
  discarded without saving sets. The routine was restored to its original state afterwards.

## 2026-12-11 — Exercise Picker 2.0

### Что добавлено

- `catalogue/groups.json`: 12 семейств движений, 68 упражнений. Группа — только представление:
  exercise ID, история, прогрессия и PR не меняются.
- Генератор `scripts/catalogue/build.mjs` валидирует ID, дубли, body part и размер группы и
  выпускает `frontend/src/lib/exercise-groups-data.js`.
- Пикер включён по умолчанию: свёрнутые группы, раскрытие вариантов, точный поиск с отдельной
  строкой сверху, избранное точными строками, авто-раскрытие фильтров. Аварийно отключить можно
  `VITE_EXERCISE_GROUPS=0` или `?groups=0`.
- `ids` (guided warm-up), `backups`, `like` (swap/replace) и режим By muscle остаются плоскими.
- 12 labels переведены во все 26 locale-паков; `check-locales` теперь проверяет и labels групп.
- 19 русских названий упражнений обновлены по согласованным формулировкам; остальные 18 не
  тронуты. Русские названия пересобраны в `frontend/src/exercise-names/ru.js`.

### Проверка

- Pure tests `exercise-groups.test.js`; UI tests `sheets.groups.test.jsx` (9 сценариев, включая
  русские labels, точный поиск и special-режимы).
- Полный frontend suite: 11220 passed, 11 skipped.
- `catalogue/build.mjs --check`, `check-locales`, `check-source-strings`, production build — green.
- Плоский пикер остаётся доступным только как аварийный режим и regression-матрица.
- UAT на устройстве 25069PTEBG (Android 16), debug APK 1.4.13 / versionCode 20055:
  все 12 групп видны в общем списке; русские запросы «жим», «приседания», «тяга» находят нужные
  группы и русские варианты; английские `squat`/`bench press` находят те же группы; точное
  совпадение остаётся строкой выше; фильтры «Спина» и «Штанга» оставляют только подходящие
  группы и раскрывают варианты; карточки и список работают; пустой результат показывает
  «Ничего не найдено»; guided warm-up остаётся плоским и без групп.
- Первый UAT выявил, что при поиске группы уходили ниже первых 50 строк; группы теперь идут
  первыми, а точные строки — после них. Проверено повторной установкой и повторным UAT.
- Swap-режим на устройстве: «Заменить упражнение» открывает плоский список, групп 0.
- Backups-режим на устройстве: «Замены» в конфиге упражнения открывают плоский список, групп 0.
- Default-сборка без `VITE_EXERCISE_GROUPS` установлена и проверена: 12 групп видны без query-флага.
- Языковой QA: исправлены явные ошибки в `fa` (подъём на носки), `fr`/`it` (leg curl), `id`
  (calf/lateral/biceps/triceps), ранее `lt` (bench press). Все 26 packs проходят `check-locales`.

## 2026-12-10 — P2: RENPHO Health

### Что добавлено

- Сервер подключается к облаку RENPHO по e-mail/паролю, хранит пароль зашифрованным секретом
  инстанса и читает историю весов каждые `RENPHO_SYNC_HOURS` (6 по умолчанию) или по Sync now.
- Сырые измерения лежат отдельно в `data/providers/renpho-<uid>.json` и не попадают в профиль,
  sync, бэкап состояния или историю тренировок; disconnect/удаление аккаунта удаляет файл.
- Body measurements показывает read-only карточку состава тела и сегментарный анализ.
- Поддержан friend mode: второй RENPHO-аккаунт как друг основного, чтобы не разлогинивать
  приложение RENPHO на телефоне.
- Добавлены 47 строк во все 26 locale-паков.

### Источник

- Взяты профильные файлы и изменения upstream PR #722; `server.js` собран из финального
  PR-блока, `openapi.yaml` — union текущих путей и пяти RENPHO-путей. `docs/SELF_HOSTING.md`
  описывает облачную зависимость и отсутствие публичного API RENPHO.

### Проверка

- API: 1175 passed, 0 failed; RENPHO mapping/due/summary/sync-guard/server e2e.
- Frontend: 11201 passed, 11 skipped; RENPHO UI/body/settings tests.
- MCP: 173 passed, 1 skipped; production build успешно.

## 2026-12-10 — P2: Skills and ladders

### Что добавлено

- 244 bodyweight-навыка в 37 ветках и шести семействах; обзор в четырёх видах: summary, list,
  body map и tree. Навык открыт после предыдущего, тики из лога или вручную с откатом.
- Ветка превращается в ladder: rungs из навыков, повторное использование своих упражнений,
  создание custom exercise для отсутствующих, подъём на следующую ступень.
- Ladder rule поддерживает удержания: секунды растут до 30, затем следующий rung с 10 секунд;
  переключение hold/reps при смене ступени.
- `S.skills` — stamped map, синхронизируется по ключу; `stampWorkout` для логов; финиш тренировки
  открывает навыки и показывает toast.

### Источник

- Перенесены 18 профильных коммитов upstream PR #1245, без 400+ посторонних коммитов ветки.
- Upstream-код был на TypeScript; импорты и изменения `progression`/`ladders` адаптированы под
  текущие JS-модули форка.
- 47 новых строк добавлены во все 26 locale-паков; русские/японские переводы из PR.

### Проверка

- `skill-tree`, `skill-ladder`, `ladders`, `Skills.earned`, `Skills.tier`.
- Полный frontend suite: 11184 passed, 11 skipped; build успешно.

## 2026-12-10 — P2: Hevy API, ссылки и папки

### Что добавлено

- Тренировка из Hevy с `routine_id` привязывается к импортированной рутине; уже существующая
  тренировка того же дня и старта в пределах двух минут привязывается как более ранний CSV-импорт.
- Папки рутин Hevy переносятся в папки Plan; новые рутины приходят в порядке папок, повторный
  импорт следует Hevy только пока папка не изменена вручную.
- Измерения тела Hevy становятся check-in один раз в день; свои упражнения получают мышцы и
  оборудование из шаблона; несовпадение единиц показывается в листе импорта.
- Связи штампуются `stampWorkout`, поэтому доезжают до других устройств.

### Источник

- Перенесены три commit'а upstream PR #1158 (`7e8902792`, `d50794dc2`, `9877f4e33`), без
  посторонней истории ветки. Конфликты локалей разрешены, 5 строк добавлены во все паки.

### Проверка

- `import-hevy.links-folders`, `import-hevy.more`, `import-hevy`, `sheets.hevy-import`.
- Полный frontend suite: 11127 passed, 11 skipped; build успешно.

## 2026-12-10 — P2: китайские описания упражнений

### Что добавлено

- `catalogue/i18n/zh.json` и `zh-TW.json` получили инструкции и описания для всех 5632
  упражнений; существующие переводы сохранены.
- Сгенерированные `instr/zh.js`, `instr/zh-TW.js`, `exercise-desc/zh.js`, `zh-TW.js` обновлены
  через `scripts/catalogue/build.mjs`.
- Для zh-TW, где в PR не было традиционного текста, шаги берутся из упрощённого китайского,
  чтобы не показывать английские инструкции.

### Источник

- Взят upstream PR #1008; конфликты в JSON разрешены union-merge по id (наши новые записи
  сохранены, переводы PR перекрывают поля), generated-файлы пересобраны.

### Проверка

- `zh-tw-instructions`, `catalogue-langs`, полный frontend suite: 11094 passed, 11 skipped.
- API: 1148 tests; MCP: 173 passed, 1 skipped; build успешно.

## 2026-12-10 — P2: японский интерфейс

### Что добавлено

- Добавлен японский locale-пак (`frontend/src/locales/ja.js`), японские названия упражнений и
  `catalogue/i18n/ja.json`; язык выбирается в Settings и следует системному до первого выбора.
- `i18n-core`, `default-lang`, catalogue-валидатор и website docs знают `ja`.
- Для новых строк, которых не было в исходном PR, добавлены английские fallback-значения, чтобы
  переключение языка никогда не показывало сырой ключ.

### Источник

- Взят upstream PR #1026 (закрыт, но mergeable); конфликт в `scripts/catalogue/validate.mjs`
  разрешён вручную (LANGS + `side` в KEYS).

### Проверка

- `i18n-ja`, `default-lang`, `catalogue-langs`, `a11y-list-names`, `whats-new-i18n`.
- Полный frontend suite: 11094 passed, 11 skipped; API 1148; MCP 173/1; build.

## 2026-12-10 — P2: модули по частям

### Что добавлено

- В Settings → Modules у Body, Motivation и Strength levels появились раскрывающиеся части со
  своими переключателями; новый модуль Exercise settings (progression, plates, intensity, units).
- Экраны Home/Stats/Exercise settings спрашивают `partOn(S, module, part)`, поэтому выключенная
  часть исчезает, а выключенный модуль скрывает все свои части.
- Настройки поиска знают части; напоминания и год/итоги следуют своим частям.

### Источник

- Взят upstream PR #1237, который включает #1235; конфликты с редизайном Stats, Home и locale
  разрешены вручную, части встроены в текущую структуру `Arranged`/Stats, а не в старую вёрстку PR.

### Проверка

- `modules.parts`, `Modules`, `Home`, `Stats.modules`, `Stats.sections`,
  `sheets.config-module-parts`, `settings-pages`.
- Полный frontend suite: 11076 passed, 11 skipped; build успешно.

## 2026-12-10 — P2: цели по упражнениям

### Что добавлено

- В Stats появилась секция **Goals**: целевой вес/повторы/удержание для упражнения, дедлайн,
  прогресс от первой подходящей сессии, история повторных достижений, компактный и обычный вид.
- Цели хранятся в `S.exerciseGoals` и синхронизируются как stamped map; добавлены в API
  `sync-stamps` и `sync-merge`.
- Цели считаются из истории с учётом e1RM, decay, assisted-упражнений и повторных попыток.

### Источник

- Взят upstream PR #702; конфликты с редизайном Stats, sync и locale разрешены вручную.
- Вместо отдельной вкладки PR добавлена секция Goals в текущую структуру Stats (Overview, Body,
  Lifts, Goals, Effort), чтобы не ломать навигацию форка.
- 52 новые строки добавлены во все locale-паки; русские переводы из PR, для шести локалей без
  PR-переводов пока English fallback.

### Проверка

- `ExerciseGoals`, `exercise-goals`, `Stats.modules`, `Stats.sections`, `LineChart`.
- API suite: pass; MCP: 171 passed, 1 skipped.
- Полный frontend suite: 10981 passed, 11 skipped; build успешно.
## 2026-12-10 — P2: пошаговая разминка перед тренировкой

### Что добавлено

- В рутине появилась отдельная пошаговая разминка: движения, порядок, время или повторы,
  включение/выключение и подсказки по мышцам рутины.
- Перед рабочими подходами тренировка показывает эту разминку с анимацией, таймером, паузой,
  пропуском движения и пропуском всей разминки; состояние переживает перезапуск и сохраняется
  в историю, не попадая в объём и рекорды.
- Разминка переносится через plan-share, session-routines, finish-workout, Coach/MCP payload и
  отображается в плане.

### Источник

- Взят открытый upstream PR #706 (`dev/guided-warmup`) на 2.5k строк; конфликты с нашими
  `Workout`, `sheets`, MCP и locale-файлами разрешены вручную.
- Совместимость с форковой моделью мышц: подсказки учитывают split `front/side/rear-delts` и
  группу `deltoids` одновременно.
- Новые guided-строки добавлены во все locale-паки; русские значения взяты из PR, для остальных
  языков, которых не было в PR, пока English fallback.

### Проверка

- `RoutineWarmup`, `GuidedWarmup`, `guided-warmup-session`, `warmup-suggestions`,
  `session-routines`, `Workout`, `sheets.combine`, `sheets.picker-type`.
- API guided-warmup/sync-stamps: 29 passed.
- MCP suite: 173 passed, 1 skipped.
- Полный frontend suite: 11022 passed, 11 skipped; build успешно.

## 2026-12-10 — P2: фиксированный вес собственных warm-up строк

### Что добавлено

- Собственная строка разминки может хранить фиксированный вес (`fw`), а не только долю рабочего
  веса или пустой гриф. Фиксированный вес не пересчитывается при изменении рабочего веса.
- Фиксированные строки переживают лёгкий день, редактирование веса и смену зала; в плане,
  routine-link, session-start, plan-share и Coach payload сохраняется их смысл.
- В редакторе разминки появился переключатель fixed weight, а строка объясняет, что вес останется
  прежним.

### Источник

- Перенесены upstream-коммиты `5bbe45db1` и `667ad6015` (issue #1259); конфликты `Workout.jsx`,
  `prompts.js` и `id.js` разрешены вручную.

### Проверка

- `warmup-ramp.test.js`, `routines.warmup-rows.test.js`, `sheets.config-warmup-fixed.test.jsx`,
  `units.test.js`, `ex-unit.test.js`, `Workout.test.jsx`, `session-start.test.js`.
- API suite: 1132 passed, 5 skipped.
- Полный frontend suite и production build.

## 2026-12-09 — P2: «ещё одно» на финише

### Что добавлено

- Экран «Тренировка завершена» получил строку-подбадривание.
- `lib/keep-going.js` считает до трёх упражнений, которые чаще всего добавляли поверх рутины:
  только сессии из рутин, только выполненные рабочие подходы, без текущей тренировки и без
  упражнений, которые уже есть в рутине сейчас.
- Тап по такому упражнению добавляет его после текущего блока с обычным prescribed/load конфигом
  и `addedInSession`, не записывая сразу в рутину: финишное предложение №592 остаётся.
- В лист Finish добавлено **Continue workout**, которое только закрывает лист.
- Название упражнения и счётчик в «Ты часто добавляешь» разделены на две строки (на телефоне они слипались в `Гиперэкстензия6×`).

### Проверка

- `keep-going.test.js`: счёт, рутина, удалённая рутина, freestyle, лимит.
- `Workout.test.jsx`, `sheets.config-typing.test.jsx`.
- Полный suite/build позже.

## 2026-12-09 — вес в редакторе плана

### Что было

`exLine` собирал строку упражнения с `unit` из `exUnitOf`, то есть с каноническим `kg`.
В редакторе плана каждое упражнение показывало «2 × 10 · 20 kg», хотя остальные экраны уже
переводили единицу.

### Исправление

- `exLine` переводит `unit` через `unitText` для обычного и back-off веса.
- Тест `unit-labels.test.js` проверяет русскую строку `3 × 10 · 60 кг`.
- Полный suite/build/CI.

## 2026-12-09 — остаточные kg и секунды

### Что было

- `fmtDuration` собирал короткие значения как `n + 's'`, поэтому «Отдых рест-паузы» показывал
  `15s` в русском.
- Подписи `Weight ({0})`, `Added ({0})`, `Each/Both ({0})` и `Bar ({0})` получали сырой
  `S.unit`/`st.unit`; в карточке упражнения и заголовке подходов оставался `kg`.
- `WeightInput`, `Bands` и несколько списков веса выводили `unit` напрямую.

### Исправление

- Добавлен ключ `{0}s` во все 25 locale-паков: русский/украинский `{0} с`, остальные
  локализованные сокращения. `fmtDuration(15)` теперь «15 с».
- Все подписи с единицей веса используют `unitText`/`fmtUnit`: ExConfig, заголовки подходов,
  карточка упражнения, `WeightInput`, `Bands`, списки веса в настройках.
- Тесты: `unit-labels.test.js` проверяет `15 с` и `1:30`; `duration.test.js`,
  `Workout.ex-unit`, `Workout.dumbbells`, `sheets.config-typing`.
- Полный frontend suite, build, CI.

## 2026-12-09 — добавление в план и суперсеты из тренировки

### Что было

- Во время запланированной тренировки лист добавления упражнения предлагал только
  «Add to this workout»; вариант «в план» остался только в карточке упражнения.
- Парное объединение упражнений в суперсет меняло только `s.active.entries`; `routine.ex`
  не получал `sg`, поэтому в следующей тренировке группа снова была одиночными упражнениями.

### Исправление

- В `ExConfig` добавлено второе действие **Add to workout and plan** для запланированной
  тренировки. Оно вставляет тот же конфиг в активную сессию и в рутину после текущего блока,
  чтобы порядок и соседство совпадали.
- Новый `lib/routine-groups.js`: сохраняет `sg` активной группы в соседние слоты одной рутины
  после pair; снимает тег при unpair/dissolve; не пишет группу через разные рутины или
  несоседние слоты.
- `pairAt`, `unpairAt`, `dissolveAt` вызывают синхронизацию с планом.
- Строка **Add to workout and plan** переведена на все 25 языков.

### Проверка

- `routine-groups.test.js`: соседние слоты, разные рутины, несоседние слоты, очистка.
- `Workout.test.jsx`: 253 теста.
- Полный frontend suite и build.

### Ограничение

- В freestyle-тренировке без рутины второго действия нет: там некуда вставлять слот
  автоматически; добавить в план можно из карточки упражнения, как раньше.

## 2026-12-09 — единицы и «Твой год» на языке приложения

### Что было

- В карточке «Вес тела» и в Stats выводился сырой `S.unit`, поэтому русский интерфейс показывал
  `kg`. `unitText('kg')` не имел русского значения, а `fmtUnit` опирался на него.
- В Stats у текущего года и месяца стояло `So far` / «Пока что», что читалось как незаконченная
  фраза: «Твой год — Пока что».
- У пресетов отдыха `t()` переводил только заголовок: `Strength`, `Hypertrophy` и
  `Conditioning` были английскими во всех языках, потому что динамический `t(p.label)` не виден
  статическому чекеру строк.

### Исправление

- `kg` переведён как `кг` в ru/uk; `fmtUnit`/`unitText` теперь дают локализованную единицу.
- Home, Stats, WeightRate, Bands, HealthBodyCard используют `fmtUnit`/`unitText` для подписей,
  а не сырой код единицы. Данные и расчёты по-прежнему получают канонический `kg`/`lb`.
- Текущий год/месяц в Stats подписаны `This year` / `This month`: в русском «Этот год» и
  «Этот месяц».
- Переведены `Strength`, `Hypertrophy`, `Conditioning` для всех 25 locale-паков; `This month`
  добавлен в pt-BR.

### Проверка

- `unit-labels.test.js`: `unitText('kg')` → `кг`.
- `Stats.redesign.test.jsx`: текущий год — `This year`.
- Полный frontend suite и build.
- `check-locales`, `check-source-strings`.

## 2026-12-09 — P1: растяжки и пресеты отдыха

### Что добавлено

- 436 статических растяжек из upstream #1537 помечены как holds; семь наших per-side растяжек
  сохранили `side: true`. Динамические растяжки остаются в повторах.
- В Settings → Workout появился ряд «Rest presets»: Strength 3:00, Hypertrophy 1:30,
  Conditioning 1:00, плюс Custom через обычное колесо. Это ярлыки для существующего `restSec`,
  не второй таймер; собственный rest упражнения по-прежнему выигрывает.
- Переводы нового ярлыка добавлены во все 25 locale-паков.

### Проверка

- `rest-presets.test.js`, `static-stretch-defaults.test.js`, `exercises.test.js`,
  `settings-pages.test.jsx`.
- Полный frontend suite и build.
- Коммиты: `fa87a8fc1` (растяжки), следующий (пресеты).

## 2026-12-09 — What's New на языке приложения

### Причина / что было сломано

После обновления лист «What's new» показывал английские пункты независимо от выбранного языка:
в `lib/whats-new.js` лежали готовые английские строки, а `t()` не находил их в locale-паках.
Язык системы/инстанса тоже не участвовал, хотя `effectiveLang` уже выбирает его до первого
выбора пользователя.

### Исправление

- Пункты релизов переведены на стабильные ключи, тексты вынесены в `lib/whats-new-i18n.js`.
- Переводы добавлены для всех 25 языков приложения; `de-CH` читает немецкую таблицу.
- Лист берёт `getLang()` при открытии и подписан на `useLang()`, поэтому смена языка
  перерисовывает его сразу.
- Неизвестный язык/непереведённый ключ откатывается на английский, но не показывает сырой ключ.
- `itemsFor(version, lang)` теперь принимает язык; `shouldShow` проверяет только наличие заметок.

### Проверка

- `whats-new.test.js`: русский, de-CH, fallback.
- `WhatsNewSheet.test.jsx`: лист на русском после `setLang('ru')`.
- `whats-new-i18n.test.js`: все 25 locale-таблиц содержат все ключи.
- Полный frontend suite и build.

### Ссылки

- Регрессия: обновление 1.4.12, автоматический показ после смены версии.
- Коммит: см. `fix: localize the What's New sheet`.

## 2026-12-03 — единицы измерения переводятся, включая тонны

### Причина

В челленджах объём показывался как `5 t`: `challenge-copy.js` печатал английскую `t`
жёстко. `wrapped-cards` также возвращал `t`, а дистанция и компактные числа использовали
сырые `km`/`mi`/`k`.

### Исправление

- Добавлен общий `unitText()` в `format.js`: `kg`, `lb`, `t`, `km`, `mi`, `cm`, `in`,
  `bpm`, `kcal`, `m`, `yd`, `ft`.
- Челленджи: тонны теперь `т` в русском, фунты и `k` — через перевод.
- Wrapped, дистанции, пейс и цели cardio используют тот же helper.
- В locale-пакеты добавлены единицы; `pt-BR` fingerprint обновлён.
- Русский челлендж взвешивания: «Взвешивайся 10 дней» вместо «Взвесься в 10 дней»;
  формы 1/2–4/5+ склоняются правильно. Украинская форма тоже imperative.
- Тест `unit-labels.test.js` проверяет русские `т`, `км`, `ми` и английские символы.

### Ссылки

- Коммиты: `2a9d02844`, `31eb096d2`.
- Спека: не требуется, это исправление локализации.

### Проверка

- `unit-labels.test.js`, challenge/wrapped/distance/cardio suites; полный frontend suite,
  build, 25 locales.










---

## 2026-12-09 — P0 bug pass and P2 specs

### Исправлено

- **#1852 bands**: подход с более тяжёлой резиной и меньшим числом повторов теперь считается
  прогрессом, а не шагом назад. Сравнение идёт по band resistance/месту в списке, затем по
  повторам; для assisted-упражнений направление инвертируется.
- **#1841 RIR**: лист выбора RIR держит высоту блока действий постоянно; кнопка Done больше не
  появляется под пальцем после первого нажатия «+».
- **#1854 per-side timer**: после короткого rest между сторонами timed-упражнения вторая сторона
  запускается сама, без ручного Play.
- **#1418 rotation Stats**: planned weekly muscle volume для rotation считает весь loop, а не
  текущий сегмент очереди; weekday-рутина, входящая в loop, не считается дважды.

### Проверено

- **#1863 Advent**: на текущем форке past ready doors открываются; добавлен regression test.
- **#1731 mTLS**: не быстрый баг, а крупный нативный PR; остаётся отдельной задачей.

### P2 specs

Добавлены спеки для крупных фич:

- `2026-12-09-ai-trainer-voice-design.md`;
- `2026-12-09-health-recovery-design.md`;
- `2026-12-09-personal-muscle-recovery-design.md`.

### Проверка

- `bands-trend.test.js`, `set-trend.test.js`, `finish-compare.test.js`, `muscles.test.js`,
  `christmas.test.jsx`;
- полный frontend suite, build.
- Коммит: `e7afb73b8`.

---

## 2026-12-05 — большая фича челленджей

### Медали

- Одна медаль на месяц: 1 выполненный челлендж — бронза, 2 — серебро, 3 — золото.
- Медаль выводится из `done`, не хранится отдельно; старые месяцы получают её без миграции.
- Home показывает чип медали, Stats — одну медаль на месяц с `N / 3`, party называет ступень.
- Widget показывает `Бронза · 1/3` и т.п.

### Задания

- Новые факты из истории: утренние и выходные тренировки, разнообразие упражнений,
  рабочие подходы, кардио-сессии.
- Пять новых заданий: `morning`, `weekend`, `workSets`, `cardioSessions`, `variety`.
- Заголовки стали тематическими, число остаётся в счётчике.
- Детерминированная тема месяца (`Foundation`, `Drive`, `Endurance`, `Variety`, `Return`)
  в eyebrow и intro первых дней.

### Бинго

- После двух выполненных челленджей появляется бонус 3×3.
- Ячейки выводятся из фактов месяца; линии/полная карта дают Spark/Bright spark/Constellation.
- Бинго не меняет медаль, не хранится и скрывается вместе с карточкой.

### Возвращение

- После 14+ дней без тренировок месяц без сохранённых picks получает три мягкие цели:
  `return-workouts` 3, `return-weeks` 2, `return-sets` 10.
- После первого сохранения режим остаётся return по id целей; новый S-поле не добавлено.

### Проверка

- `challenges.test.js`, `challenge-bingo.test.js`, `Challenges.test.jsx`, `widgets.test.js`,
  `unit-labels.test.js`, full frontend suite, build.
- Коммит: `9ad24d029`.

---

## 2026-12-04 — left/right asymmetry in exercise history

- История упражнения читает самый свежий сравнимый per-side подход.
- Разница считается по работе стороны (вес × повторы, повторы для своего веса, секунды/метры).
- При разнице от 10% строка называет слабую сторону; иначе показывает, что стороны в пределах N%.
- Новых данных не хранится. Коммит: `c3eac0ff5`.

### Проверка

- `asymmetry.test.js`, full frontend suite, build.

---

## 2026-12-04 — rest hint after a maximal set

- Opt-in переключатель **Rest hint after hard sets** в Settings → Workout.
- После подхода с отказом, RIR 0 или RPE 10 появляется предложение **+30 s**.
- Таймер сам не меняется: только действие в toast добавляет 30 секунд.
- Коммит: `489ad32e5`.

### Проверка

- `effort.test.js`, `settings-pages.test.jsx`; full frontend suite, build.

---

## 2026-12-04 — diagnostics bundle in Settings → About

- Добавлена строка **Copy diagnostics**: версия, платформа, канал сборки, язык, тема,
  модули, счётчики тренировок/рутин/упражнений/взвешиваний/измерений/активностей/программ,
  состояние sync и последняя ошибка sync.
- В текст не попадают заметки, имена, id упражнений, токены, cookie и ключи.
- Строка добавлена в поиск настроек.
- Коммит: `24d0848da`.

### Проверка

- `diagnostics.test.js`, `settings-pages.test.jsx`, full frontend suite, build.

---

## 2026-12-04 — единицы в настройках локализованы

- Settings → Units and language: `kg`, `lb`, `km/h`, `mph` заменены на `кг`, `фунт`, `км/ч`,
  `миль/ч` в русском.
- Сводка раздела (`кг · Русский`) и подтверждение конвертации используют `unitText`.
- Подписи шага веса и переключатель единиц упражнения тоже.
- Коммит: `9aa64c8a9`.

---

## 2026-12-04 — post-port bug verification (22a–22f)

- **22a** — уже закрыт текущим кодом: `RestAlert` при `appInFront()` не играет второй звук, страница
  сама играет chime; нативная ручная проверка на устройстве ещё нужна.
- **22b** — Home и Stats используют один `streakInfo` → общий `streakWalk`; расхождения по
  исключённым тренировкам нет.
- **22c** — `restOnRecheck` не трогает уже идущий/паузный rest; повторный тик не запускает новый.
  Регрессии покрыты `supersetFlow.test.js` и `Workout.test.jsx`.
- **22d** — воспроизведён и исправлен: неизвестное импортированное упражнение больше не получает
  `upper legs`; `bp` пустой. Hostile-категории (`__proto__`, `constructor`) получают реальную
  безопасную группу. Коммит `b26090a85`.
- **22e** — не воспроизведён и на устройстве (25069PTEBG): Settings → Units and language и
  Plan открылись сверху; новый маршрут явно делает `scrollTo(0,0)`.
- **22f** — уже закрыт: watch `versionCode` = phone − 10000, поэтому watch APK не может заменить
  телефонную установку; общий `applicationId` нужен Data Layer.

### Проверка

- `import-csv.test.js`, `import-csv.hostile.test.js`, `supersetFlow.test.js`, `streak.test.js`,
  `Workout.test.jsx`; полный frontend suite, build.

---

## 2026-12-04 — programme weeks cascade

- Sessions-режим теперь учитывает тренировки, сделанные заранее: лишние закрытые сессии
  текущей недели закрывают и следующую.
- Один workout с `routineIds` и старым `routineId` считается одной сессией, не двумя.
- Явный будущий Rest-день по-прежнему удерживает переход.
- Коммит: `d6647d499`.

---

## 2026-12-03 — watch/Coach partials, Health recovery note, QR for stickers

### 21h. Partials everywhere

- Частичные повторения теперь попадают в snapshot часов (`partial`) и в payload Coach.
- CSV уже хранил их; UI и история тоже.

### 21f. Health recovery

- Daily form показывает одну объяснимую подсказку из Health-данных:
  короткий сон, пульс покоя выше обычного или HRV ниже обычного.
- Это только текст: план, расписание и streak не меняются; данные остаются на телефоне.
- Strava upload остаётся как был.

### 21e. QR для стикера упражнения

- Экран NFC-стикера упражнения показывает QR-код той же ссылки.
- Его можно распечатать или показать; сканирование открывает упражнение так же, как NFC.
- mTLS пока остаётся нативной задачей.

### Ссылки

- Коммит: `ecad9a1c8`.
- Upstream: #866, #1485, #1523.

### Проверка

- `vitals.test.js`, `Nfc.test.jsx`, `watch-sync.test.js`, Coach payload tests;
  полный frontend suite, API suite, build, 25 locales.

---

## 2026-12-03 — lengthened partial reps

### 21h. Partials

- У рабочего подхода в меню появился пункт **Lengthened partials**.
- Можно указать число частичных повторений; ноль убирает поле, старые подходы не меняются.
- В истории подход читается как `60×10 + 3 partial reps`; полные повторения и рекорды
  считаются по `r`, частичные в них не попадают.
- Русский: «60×10 + 3 частичных повторения».
- CSV хранит частичные в колонке `partial_reps` и читает их обратно; watch/Coach пока нет.

### Ссылки

- Коммиты: `bff9ddb1a`, `631cad9d6`.
- Upstream: #866.

### Проверка

- `history.test.js`, `Workout.test.jsx`; полный frontend suite, build, 25 locales.

---

## 2026-12-03 — custom Coach headers on the phone

### 21e. Custom headers

- В мобильной настройке Coach у custom endpoint появилось поле **Extra headers**:
  по одному `Name: value` на строку.
- Заголовки валидируются теми же правилами, что в админке: до 8 штук, без
  `Authorization`, `Content-Type`, `Host`, cookie и transport-заголовков.
- Хранятся в device-файле Coach вместе с endpoint и отправляются при listing моделей и
  запросах; пустое поле очищает ранее сохранённые заголовки.
- mTLS и QR/NFC-часть 21e ещё остаются.

### Ссылки

- Коммит: `eca21ae40`.
- Upstream: #1292.
- Спека: `2026-12-03-machine-code-self-host-design.md`.

### Проверка

- `coach-headers.test.js`, Coach setup/local suites; полный frontend suite, build, 25 locales.

---

## 2026-12-03 — weekly checklist and one-routine days

### 21g. Weekly checklist

- На Stats появился компактный чек-лист текущей недели.
- Строки строятся из уже существующих данных: cardio-цели и включённые check-in reminders.
- «Готово» вычисляется по недельному итогу cardio и дате последней записи; новое состояние
  не хранится.
- Строка cardio открывает редактор цели, check-in — экран взвешиваний.

### 21g. Одна рутина в день

- В Plan → день появился режим **One of them**.
- Любая одна тренированная рутина закрывает день; остальные остаются необязательными.

### Ссылки

- Коммит: `f2b23dd29`, `93b8a0c6a`.
- Upstream: #1662, #1670.
- Спека: `2026-12-03-weekly-checklist-one-routine-design.md`.

### Проверка

- `WeeklyChecklist.test.jsx`, `day-sessions.test.js`; полный frontend suite, build, 25 locales.

---

## 2026-12-03 — swap can move logged sets; one routine can make a day

### 21h. Swap записанных подходов

- Если у старого и нового упражнения одинаковый режим, при Swap предлагается перенести уже
  записанные подходы в новое упражнение.
- Перенос — relabel той же записи: подходы, группа, слот рутины и отдых остаются на месте.
- Альтернатива «Keep … and add …» сохраняет старую запись и вставляет новую после неё.

### 21g. Одна рутина закрывает день

- В Plan → день появился третий режим **One of them**: любой один тренированный вариант
  закрывает день, остальные остаются необязательными.
- Режим хранится в существующем `S.weekApart` (`true`/`'one'`), без новой карты.

### Ссылки

- Коммит: `93b8a0c6a`.
- Upstream: #1685, #1670.
- Спеки: `2026-12-03-swap-archive-partials-design.md`,
  `2026-12-03-weekly-checklist-one-routine-design.md`.

### Проверка

- `active-exercise-swap.test.js`, `sheets.swap.test.jsx`, `day-sessions.test.js`; полный
  frontend suite, build, 25 locales.

---

## 2026-12-03 — static stretches start as timed holds; routines can be archived

### 21d. Статические растяжки

- Семь статических растяжек из каталога по умолчанию открываются как timed holds, шесть из них
  per side; данные пересобраны, каталог и generated-data проверены.

### 21h. Архив рутин

- Рутину можно архивировать вместо удаления: она скрыта из активного Plan/Start, но остаётся
  в истории, печати и может быть восстановлена.
- Активные и архивные рутины фильтруются через `routine-folders`, старые данные читаются как есть.

### Ссылки

- Коммиты: `09f0f77c3`, `f79a8c24b`.
- Upstream: #1551, #1608.
- Спеки: `2026-12-03-small-ux-data-design.md`, `2026-12-03-swap-archive-partials-design.md`.

### Проверка

- `static-stretch-defaults.test.js`, `routine-folders.test.js`, `plan-share.test.js`,
  catalogue validate/build --check; полный frontend suite.

---

## 2026-12-03 — programme weeks can follow finished sessions

### Причина

Программа всегда переходила на следующую неделю по календарю: пропущенная сессия не держала
блок, а досрочно выполненная неделя ждала понедельника.

### Исправление

- У запущенной программы появился режим `sessions`: неделя переходит, когда закрыты все
  запланированные сессии текущей календарной недели.
- Переход ровно на одну неделю за раз, без каскада; пауза удерживает неделю, финальная неделя
  завершает программу.
- Явный будущий Rest-день удерживает неделю, пока не пройдёт; после него завершённая неделя
  переходит.
- Календарный режим остался прежним; переключатель — в карточке запущенной программы.

### Ссылки

- Коммиты: `a005a64b3`, `6a07ae34d`.
- Upstream: #1660.
- Спека: `2026-12-03-completion-programme-weeks-design.md`.

### Проверка

- `programmes.test.js` (ранний переход, календарный режим, пауза/финал), полный frontend suite,
  build, 25 locales.

---

## 2026-12-03 — optional RIR-based load progression

### Причина

Прогрессия смотрела на повторы и подходы, но не на то, сколько повторов оставалось в запасе.
Опциональная политика должна выбирать следующий вес по реальному RIR и исходу упражнения.

### Исправление

- Новый rule `rir` и `RIR target` (по умолчанию 2, 0–5) в настройках упражнения.
- Вес считается через Epley по эффективным повторам (`reps + RIR`), ограничивается
  −20 %…+7,5 % от прошлого и округляется к шагу.
- RIR читается из подхода, RPE конвертируется (RPE 10 → RIR 0).
- `pain` ставит рекомендации на паузу; `mental` не даёт откатить вес; без RIR вес сохраняется.
- Weighted bodyweight: Epley считается по массе тела + внешнему весу, следующий внешний вес
  возвращается относительно массы тела на сегодня; чистый bodyweight без отягощения держит цель.
- Исход упражнения выбирается в live workout (Normal / Mental stop / Physical limit / Pain),
  сохраняется в тренировке и читается политикой на следующей сессии.
- Политика сохраняется в плане; старые политики не меняются.

### Ссылки

- Коммит: `98c5ce60c`.
- Upstream: #1661.
- Спека: `2026-12-03-rir-next-load-policy-design.md`.

### Проверка

- `rir.test.js`, `progression.rir.test.js`, progression/config suites; полный frontend suite,
  build, 25 locales.

---

## 2026-12-03 — weigh-ins say where they came from

### Причина

Рядом с весом был только значок сердца, поэтому Health Connect, Apple Health, часы и импорт
выглядели одинаково. Ручной вес не отличался от автоматического.

### Исправление

- В строке взвешивания рядом со временем показывается источник: Health Connect, Apple Health,
  Watch или Import.
- Ручное взвешивание остаётся без метки.
- Метка входит и в aria-label удаления, чтобы две записи за день не звучали одинаково.
- Coach action cards и preview одноразовой тренировки показывают название упражнения на
  языке приложения, а не английское имя каталога; стабильный id не меняется.

### Ссылки

- Коммит: `9144d5438`.
- Upstream: #1647 (часть 21c).
- Спека: `2026-12-03-weigh-in-coach-names-design.md`.

### Проверка

- `sheets.weighin-history.test.jsx`, полный frontend suite, build, locales.

---

## 2026-12-03 — start picker activities and calendar icons

### Причина

На rest/rotation-дне стартовый пикер не предлагал записать активность или восстановление.
Календарный фид выводил ключ иконки рутины (`figureStrength`) вместо понятного символа.

### Исправление

- На дне без запланированной тренировки пикер показывает «Log an activity» и «Log recovery»;
  они открывают существующие формы и не меняют ротацию.
- Календарный фид переводит ключи иконок в эмодзи; старые эмодзи проходят как есть.
- Строки добавлены во все 25 locale-пакетов; `pt-BR` fingerprint обновлён.

### Ссылки

- Коммит: `899bb6688`.
- Спека: `2026-12-03-small-ux-data-design.md`.

### Проверка

- `StartSheets.test.jsx`, `api/test/calendar.test.js`, полный frontend suite, build, locales.

---

## 2026-12-03 — session targets: edit the next session in the app

### Причина

Session targets уже читались тренировкой, но создать или изменить их можно было только через
`PUT /api/data`. В приложении не было ни списка, ни редактора.

### Исправление

- В рутине появилась строка «Plan next session»: выбор даты, упражнений, весов/повторов или
  секунд, отдыха, добавление подходов и разминок.
- Сохранение пишет только `S.sessionTargets`; рутина и прогрессия не меняются.
- Валидация идёт через существующий `checkTarget`; пустая цель и цель без рабочих подходов
  не сохраняются.
- Удаление помечает цель `off`, поэтому синхронизация видит изменение, а старт её игнорирует.

### Ссылки

- Коммит: `010b52d32`.
- Upstream: #1682.
- Спека: `2026-12-03-session-targets-screen-design.md`.

### Проверка

- `SessionTargetSheet.test.jsx` (создание и пустая цель), полный frontend suite, build,
  25 locales, source strings.

---

## 2026-12-03 — finish summary: update the routine from the workout

### Причина

Замены, удаления, добавления и порядок жили только в завершённой сессии. Чтобы закрепить их в
рутине, приходилось вручную повторять всё в редакторе.

### Исправление

- Finish summary показывает «Changed from your routine», если сессия отличается от плана.
- Превью перечисляет замены, удаления, добавления и смену порядка; `Update routine` записывает
  изменения в рутину, `Undo` возвращает её.
- Обновление затрагивает только `routine.ex`; история, PR и объёмы не переписываются.
- Добавлены helper `routine-update.js`, ключи локалей и тесты.

### Ссылки

- Коммит: `ca9d37fe1`.
- Upstream: #1408.
- Спека: `2026-12-03-finish-update-routine-design.md`.

### Проверка

- `routine-update.test.js`, `sheets.finish-update-routine.test.jsx`, session/routine suites;
  полный frontend suite, build, 25 locales, source strings.

---

## 2026-12-03 — rest-pause: activation set as the work set

### Причина

Плановый rest-pause строился как разминочный подход плюс одна строка bursts. Активация не
попадала в объём, записи и прогрессию, а сессия читалась против `sets`, поэтому всегда выглядела
короткой и вес не рос.

### Исправление

- Активация и bursts теперь одна рабочая строка: `60×10+4+3+3`.
- В плане задаются bursts 1–6, rest, total reps и «weight up at»; сумма растёт на одно повторение
  за чистую сессию, на верхней границе вес поднимается и сумма начинается заново.
- Три промаха подряд дают deload; per-side и старые `totalReps`-планы читаются совместимо.
- Тёплые подходы, plan share/print, Coach payload и подписи обновлены; `sets` для rest-pause
  больше не используется.
- Сохранены локальные правки: пирамиды, prescribed-веса и текущий двойной прогресс.

### Ссылки

- Коммит: `38f894500`.
- Upstream: #1253 / #1252.
- Спека: `2026-12-03-rest-pause-activation-design.md`.

### Проверка

- `rest-pause.test.js`, history/progression/session-start/warm-up/unilateral/failure/plan-share
  suites; полный frontend suite, build, 25 locales, source strings.

---

## 2026-12-03 — superset: optional rest between exercises

### Причина

В суперсете был только отдых после круга. Для перехода между тренажёрами нужен короткий
промежуток, не превращая суперсет в отдельные упражнения.

### Исправление

- Новый `sgGap` у группы: `A → пауза → B → отдых круга`.
- По умолчанию выключен, поэтому старые планы работают как раньше.
- Явный rest подхода (включая «No timer») сильнее перехода; пауза не сокращает уже идущий
  отдых и не сбрасывает поставленный на паузу таймер.
- Поле сохраняется в routine editor, active workout, plan share, session copy и импорте.

### Ссылки

- Коммит: `d3b3db4bb`.
- Upstream: #1656.
- Спека: `2026-12-03-superset-transition-rest-design.md`.

### Проверка

- `Workout.superset-scroll.test.jsx`, `Workout.hold.test.jsx`, `Workout.test.jsx`,
  `supersetFlow`, `superset-meta`, `session-routines`; полный frontend suite, build, 25 locales.

---

## 2026-12-03 — timed holds: add time, then weight

### Причина

У timed holds не было двойной прогрессии: можно было добавлять только время или только вес,
но не «дошёл до верха диапазона — поднял вес и начал диапазон заново».

### Исправление

- Новый policy `timeDouble`: диапазон `secMin..sec` в секундах, на верхнем значении вес растёт,
  а время возвращается к нижнему.
- Если вес не задан или это assistance-машина, остаётся обычный «Add time».
- Диапазон входит в план и в plan share; правка диапазона перезапускает прогрессию.
- Добавлены строки во все 25 locale-пакетов.

### Ссылки

- Коммит: `6c38a3b4b`.
- Upstream: #1622 / #1621.
- Спека: `2026-12-03-timed-holds-double-progression-design.md`.

### Проверка

- `progression.time-double.test.js`, `session-start.time-double.test.js`, существующие
  progression/session-routines/config-typing suites.

---

## 2026-12-03 — upstream port, first batch: workout correctness, leftovers and Hevy

### Причина

Из upstream 1.4.6 перенесены первые пункты первого эшелона: prescribed-веса отдельных подходов,
удаление последнего открытого подхода, swapped-out leftovers, рутина сессии из одних leftovers,
шаг гантелей/гирь и сравнение set trends, а также импорт Hevy.

### Исправление

- `WEIGHT_ORIGIN_PLANNED` сохраняет вес, заданный пирамидой или session target, при правке
  другого подхода; обычные подходы по-прежнему каскадируются.
- Удаление последнего открытого подхода завершает упражнение и переводит на следующее или
  предлагает закончить тренировку; часы и отдых не запускаются.
- `swapFrom` доезжает до сохранённой тренировки; `leftovers.js` больше не предлагает заменённое
  упражнение, а сессия из одних leftovers сохраняется под своей рутиной и получает её имя.
- `defaultIncrement` не даёт гантелям и гирям нижней части тела прыжок 5 кг; `setTrend` сравнивает
  веса в одной конвенции (на гантель / сумма).
- Hevy: одинаковые упражнения в разных суперсетах остаются отдельными entries, читаются
  `fat_percent` и обхваты, `distance_miles` переводится в километры.
- Hevy: строки с нечисловым/отрицательным весом или повторами отбрасываются с отдельным
  счётчиком в summary; drops отброшенного родительского подхода не приклеиваются к соседнему.
- Проверка поиска настроек: сезонная строка Advent calendar теперь входит в поиск, поэтому
  декабрьский прогон не падает.

### Ссылки

- Коммит: `0fa5e2108`.
- Upstream: #1679, #1676, #1675, #1684, #1683, #1678, #1689, #1666, #1589.
- Спеки: `2026-12-03-prescribed-set-weights-design.md`,
  `2026-12-03-last-set-removal-design.md`, `2026-12-03-leftovers-correctness-design.md`,
  `2026-12-03-dumbbell-progression-trends-design.md`, `2026-12-03-hevy-import-fixes-design.md`.

### Проверка

- `frontend`: 964 files, 10 693 tests passed, 11 skipped; `npm run build`; 25 locales in sync.
- Новые тесты на prescribed-веса, последний подход, swap/leftovers, set trends, шаг гантелей,
  Hevy-суперсеты и измерения.

---

## 2026-11-26 — релиз завис на логотипе; кардио-стоп на локскрине

### Причина

- В релизном APK `capacitor.plugins.json` перечислял `ClipboardPlugin` и `SplashScreenPlugin`,
  но Gradle-модули `capacitor-clipboard`/`capacitor-splash-screen` в этой сборке отсутствовали:
  релиз собрали после `git checkout` сгенерированных `capacitor.build.gradle` и
  `capacitor.settings.gradle`, без повторного `cap sync`.
- `BridgeActivity` падал с `PluginLoadException: Could not find class by class path:
  com.capacitorjs.plugins.clipboard.ClipboardPlugin` до запуска WebView, поэтому оставался
  системный splash.

### Исправление

- Сгенерированные `frontend/android/app/capacitor.build.gradle` и
  `frontend/android/capacitor.settings.gradle` приведены в соответствие с установленными
  плагинами (`clipboard`, `splash-screen`) и закоммичены.
- Пересобран подписанный release с `cap sync`; APK установлен поверх `ch.duartesantos.opengym`,
  приложение открывается на Home.

### Кардио-стоп

- `cardio-notification.js` больше не возвращает сам Capacitor-proxy из async-загрузчика: proxy
  thenable, и `await` пытался вызвать `CardioTimer.then()`. Плагин теперь лежит в обёртке
  `{ instance }`; ошибка из консоли тестовой сборки устранена.
- На MIUI стандартный `addAction` не показывался в ongoing-уведомлении. Уведомление переведено
  на компактную `RemoteViews`-карточку с живым `Chronometer` и кнопкой «Стоп» в одной строке,
  канал `cardio-timer-v2` с importance DEFAULT. Карточка не выше обычного виджета.
- `Log set` на workout-карточке для кардио-подхода берёт минуты из нативного `CardioTimer`
  (`startedAt`/`stopAt`), кладёт `min` в событие и очищает таймер. JS `toggle` пишет эти минуты
  в подход. Раньше подход закрывался без времени, хотя таймер шёл.
- `sh`/`bg` кардио-строки теперь проходят через `t('{0} min')`, а не шаблон с английским `min`;
  в русской шторке «1 мин».

### GIF/анимации в release

- Первый release после фикса плагинов собрали из `vite build` без
  `node scripts/catalogue/stage-media.mjs dist`, поэтому в APK не было каталога
  `exercise-media` (0 файлов), и вместо GIF были пустые блоки.
- Release пересобран с `stage-media` (13 109 файлов в
  `android/app/src/main/assets/public/exercise-media`), подписан и установлен; на экране
  «Упражнения» превью и анимация отображаются.

### Проверка

- Тестовая сборка: `CardioTimer.start` создаёт уведомление; кнопка «Стоп» в custom-карточке
  видна, нажатие на неё записывает `stopAt`, `consumeStop` возвращает `{ startedAt, stopAt, label }`,
  `CardioTimer.stop` убирает уведомление. Проверено на `ch.duartesantos.opengym.test`.
- `frontend/src/lib/cardio-notification.test.js` — proxy не await-ится, web остаётся no-op.
- Frontend: 963 файла, 10 653 теста, 11 skip; coverage 91.66 / 84 / 92.32 / 95.27.
- Android `assembleSideloadDebug` — BUILD SUCCESSFUL; финальная no-style карточка установлена
  и проверена на телефоне.

---

## 2026-11-25 — Пауза плана и стоп кардио с локскрина

### Что добавлено

- **Пауза плана.** `S.planPauses` — штампованная карта диапазонов (`from → { to, reason, note,
  holdProgramme, _ts }`), общий чистый ридер `api/coach/core/plan-pause.js` и обёртка
  `frontend/src/lib/plan-pause.js`. Плашка и лист есть в Plan, Home и Settings → План; «Продолжить
  сейчас» закрывает паузу вчерашним днём или томбстоуном, если она началась сегодня.
- Во время паузы молчат workout reminder и missed-day nudge на телефоне и сервере, недельный
  счётчик скрыт, серия не рвётся и не тратит заморозку, а неделя запущенной программы держится,
  если в листе включён `holdProgramme`. Тренировку пауза не блокирует.
- **Стоп кардио с локскрина.** `CardioTimerPlugin` + `CardioTimer` + `CardioTimerReceiver`:
  пока идёт кардио-таймер, в шторке висит ongoing-уведомление с кнопкой Stop. Нажатие на
  локскрине пишет `stopAt` в SharedPreferences, не открывая приложение; `consumeStop` при
  возвращении отдаёт точное время, и `useCardioClock.stop(stopAt)` записывает минуты в подход.

### Проверка

- `frontend/src/lib/plan-pause.test.js` — диапазоны, томбстоуны, перекрытия, недели, held weeks,
  запись/продолжение.
- Frontend: 962 файла, 10 650 тестов, 11 skip; coverage 91.63 / 83.98 / 92.28 / 95.24.
- API: 1 135 тестов; целевой `server-nudge-check` зелёный. Полный прогон один раз поймал
  инфраструктурный флейк wrapped-push (p256dh), повтор файла зелёный.
- Android: `assembleSideloadDebug` и подписанный `assembleSideloadRelease` — BUILD SUCCESSFUL;
  подписанный APK установлен поверх release на телефон.

---

## 2026-11-25 — Похвала после золотого месяца

### Что изменено

- Вместо «Золотой месяц. Можно и поклониться» Home показывает
  **«Отличные результаты. Ты достоен похвалы»**.
- Для профиля с `sex: female` — **«Ты достойна похвалы»**. Пол берётся из Settings → About you;
  если не указан, остаётся мужская форма, как и в таблицах силы.
- Фраза в виджете челленджей обновлена тем же правилом.

### Проверка

- `Challenges.test.jsx` проверяет мужскую, женскую и незаполненную форму.
- `widgets.test.js` и локали проходят.

---

## 2026-11-25 — Номер шкафчика у клуба

### Что добавлено

- В редакторе зала появилось необязательное поле **Номер шкафчика**.
- Home показывает отдельную карточку на каждый сохранённый клуб: заголовок — название клуба,
  внутри — редактируемый номер шкафчика без слова «необязательно» и с одной иконкой.
  Изменение сразу сохраняется в конфиг зала; карандаш открывает редактор, чтобы исправить название.
- Номер шкафчика у Check-in карты остаётся отдельным и работает как раньше.
- Удаление зала свайпом влево по строке в **Настройки → Твои залы**, как удаление подхода;
  перед удалением спрашивает подтверждение.
- После сохранения клуба, добавленного с Home, приложение возвращается на Home; из настроек —
  в список **«Твои залы»**, а не обратно на поиск.
- Если клубов нет, Home показывает карточку **«Добавить клуб»** и ведёт на добавление.
- Список клубов вынесен из «Напоминаний» в общий список настроек: **Настройки → Твои залы**.
- Кнопка карты в редакторе называется по сохранённой ссылке: **«Открыть в 2ГИС»**,
  **«Открыть в Яндекс.Картах»**, Google или Apple Maps.
- Если вставить в «Вставить карточку зала» только ссылку 2GIS/Яндекса, имя остаётся пустым:
  приложение не подставляет имя предыдущего клуба.

### Проверка

- `normGym` обрезает и ограничивает номер шкафчика до 12 символов.
- `GymReminder` и `page-layout` тесты проходят.

---

## 2026-11-25 — Поиск зала через 2GIS и Яндекс.Карты

### Что добавлено

- На экране добавления зала появились кнопки **2GIS** и **Yandex Maps**. Они открывают
  установленное приложение (universal link) или сайт с поиском по введённому запросу.
- **Paste a gym card** вставляет из буфера ссылку/текст карточки, разбирает название, адрес и
  координаты и открывает редактор зала. Если в ссылке нет координат, точка ставится по текущему
  местоположению, а пользователь может перетащить карту.
- Парсер понимает ссылки `2gis.ru` и `yandex.ru/maps/org/...`, share-текст вида
  `DDX Fitness Шараповский пр., вл2с3 https://...` и координаты `ll`/`pt`/`m`.
- В редакторе зала адрес теперь необязательное редактируемое поле; его можно заполнить из
  Яндекс-карточки или перетаскиванием карты/«Я здесь». Ссылка на карту сохраняется как `mapUrl`
  и открывает 2GIS/Яндекс/Google/Apple Maps в соответствующем приложении.
- API 2GIS/Яндекса не вызываются: только публичные ссылки и пользовательский буфер обмена.

### Проверка

- `gym-card.test.js` — 6 тестов ссылок и разбора карточек.
- `GymPasteSheet.test.jsx` — 4 теста вставки, предпросмотра и сохранения.
- `GymReminder.test.jsx` — существующие 30 тестов проходят.

---

## 2026-11-24 — Донаты: YooMoney вместо ссылок автора

### Что изменено

- Из Settings → About убраны кнопки **Buy Me a Coffee**, **Ko-fi** и **GitHub Sponsors**.
- Добавлена одна кнопка **YooMoney** со ссылкой
  [yoomoney.ru/to/410011458917290](https://yoomoney.ru/to/410011458917290), открывающаяся в
  браузере.
- В Google Play-сборке ссылка по-прежнему скрыта: правила Play требуют Play Billing для оплаты
  внутри приложения.
- Ссылки **Source code** и **NOTICE.md** в About теперь ведут на `dagov42/openGym`, а не на
  upstream.
- Обновлены `docs/FAQ.md` и `docs/APP_STORES.md`.

### Проверка

- `Settings.update.test.jsx`: APK/web показывают YooMoney, старые ссылки отсутствуют; Play
  показывает только рейтинг.
- `settings-pages.test.jsx`: строка YooMoney исключена из поиска настроек как внешняя ссылка.

---

## 2026-11-24 — Timer и Stopwatch в шапке тренировки

### Что добавлено

- `#1361` — frontend-часть: в шапке тренировки появились **Timer** и **Stopwatch**.
  Timer запускает обратный отсчёт на существующем rest-таймере, запоминает последнюю длину и
  показывает большое кольцо с −15 / +15 / Skip. Stopwatch считает время вверх, переживает
  перезагрузку и показывает время рядом с кнопкой часов в шапке. Оба ничего не записывают в
  тренировку.

### Проверка

- `WorkoutClock.test.jsx` — 13 тестов, `stopwatch.test.js` — 4 теста.
- Локальные строки добавлены во все 25 языков.

---

## 2026-11-24 — Копирование упражнения в другую рутину

### Что добавлено

- `#1466` — в настройках упражнения внутри Routine Editor появилась кнопка **Copy**. Она
  добавляет копию слота в конец выбранной рутины: подходы, повторы, вес, отдых, заметка,
  прогрессия и backups сохраняются. Ссылка на суперсет не переносится, потому что партнёр
  остаётся в исходной рутине.

### Проверка

- `copyExerciseToRoutine` покрыт тестами в `lib/routines.test.js`.
- Существующие тесты Routine Editor проходят.

---

## 2026-11-24 — Type a workout: тренировка текстом

### Что добавлено

- `#1541` — в History появилась кнопка **Type a workout**. Строки вида
  `Bench press 60x8, 60x8, 62.5x6`, `Squat 100kg 5x5`, `Plank 3x60s`, `Treadmill 20 min 3 km`
  разбираются и сохраняются через общий путь `log-workout`, с теми же лимитами, PR и проверкой
  дублей.

---

## 2026-11-24 — P0 из upstream-триажа: sync, батарея, Health, push

### Что перенесено

- `#1490` / `#1489` — профиль уходит на сервер gzip: 816 КБ → 92 КБ на каждый подход.
- `#1457` / `#1456` — экран гаснет после 15 минут бездействия, набор текста считается активностью.
- `#1459` / `#1458` — Android rest card обновляется раз в 5 секунд, а не каждую.
- `#1488` / `#1487` — Health-запись готовой тренировки переиспользуется между подходами.
- `#1494` / `#1493` — выход из аккаунта снимает push-подписку этого браузера.
- `#1453` — rest service вызывает `startForeground()` до остановки, даже если конец уже прошёл.
- `#1446` — зависший webhook одного профиля не блокирует доставки остальным.
- `#1529` — токен Cloudflare Access повторно читается из secure storage после старта.

### Проверка

- Frontend: 952 теста, 10 564 passed, 11 skipped; `npm test` полностью зелёный.
- API: 1 135 тестов, 1 130 passed, 5 skipped.
- Android: `compileSideloadDebugJavaWithJavac` и `RestCountdownPlanTest` — успешно.
- P1 `#1389` — не баг: счёт идёт по рутине; «Any workout» объединяет A/B-дни. `#1418`
  требует данных пользователя, в форке плановая карта ротации уже поддержана.

---

## 2026-11-18 — 1.4.10: фоновая загрузка обновления и горячие клавиши

Релиз `v1.4.10` (следующий патч после опубликованного `openGym 1.4.9`).

### Причина / что было сломано

- Шит прогресса обновления открывался с `locked: true`, а `downloadAndInstall` сразу открывал
  установщик. Скрыть окно и продолжить тренировку было нельзя.

### Исправление

- `downloadUpdate` и `installDownloadedUpdate` разделены; скачивание больше не запускает установщик.
- Прогресс-шит можно закрыть; загрузка продолжается в фоне.
- После загрузки: подтверждение «Установить / Позже». Во время активной тренировки вместо модалки
  показывается toast с действием «Установить».
- Проверка SHA-256 осталась на стороне Install plugin перед установкой.
- Горячие клавиши: `?` открывает список, `/` фокусирует поиск текущего экрана, Settings → About
  получил ряд «Keyboard shortcuts».
- Session length: Plan и preview показывают `≈N мин`; медиана последних пяти exact-сессий, до
  двух сессий — оценка по плану.
- «Свернуть подходы» в Cards/Focus: кнопка-переключатель, подходы остаются отмеченными; fold
  переживает уход с экрана и возвращение, «Показать подходы» разворачивает, данные не меняются.
  Сворачивается только блок подходов: изображение, описание и меню упражнения остаются открытыми.
  Скрытие и показ блока подходов идут с короткой анимацией высоты и прозрачности.
  Переводы `Collapse sets` и `Tick every set first` добавлены во все 25 пакетов.
- «Заменить в программе» в шите Swap: меняет и текущую тренировку, и слот программы; сеты, повторы,
  вес, правило и суперсерия переезжают на новое упражнение, история и редактор не затрагиваются.
  Переводы `Replace in routine` добавлены во все 25 пакетов.
- Суперсеты до 4: группа растёт из шапки и ⋯ меню, пятый участник получает тост, `Unpair` распускает
  всю группу, `Remove from superset` вынимает одного. Круги и импортированные группы не меняются.
  Переводы новых строк добавлены во все 25 пакетов.
- «Один подход без каскада»: настройка `Weight changes apply to the following sets` в Settings →
  Fine-tuning, по умолчанию включена; выключенная меняет вес только в выбранном подходе. Переводы
  добавлены во все 25 пакетов.
- Weekly sets: переключатель «Count main muscles only» в Ranges — подход считается один раз для
  основной мышцы, без доли вспомогательных. Плюс профильный «Rest between sides» для per-side reps
  и «Effort on warm-ups» при включённом RIR/RPE. «Ask for effort before ticking» спрашивает оценку
  перед отметкой рабочего подхода. Переводы во всех пакетах.
- Per-side больше не скрывает бренды (plan chips + workout chips). Health Connect получает
  измеренные сэмплы пульса рядом с тренировкой. Wear APK теперь имеет versionCode ниже
  телефонного, поэтому случайная установка на телефон не перезаписывает приложение (#1359).
- #1247: русские названия упражнений в sentence case — «Подъём на носки и фронтальное приседание
  с гирей»; имена собственные («Арнольда», «Смита», «Жиронде») сохраняют заглавную.
- Русские названия обновлены по колонке «Ваше название» из `2026-11-18-exercise-name-translations.xlsx`
  и странице CrossFit: «машина» заменена на «тренажёр», имена Смит, Скотт, Зоттман, Свенд,
  Поликвин, Паллоф, Арнольд капитализированы; CrossFit-упражнения взяты по ID.
- #1379: «Переход к следующему упражнению» — Off / после отдыха / сразу. «Сразу» двигает маркер
  по тику, отдых продолжает идти для законченного упражнения; старый переключатель читается как
  «после отдыха». Переводы четырёх строк во всех 25 пакетах.
- Stats: подписи периодов в карточках усилия и диапазонов больше не жёстко английские — русские
  `30 д`, `90 д`, `1 г`; переводы добавлены во все 25 пакетов.
- #1164: нажатие на часы отдыха открывает полноэкранный таймер с большим кольцом, −15 с, паузой,
  +15 с и Skip; колесо времени доступно с больших часов.
- #1193: Coach сохраняет пирамиды в payload, валидации, review и fingerprint плана.
- #1375: у кардио-подхода есть часы: ▶ запускает счёт, ■/тик/Finish записывает минуты (с округлением),
  время переживает reload и не считает паузы тренировки. Кнопка часов перенесена под цифровые
  блоки, в строку рядом с «Оценить».
- P2 #1378: web-контейнер слушает IPv4 и IPv6.
- P2 #901: Explorer группирует оборудование (Body weight, Free weights, Barbells, Machines,
  Cables, Bands, Balls & rollers, Cardio machines, Bench & bar, Other), группа раскрывается на
  свои виды; переводы новых строк во всех 25 пакетах.
- P2 #1265: цель на упражнение (вес + 3/6/12 месяцев) в шите упражнения: дата, прогресс от
  лучшего веса на момент постановки, недельный прирост до цели; `S.exGoals` синхронизируется.
  Единицы цели и строки «Единица веса» локализованы (`кг`/`фунт`); добавлен полный
  `exercise-desc/ru.js` — 5 632 перевода описаний.
- Оборудование, мышцы и части тела в тегах/чипах теперь в sentence case, а не Title Case:
  «Рычажный тренажёр», «С отягощением», «Петли для подвесных тренировок», «Тяжёлая атлетика».
- Кардио на экране тренировки: «Оценить» больше не наезжает рамкой на строку времени; в строке
  «в прошлый раз» минуты и скорость локализованы — `23 мин @ 10,5 км/ч`, единицы `км/ч`/`миль/ч`
  переведены во всех 25 пакетах. Единицы веса и объёма тоже переводятся: `кг` под прогресс-баром
  тренировки и в строках веса.
- Номер шкафчика на карточке зала: необязательное поле на check-in, показывается на Home для
  последней карты; хранится в `S.gymCards`, уезжает в backup/sync. Переводы во всех 25 пакетах.
- P0 из upstream-триажа: ссылка «Поделиться» использует origin своего инстанса и принимает
  `/r#…` с него; wake lock не гаснет после закрытия circuit player; live-калории и detail
  считают по MET активности, а не всегда по силовой. Переводы `≈ {0} kcal` во всех пакетах.

### Проверка

- `update.test.js`, `update.install.test.js`, `UpdateNotice.test.jsx`,
  `UpdateNotice.install.test.jsx`, `app-keys.test.js`, `ShortcutsSheet.test.jsx` — зелёные.
- Полный frontend: 924 файла, 10 384 passed, coverage 91.64 / 83.92 / 92.24 / 95.27.

---

## 2026-11-18 — 1.4.9: поиск по History, What's new, недавние рутины, Save to device

Релиз `v1.4.9`, release title `openGym 1.4.9`. Версии подняты до 1.4.9, Android `versionCode 51`,
iOS build 76. Standard APK по лицензии медиа; Plus/HD остаются в спеке до отдельной лицензии.

### Что вошло

- History search: поиск по тренировкам, упражнениям и заметкам, фильтры типа, месяца и PR.
- What's new: шит после обновления и постоянный ряд в Settings → About.
- Recent routines: до пяти недавних рутин в Start picker без дублей.
- Save to device: системный выбор папки/файла на Android (SAF) и iOS (Files picker); share остаётся.
- CI: `npm test` проверяет coverage, CI и локальный порог совпадают; тест смены пароля больше не
  ловит ложный 429.

### Проверка

- `node scripts/ci/release-check.mjs v1.4.9` — зелёный.
- Frontend: 923 файла, 10 378 passed, coverage 91.64 / 83.92 / 92.24 / 95.28.
- Release assets: `openGym-1.4.9.apk`, `.apk.sha256`, `SHA256SUMS`, `SHA256SUMS.asc`.

---

## 2026-11-17 — fork-status, чек-лист синхронизации и reality pass по спекам

PR форка: [#1](https://github.com/dagov42/openGym/pull/1). Спека:
`docs/superpowers/specs/2026-11-16-fork-operations-design.md` (B и C; A закрыта ранее в
тестовой гигиене).

### Причина

- `fork-status` и чек-лист синхронизации были согласованы, но не реализованы: сравнение с
  upstream делалось вручную по журналу.
- Спеки писались 2026-11-16, до реализации. После переноса плана в `FORK_ROADMAP.md` индекс
  спек всё ещё ссылался на `FORK_CHANGELOG.md`; порядок в индексе и в «Порядке» roadmap
  разошёлся; статусы не отражали сделанные Windows-тесты и fork-status.
- В `csv-mapper` и `single-set-weight` не были описаны последствия для sync, API-токенов и
  merge, а решение по локализации новых строк нигде не было зафиксировано.

### Исправление

1. **`fork-status`:** `scripts/fork/upstream-status.mjs` — read-only, четыре секции (upstream
   без форка, merged PR с пересечением файлов, локальные коммиты, вероятные конфликты),
   `--fetch`, `--json`, `--base`; точка синхронизации читается из `FORK_CHANGELOG.md`.
   Тесты: `scripts/fork/upstream-status.test.mjs` (15). Чек-лист: `docs/dev/FORK_SYNC.md`.
2. **Индекс спек:** ссылки на план теперь ведут в `FORK_ROADMAP.md`; `Order` совпадает с его
   «Порядком»; `fork-operations` помечен как сделанный; UX-кандидаты без спек — там же.
3. **Локализация:** решение записано в индекс и обе спеки — новые строки только по-английски
   через `t()`/`tn()`, пакеты локалей в PR фичи не правятся, непереведённое падает на
   английский; заголовки импортируемого файла — данные и не переводятся.
4. **csv-mapper:** `S.csvMaps` — stamped map (`csvMaps` в `STAMPED_MAPS` обоих sync-слоёв и
   parity-тест), merge по подписи, удаление — stamped tombstone; токенам доступно только
   чтение как настройка; открытые вопросы закрыты.
5. **single-set-weight:** `S.weightCascade` — обычная настройка (`edited.weightCascade`,
   последнее изменение целиком); токенам только чтение; строки через `t()`.
6. **Roadmap/README:** `fork-status`, чек-лист и тестовая гигиена отмечены сделанными;
   `scripts/README.md` получил раздел Fork maintenance.

### Проверка

- `node --test scripts/fork/upstream-status.test.mjs` — 15/15.
- `node scripts/fork/upstream-status.mjs` и `--json` на текущем репозитории: точка
  синхронизации `0b8eaa1f0`, 139 локальных коммитов, 0 upstream-коммитов и 0 конфликтов по
  локальным ref'ам (без `--fetch`).
- Ссылки в индексе проверены скриптом, все файлы существуют; `git diff --check` чист.

---

## 2026-11-17 — 1.4.8.1: кнопка проверки обновлений

Релиз `v1.4.8.1` (без префикса `fork-`), PR форка [#1](https://github.com/dagov42/openGym/pull/1).

### Причина

- Кнопка «Проверить обновления» не ходила в сеть: `checkForUpdate()` кэширует ответ на всю
  сессию (`maxAge = Infinity` по умолчанию), и открытие About, и сама кнопка переиспользовали
  кэш. Он заполнился до публикации 1.4.8, когда `/releases/latest` был `v1.4.6`.
- `compareSemver` читал только три числа, поэтому `1.4.8.1` не отличался от `1.4.8` и не
  предлагался как обновление.

### Исправление

- `Settings.jsx`: `checkNow()` вызывает `resetUpdateCheck()` перед `checkForUpdate()`, так что
  тап по строке действительно опрашивает GitHub.
- `update.js`: `compareSemver` сравнивает все присутствующие компоненты, включая четвёртый.
- Версия `1.4.8.1` везде: frontend/api (package.json и lock-файлы), Android (`versionCode 50`),
  iOS `MARKETING_VERSION`, Garmin `manifest.xml`; iOS build `75`.

### Проверка

- `update.test.js` (сравнение 4 частей) и `Settings.update.test.jsx` (кнопка сбрасывает кэш) —
  зелёные.
- `release-check` для `v1.4.8.1`: все версии совпадают. Первый прогон CI поймал расхождение
  Garmin-версии (`garmin/check.mjs`), исправлено следующим коммитом.
- Тег `v1.4.8.1`; GitHub release `v1.4.8.1` опубликован. APK/AAB ещё не загружены, `Release
  files` красный до `scripts/android/upload-release.sh v1.4.8.1 <out>`.

---

## 2026-11-17 — четыре фикса и тестовая гигиена на Windows

Ветка `integration`, PR форка: [#1](https://github.com/dagov42/openGym/pull/1).
Коммиты: `c1d03bee9` (гигиена тестов), `e7879871b` (Coach), `1302639e8` (media),
`ff80dd325` (assisted), `37b902a4b` (log-workout), `c21149be6` (release 1.4.8).

Релиз: версия **1.4.8** во всех местах, тег `fork-v1.4.8` на `c21149be6`; `tests-ok` и
Release check зелёные. GitHub release `v1.4.8` опубликован с notes из `CHANGELOG.md`.
Ассеты ещё не загружены: `Release files` красный, APK/AAB нужно собрать на релизной машине и
залить `scripts/android/upload-release.sh fork-v1.4.8 <out>`; после этого проверка станет
зелёной.

Форк развивается самостоятельно: PR в апстрим отдельно не ведутся (открытые пробные
PR #1339–#1342 закрыты), все фиксы остаются в `integration`.

### Причина / что было сломано

- **Windows-тесты.** Оболочка экспортирует `NODE_ENV=production`, из-за чего React не
  отдаёт `act`, `import.meta.env.DEV` ложен, а `import('node:fs')` в happy-dom падает с
  `No such built-in module: node:`. Плюс устаревший CRLF-чекаут ломал сверки «байт в байт»,
  а проверки путей/POSIX-прав падали на Windows.
- **Coach (#1290).** Повтор запроса после обрыва срабатывал только до получения ответа;
  если соединение рвалось при чтении, когда ещё ничего не пришло (`got === 0`), job падал
  без повтора.
- **HEIC (#1268).** Бренды `avci`/`hevc` и бренды в верхнем регистре не распознавались, а
  `avci` подменялся на `image/avif`.
- **Assisted (#1222).** `build.mjs` терял поле `assisted`, поэтому `isAssisted('3235')`
  (cable assisted inverse leg curl, оборудование `cable`) возвращал `false`.
- **log_workout.** Reps-запись сохранялась без явного `mode`, и после переклассификации
  упражнения в cardio (скакалка, #1296) старые reps-строки читались как cardio с нулём минут.

### Исправление

1. `NODE_ENV=test` выставляется до разрешения Vite-конфига (`VITEST`), пути сравниваются
   как POSIX, POSIX-права проверяются под `win32`-гардом, а тесты, которым нужен POSIX или
   `sh`, помечены `skipIf(win32)` с комментарием. Политика LF — в `.gitattributes`.
   Подробности и список скипов: `docs/dev/WINDOWS_TESTS.md`.
2. Ретрай вынесен в общий `retryAfterDrop`: второй catch при `got === 0` делает тот же
   единственный повтор, бюджет и дедлайн общие (повтор получает остаток таймаута).
3. Полный список брендов ISO/IEC 23008-12, HEIF сравнивается без учёта регистра,
   `avci` → `image/avci`.
4. `build.mjs` пишет `assisted: 1`, `assistedShape` доверяет явному флагу, `3235.json`
   получил `"assisted": true`, `exercises-data.js` пересобран.
5. `log-workout.js` пишет `mode: 'reps'` рядом с уже существующим `mode: 'time'`.

### Проверка (CI и локально)

- Локально: frontend — 10 237 тестов, 0 стабильных падений, 11 skip (1 известный флейк
  `GymReminder` под нагрузкой); api — 1 100 тестов, 0 падений, 5 skip; mcp — 172 теста,
  0 падений, 1 skip. Целевые тесты четырёх фиксов: 422 frontend + 65 api — зелёные.
  `node scripts/catalogue/build.mjs --check` — up to date.
- CI GitHub Actions на `37b902a4b`: `frontend`, `api`, `mcp`, `catalogue`, `images`,
  `report`, `tests-ok`, `gate`, `changes` — success; `cla` — failure (бот CLA в форке не
  валидирует коммиты); android/routines/device-archive/simulator/ui-tests — skipped.

---

## 2026-11-16 — синхронизация с upstream и перенос багфиксов

Базовая точка: `0b8eaa1f0` (v1.4.6 форка). Итог: `020f09731`.
Всё влито в локальную ветку `integration`, запушено в `fork/main`.

### 1. Слияние upstream `release-1.4.6` (44 коммита)

Один merge-конфликт — `frontend/src/views/Settings.jsx`: оставлен локальный
`askToUpdate` и добавлен upstream `layoutSheet`.

Что пришло и какие баги закрывает:

| Что | Баг / эффект до фикса |
|---|---|
| Экран упражнения: отступ между фото/видео и описанием | Текст прилипал к медиа (#1260) |
| Stats: planned sets ротации | Плановые подходы не следовали недельной цели (#1249) |
| Per-side на узком экране | Строки Left/Right уезжали за экран при ширине < 480 px (#1239) |
| Home/Stats: карточки | Нельзя было скрыть, свернуть и переставить карточки (#1119) |
| API-токены | Токен с правом чтения отдавал gym check-in карточки (#1179) |
| Android: overscroll и скроллбар | Приложение «резинило» и показывало веб-скроллбар (#1177) |
| Calendar feed | Списки читались повторно, иконка рутины обрезалась (#1203) |
| Screen readers: body map | Немая карта мышц не сообщала, какие мышцы показывает (#1230) |
| Screen readers: графики | График не описывал, что показывает и где проходит линия (#1228) |
| i18n(id) | Неодушевлённые местоимения, зальные термины, Apple ID, copy часов (#1238) |
| i18n(bn) | Новые строки в фамильярном/разговорном стиле (#1234) |
| Android pairing | Недоступный сервер показывал чужую ошибку вместо сетевой (#870) |
| «Добавить несколько» на iPhone | Открывалась цифровая клавиатура вместо полной (#926) |
| Garmin | Добавлены fēnix 9 и ещё 29 моделей, 118 продуктов |
| F-Droid | R8 уменьшает код сборки |
| Релизы | Проверка, что у каждого APK есть checksum, и что `SHA256SUMS` с ним согласен |
| Routines service | Повтор Telegram-уведомления при сбое, другие языки в конце списка |
| Тесты | CardioWeek больше не зависит от UTC-даты |

Дополнительно upstream в этой ветке уже влил наши PR:
**#1254** (репозиторий релизов), **#1246** (CSV-импорт за день), **#1241**
(голосовые подсказки), **#1223** (checksum из `SHA256SUMS`), **#1227**
(FitNotes и дюйм в названии), **#1221–#1146** (coach/settings мелочи).

Коммит: `d174a5895`.

### 2. Перенесённые PR из `main` (cherry-pick)

| PR | Что исправлено |
|---|---|
| #1277 | RIR-счётчик снова показывает кнопку «+» (issue #1266). Коммит `e60d3660b`. |
| #1248 | PR-бейджи в истории сессии совпадают с записями подходов. Коммит `26f3e3bb7`. |
| #1132 | Hevy CSV: AM/PM время, секунды, верхний регистр маркера, 12-часовые границы. Коммиты `9fdf201af`…`a31448283`. |
| #1116 | Stats: «Your year» показывает каждый год с тренировками, а не только 4 последних. Коммит `4101df1c6`. |
| #1128 | iOS Safari/PWA: фоновая музыка приглушается (ambient), а не прерывается. Коммиты `9e6e8b814`, `71c70b26f`. |
| #1298 | Два гонки часов в тестах, из-за которых падал CI на чужих PR. Коммит `e2722085c`. |
| #1274 | Синхронизация часов: доходят все рутины, а не только первые восемь. Коммит `735230a44`. |
| #1291 | Android: неиспользуемые файлы библиотек не попадают в APK. Коммит `f095764f7`. |
| #1150 | MCP: разрешён обычный HTTP к приватным LAN-адресам. Коммит `698d64782`. |
| #1261 | «Сохранить как рутину»: планируются drop-sets и per-side подходы. Коммиты `8cc7e243d`, `7ed2c7262`. |
| #1213 | Настройки упражнения сохраняются при любом закрытии шторки; переключение единиц не считается правкой. Коммиты `521771a86`…`5d460c460`. |
| #1099 | MCP `muscle_balance` принимает окно `from`/`to`. Коммит `2bcff641c`. |
| #1205 | MCP `get_measurements`: замеры тела с динамикой. Коммит `48817a5b3`. |
| #1060 | AI Coach: провайдер Anthropic принимает base URL (Z.ai GLM и другие Messages-API). Коммит `7df3c3f5c`. |
| #1061 | Импорт CSV Anneal: timed-подходы, флаг warm-up, фунты. Коммит `eae195057`. |
| #1097 | История workouts показывает зал, где была тренировка. Коммит `55d6236c2`. |

**Не переносил:** #1118 (Finish summary «next time»). В нашей ветке уже есть
более полная реализация той же проблемы из 1.4.6 (pyramid, bands, holds, night QA),
поэтому простой вариант из PR был бы регрессией.

### 3. Локальные фиксы поверх PR (баги в самих PR)

| Что | Симптом | Исправление | Коммит |
|---|---|---|---|
| #1132 | Любой 24-часовой Strong-импорт ломался: `18:05` читалось как «18 PM», а `12:20 AM` превращалось в полдень. PR путал группы секунд и AM/PM в `parseWhen`. | Последние два аргумента `calendarDay` поменяны местами в четырёх местах. | `9efaf08e8` |
| #1205 | `get_measurements` отсутствовал в `TOOL_NEEDS`, поэтому scoped-токены не видели инструмент. | Добавлен scope `measurements`/`view` в `mcp/src/server.js`. | `020f09731` |

### 4. Проверка

- **frontend:** `10201 passed`, падают те же **33** теста, что и на baseline
  `0b8eaa1f0`. Это не регрессии: тесты требуют `NODE_ENV=test` (в окружении
  выставлен `production`, и React-production не экспортирует `act`), плюс
  несколько проверок ассетов/нативных исходников на Windows.
- **api:** `76/76`.
- **mcp:** `171/172`; единственное падение `state.test.js` — `chmod` на Windows,
  воспроизводится на baseline.
- **vite build:** успешно.

### 5. Что осталось на следующий раз

Крупные серии upstream не тянул поштучно: Routines 1–5/5 (#1212–#1232),
Modules (#1235, #1237), Glass (#1155), Skills (#1245), Rest-pause (#1253),
Lift goals (#1265), watch-драфты (#1279–#1301). Их логичнее забрать следующим
релизом upstream целиком.

Актуальные issue для проработки: #1247 (русский Title Case), #1296 (скакалка
не считается кардио), #1268 (HEIC на iPhone), #1290 (Coach рвёт соединение в фоне),
#1251/#1297 (OAuth MCP), #1294/#1295 (Garmin).

---

## 2026-11-16 — исправления критичных issue

### #1296 — скакалка не считалась кардио

**Причина.** У rope-упражнений в каталоге `bodyPart: "full body"`, а `isCardio`
проверял только `bp === 'cardio'`. Поэтому `log_workout` отклонял минуты
(«this one takes reps or seconds»), а недельный cardio total игнорировал
записанные секунды.

**Исправление.** Восемь rope-упражнений переведены на `bodyPart: "cardio"`:
`2612`, `3675`, `3676`, `3677`, `3678`, `3885`, `4829`, `5038`. Пересобраны
`exercises-data.js`, coach library и browse-страницы каталога. `6100`
(bodyweight skipping, без скакалки) остался сетами/повторами.
`cardio-reps.test.js` обновлён под новое поведение.

**Заодно.** `scripts/catalogue/validate.mjs` теперь знает поле `assisted`
(появилось в #1222, из-за него `build.mjs --check` падал на `3235.json`).

### #1268 — iPhone отклонял фото из библиотеки

**Причина.** `sniffKind` узнавал только часть HEIF-брендов. 10-битный HEIC
(`heix`), HEVC-последовательности (`hevx`, `hevm`, `hevs`), `mif2`, `avci`
и бренды в верхнем регистре возвращали `null`, и `ingestMediaFile` кидал
`MediaError('type')`. Тот же код используется аватаром.

**Исправление.** Полный список брендов ISO/IEC 23008-12 плюс `avci`, а HEIF
сравнивается без учёта регистра. Тест добавлен в `media-sniff.test.js`.

**Ограничение.** DNG/ProRAW браузер по-прежнему декодировать не умеет: такой
файл даст «unreadable», а не «type». Для обычных HEIC/AVIF из фотоальбома
путь открыт.

### #1290 — Coach обрывал соединение при уходе в фон

**Причина.** Транспортная ошибка при долгом ожидании ответа провайдера
(`Software caused connection abort` после ~63 с) сразу завершала job, хотя
запрос мог быть оборван транзиентно (смена сети, NAT, уход приложения в фон).

**Исправление.** Один повтор запроса, если соединение оборвалось после ≥ 5 с
ожидания и job не отменён. Мгновенные отказы (DNS, unreachable) не ретраятся,
чтобы не удваивать ожидание. Тесты в `api/test/adapters-http.test.js`.

### #1251 — ChatGPT-коннектор отклонялся

**Причина.** CIMD-документ ChatGPT объявляет
`token_endpoint_auth_method: "private_key_jwt"`, но перечисляет `none` в
`token_endpoint_auth_methods_supported`. Сервер принимал только `none`.

**Исправление.** Публичным считается клиент, у которого declared `none` **или**
`none` есть в списке поддерживаемых методов. Клиент только с `private_key_jwt`
по-прежнему отклоняется.

### #1297 — Gemini не регистрировался (DCR)

**Причина.** `registerClient()` ограничивал `redirect_uris` пятью адресами,
а Google присылает шесть (по одному на surface).

**Исправление.** Лимит поднят до 10, как у client metadata document; сообщение
об ошибке обновлено.

### Проверка

- **frontend:** `10203 passed`; падают те же 33 pre-existing теста, что и на
  baseline (ассеты, CSP, нативные исходники, Windows).
- **api:** целевые `oauth.test.js` + `adapters-http.test.js` — `80/80`.
  Полный набор на Windows содержит известные environment-падения (права
  файлов, copy-sync), не связанные с этими правками.
- **catalogue:** `validate.mjs` — OK (6554 записи), `build.mjs --check` — OK.
- **vite build:** OK.

### Не брали в этот заход

- **#1247** (русский Title Case) — не критично и требует отдельного UX-решения
  (сейчас CSS `capitalize` поднимает предлоги).
- **#1255**, **#1294**, **#1295** — нативные Apple Watch / Garmin, нужен девайс.
- **#1264** — Android print/PDF, нужен разбор WebView.
- **#1263** — нет описания, только скриншот.

---

---

## План фич

Перенесён в [FORK_ROADMAP.md](FORK_ROADMAP.md). Схема версий: [FORK_VERSIONING.md](FORK_VERSIONING.md).
Здесь остаётся история синхронизаций с upstream и исправлений.
## 2026-12-18 — Coach gets saved energy, goals and the weight corridor

- Add a shared, allowlisted Coach energy module: 28-day `energyContext` with known-active
  averages, daily `workoutActiveKcal` / status, coverage, user-only targets and null-safe
  remainder. `ask`/`review`/`adapt` use the current day; `debrief` pins `asOf` to its workout day.
- Workout snapshots now ride into `cleanWorkout`/`compactWorkout`; `energyGoal` is a synced optional
  setting with a Settings → Units sheet, and can be filled by a bodyweight-scoped API token.
- Add `bodyweight.rateGoal` + a 21-day least-squares `trend` (`perWeek`, `pct`, `unit`, `status`)
  to Coach payloads. Prompt rules explain estimates, missing snapshots, total-basis exclusion and
  when not to call a trend. Generated Coach assets are rebuilt.
## 2026-12-18 — Bounded openNutrition block in Coach, with its own consent

- Add `nutrition` as an optional Coach category, off by default, described by the same list
  that gates the payload. Turning it on asks for a fresh provider consent scoped to
  `nutrition-v1`; an older provider yes does not cover food.
- `nutritionForCoach` lives next to the other device bridges, refreshes the exact 28-day range,
  then sends only allowlisted daily kcal/protein/carbs/fat, targets and complete-day averages.
  URL, token/hint, fasting, meal names, notes and protein-meal counts stay local.
- Pass the block through local and server review/ask/debrief/adapt jobs (in memory only), clean
  it again at enqueue and in the shared payload builder, pin debrief to its workout day, and
  drop it before failing an oversized payload. The consent sheet explains the extra scope.
- Refresh coalescing is now per range, so a 28-day Coach request cannot join another in-flight
  14-day fetch and believe it covered the wider window.
## 2026-12-18 — Energy-target adapt uses the app's own projection

- Add `projectWorkoutEnergy(S, active, changes, constraints)`: it clones the running session,
  applies validated adapt changes, and uses the same met-v1 estimator. Open cardio minutes add
  projected time and kcal; strength set/rep/weight changes add no invented energy. It reports
  before/after kcal and minutes, raw time over the 3-hour cap, target gap and feasibility.
- `adapt` can now carry `focus.reason: 'energy'` plus a bounded app-computed
  `focus.energyTarget`. The energy chip computes the current projection and target; if there is
  no goal or timer, it explains why it cannot run.
- Add the `cardio` adapt change (`min`, optional `speed`) to the schema, validator, apply handler,
  history log and proposal title. Only open rows of an existing cardio entry can change. The
  proposal shows the ticked-change before/after forecast, warns when the target is still short,
  blocks apply when the raw projected duration is over the session limit.
- Coach prompt explains the energy reason and that strength changes do not earn kcal claims.
## 2026-12-18 — Device pass on Android: Stats energy card and delta sign

- Register the `energy` card in `PAGES.stats` so `Arranged` actually draws it; the first APK
  reachability pass caught the chart missing because unknown layout ids are ignored.
- Show the minus sign on a negative change from the previous available energy point.
- Device checks passed for Settings → Units (kcal/kJ, Energy goal), Stats Body, the energy
  tooltip (date, kcal/kJ, estimate, body weight) and Finish's Active energy tile; the finished
  workout saved `energy` with `source: estimate`, `basis: active`, `method: met-v1`.
## 2026-12-18 — Stats section tabs for long translations

- Use the segmented control's scroll variant for the Stats index: each tab takes its label width
  and the row scrolls sideways on a narrow phone. Equal-fifths sizing squeezed the Russian
  "Упражнения" into its neighbours and made the highlight cut across words.
- Add a regression assertion for the scroll-safe Stats tab row.
## 2026-12-18 — Goals density toggle and Russian adjective forms

- Use the scroll segmented control for the Goals Normal/Compact toggle so each Russian label
  keeps its own width and the highlight follows the selected segment instead of splitting the
  old track in half.
- Correct Russian `Normal` from the adverb «Обычно» to «Обычный»; `Compact` was already
  «Компактный». Add the Goals toggle class to its UI test.
## 2026-12-18 — Goals empty state and form localization

- Do not give the Goals list the `is-compact` frame when there are no visible goals; the empty
  bounding div was painting a stray line under the toolbar.
- Translate the Add goal sheet title and the four goal-type option labels in all locale packs
  (`New goal`, `Weight for reps`, `Reps at a weight`, `Hold duration`), using literal `t()` calls
  so the source-strings check sees them. Russian forms are «Новая цель», «Вес на повторы»,
  «Повторы с весом» and «Длительность удержания».
## 2026-12-18 — Keep exercise figures right-anchored, aligned by first digit

- Keep the exercise-progress numeric column at its old right edge, with a 6ch reserved block
  and left-aligned text inside it. `130×5`, `130×7`, `120×10` and `120×5` now share
  the same first-digit start without moving the column back next to the date.

## 2026-12-18 — Stable Muscles controls when switching Done/Planned

- Stop the Completed/Planned segmented control growing into the freed space when the period menu is absent; its width now follows its labels in both modes.
- Give the `.mus-week` navigation row and the `.mus-cap` caption row the same 36px minimum height and margins, so the body map and bars no longer jump vertically on mode switch.
- Give the controls row a shared 34px minimum height as well (the period button is 33.41px, the segmented control 32px), so the remaining 1.42px map jump disappears.

## 2026-12-18 — Independent ranges for Body weight and Energy

- Give the Energy per workout card its own `energyRange` state instead of sharing the Body weight `range`. Switching the weight chart period no longer changes the energy chart period; add a regression test and verify the two controls independently.

## 2026-12-18 — Energy summary stays readable

- Keep the Energy per workout value and its unit on one line (`white-space: nowrap`). Let the summary row wrap so the coverage caption moves below as one block when a long value in kJ or kcal does not fit, instead of splitting both texts across lines. Verified on device with a long kJ value.

## 2026-12-18 — History filters by exercise and date

- Port #2024: History can filter by exact exercise and inclusive date range, combined with the existing text search, type, month and PR filters. The header shows the number of matching workouts and clearing filters restores the full list.
- The exercise picker uses the retained name of a missing custom exercise and searches aliases; extra-set blocks are included in both the exercise filter and its options.
- Verified with the History filter, search and paging tests: 16 passed.

## 2026-12-18 — Note formatting and links, first formatting PR

- Port #2130 (the first of the stacked Notes PRs): bold, italic, strike-through and bullet lists render in notes through the shared `note-format.js` parser and `NoteText`, with raw markers left literal when they do not close. React output only, no HTML.
- Coach payload, Strava, CSV/text exports, PDF and print, Workout, Focus, Journal, routine editor and trainer screens show formatted notes or strip the markers for plain-text outputs. The MCP reads set and routine notes as plain text.
- The formatting contract is covered by `api/test/note-format.test.js` plus the changed frontend/API/MCP tests; #2131 and #2132 stay in the roadmap as the next stacked PRs.

## 2026-12-18 — Calories burned in the performance report

- Port #1764: the report has a Calories burned card with the change against the prior stretch, an estimate/measured marker and a coverage line when only some workouts have energy; workout rows and one-workout PDFs show their figure, and cardio entries show their own estimated kcal.
- Adapted to this fork's saved energy snapshots: active snapshots are used first, total-basis snapshots never become active calories, and an older workout without a snapshot falls back to the same estimate as the app's energy code. The report keeps the snapshot's body weight.
- Locale strings added to 28 packs; pt-BR inherits and the fingerprint test is refreshed. Tests: report, active-energy, pt-BR locale and Stats 68 passed.

## 2026-12-18 — Tappable links in notes, second formatting PR

- Port #2131 on top of #2130: notes render [text](https://...) and bare http(s) URLs as safe links, opening through the shared cleanUrl/openExternal path. Only http and https are linked; lookalike text, empty labels, control characters and nested links stay literal. Link scans are bounded on long notes.
- Links stay out of tappable rows and clamped summaries. Text exports, Coach data, Strava, webhooks and MCP keep the link text without markup. Short routine notes get links too.
- Tests: API note parser/integrations 41 passed; frontend NoteText, note colour, day notes and routine notes 38 passed.

## 2026-12-18 — Warm-up rest by load

- Port #2009: Settings > Workout > Rest between warm-ups gains By warm-up weight: light under 60 %, mid 60–79 %, heavy 80 % and up, with editable default 45/60/90 s. Every tier is capped at the exercise work rest, and the last warm-up still rests the work rest.
- The profile setting is S.warmupRestTiers; an exercise's own warm-up rest or no timer still wins. The timing covers the workout, auto holds and MCP preview_session; get_routine explains the rule, and create_routine/update_routine accept warmup_rest_sec (seconds, 0, or default).
- Tests: supersetFlow, auto-holds, routine-write, Settings/Workout and MCP warm-up rest tests pass.

## 2026-12-18 — Choose the muscles in weekly targets

- Port #1866: the Weekly sets per muscle editor can remove a muscle and add any other counted muscle (traps, serratus, forearms, obliques, lower back, adductors, hip flexors, shins). Added muscles start at 4–12 sets and keep saved ranges when removed and re-added; Back to the defaults clears the list and ranges.
- The optional S.weeklyMuscles setting stores only differences from the defaults. Stats Muscles (Completed and Planned) and the Home line follow it, while the existing Count main muscles only switch still chooses whether supporting muscles count.
- Two new strings in 28 locale packs; pt-BR inherits and its fingerprint is updated. Tests: muscle-targets, WeeklySets, Stats redesign, pt-BR 43 passed.

## 2026-12-18 — Coach week changes can reschedule several days or routines

- Port #2069: a week change accepts an array of routine ids for a combined day and, without a weekday target, a map of weekday to value to change several days at once. Old scalar ids, rest and null keep working; before is normalized to the same shape.
- Summary consistency is now validated: a review that claims a day holds a routine the applied changes do not put there goes back for repair; ask keeps its answer prose. The review prompt and generated prompts are in sync, and the frontend change preview/current value/title handles arrays and week maps.
- Tests: API validate 75, ask-actions 6, frontend Coach 88 passed; prompt asset check passed.

## 2026-12-18 — Keep the Coach review prompt under its size limit

- The #2069 week-change rules pushed the generated review system prompt to 20 432 characters, over the 20 000 limit the tests enforce. Shorten only the new week paragraph, table row and summary rule; the meaning stays, and the prompt is 19 942 characters.
- Regenerated `api/coach/core/prompts.js` with build-coach-assets.mjs. Tests: coach-adapt, validate and ask-actions 92 passed.

## 2026-12-18 — Fix last-session carries and activity legend wording

- "Your last session" now carries the number of completed work sets and their exact weights from the previous workout. With progression off it opens the same rows; automatic working steps no longer replace them with a generated ascending ladder. The count also follows the previous workout when working steps are switched off.
- The Activity heatmap uses the same generic Less / More legend for both Time and Volume instead of Less time / Less volume and More time / More volume.
- Tests: session-start suites, auto-steps and Heatmap 150 passed.

## 2026-12-18 — Next roadmap batch: language, one-rep max, progression copy, plates and compact notes

- Port #2031: the language picker is alphabetical by each language's own name using one fixed collator; LANGS keeps its original order.
- Port #2026: the library one-rep max calculator appears only for exercises whose catalogue default mode is reps; timed, distance, cardio and assisted exercises no longer show it. The plank still opens as Time and can be switched to Reps.
- Port #2025: fractional numbers in progression guidance use the app language's decimal separator, so Spanish shows 1,25 while English keeps 1.25. Saved training values are unchanged.
- Port #1958: runs of the same plate collapse to a count in load text, per-side text and add/strip hints: (10) 45 + 25, +(4) 45. Different plates keep their order.
- Port #1888: Compact workout view keeps routine, standing, gym-pinned, last-session pinned and today notes above the sets. Notes render through NoteText; today's note is a 44 px edit button in both view modes, with links disabled inside the button.
- Tests: language ordering, one-rep-max modes, progression guidance in en/es, plate text/moves, Workout and compact notes, Settings pages: 405 passed. Static checks 6/6.

## 2026-12-19 — Whole-number dumbbells and live widget fixes

- Standard dumbbells without an inventory now use the lazy whole-kg rack 1–10 by 1, then 12–50+ by 2. lb stays whole with its existing desired increment; total mode doubles each standard rung while one-arm lifts do not. Explicit inventories remain finite, with only whole displayed weights as candidates. Fractional legacy inventory entries stay visible to repair but no longer act as candidates.
- Added the shared load-rules adapter and wired it through progression, deloads, RPE/RIR, training max, programme percentages, session-start, drops/back-off/warm-up grids, repeated workouts, Workout/Focus/manual validation, live actions and ExtraSets. New sessions normalize old off-grid opens, holds and last-session rows; history itself is untouched.
- Editor quick fill uses the standard 1 to 50 kg rack; fractional single input and bulk paste are rejected for dumbbells while machine stacks keep their decimals. The exercise editor and routine weight/pyramid fields follow the same validation.
- Live Detailed now shows done/total and progress, with no progress or 0/0 when there are no sets. Clean and Detailed differ meaningfully. Action priority puts Next, Pause and rest actions ahead of adjustments; on Android the three notification actions are Log set, Next and Pause when all are enabled, and hidden adjustments get an honest note.
- Energy uses non-breaking spaces around the value and unit; live clip keeps NBSP and narrow NBSP. Live actions get full accessibility names alongside short visible Russian labels.
- Russian wording updated: Барабаны таймера, Завершать автоматически при выходе из зала, Виджет тренировки, Тестовое уведомление, - вес / + вес / - повтор / + повтор.
- Tests: full frontend 1062 files / 11 668 passed; API 1 211 passed, 5 skipped; MCP 178 passed, 1 skipped; Android debug unit tests passed; static checks 6/6 and native localization check passed.
- Follow-up after the device pass: live weight tiles, target tags, hold/carry lines and adjust lists now localize the unit through unitText, so Russian notifications show 80 кг and 130 уд/мин instead of 80 kg. Verified in the real Android notification on device after rebuild.
