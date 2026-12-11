# Feature specs, 2026-11-16

Status: index for the fork's planned work ([`FORK_ROADMAP.md`](../../../FORK_ROADMAP.md) → "План фич"). The
fork-operations spec (test hygiene, `fork-status`, sync checklist) landed on 2026-11-17; the other
implemented specs are marked below. The four challenge specs from 2026-11-25 are agreed and ready
for an implementation plan. A candidate is not a promise: read its "Open questions" before
starting, and get the same sign-off the agreed ones got. The two upstream port echelons from
2026-12-03 (orders 20–21) and the post-port bug verification spec (order 22) are agreed, not
implemented.

Written for the fork (`dagov42/openGym`) but shaped to be upstreamable: pure logic in
`frontend/src/lib` with tests beside it, no new dependency, no telemetry, no server call unless the
feature is about the server, strings through `t()`/`tn()`, and new profile fields only where the
value cannot be derived.

## The set

The UX candidates found in the closed-issue analysis (trash / recently deleted, setup doctor, diagnostics
bundle, duplicate review after import, weekly plan balance, bulk history actions, command palette) are listed
in [`FORK_ROADMAP.md`](../../../FORK_ROADMAP.md) under "UX-находки из закрытых issues" and do not have a spec
yet. Pick one and it gets the same treatment as the files below. Gesture settings were dropped: #897 and #921
are already fixed in code.

Order is the step of `FORK_ROADMAP.md`'s "Порядок"; rows that share a number are one step (small
improvements done while the larger one runs).

| Spec | Feature | Status | Order |
|---|---|---|---|
| [`2026-11-16-history-search-design.md`](2026-11-16-history-search-design.md) | Search and filter History by text, type, month and PR | **Agreed** | 1 |
| [`2026-11-16-whats-new-design.md`](2026-11-16-whats-new-design.md) | A "What's new" sheet once per version, plus a Settings row | **Agreed** | 2 |
| [`2026-11-16-recent-routines-design.md`](2026-11-16-recent-routines-design.md) | Recent routines at the top of the start picker | **Agreed** | 3 |
| [`2026-11-16-keyboard-shortcuts-design.md`](2026-11-16-keyboard-shortcuts-design.md) | A shortcuts sheet, `?` and `/` for desktop users | **Agreed** | 4 |
| [`2026-11-16-session-length-design.md`](2026-11-16-session-length-design.md) | "≈55 min" on routines and the start preview | **Agreed** | 5 |
| [`2026-11-16-lr-asymmetry-design.md`](2026-11-16-lr-asymmetry-design.md) | Left/right difference from the per-side data already logged | Candidate | 6 |
| [`2026-11-16-rest-hint-design.md`](2026-11-16-rest-hint-design.md) | A rest suggestion read from logged RIR/RPE | Candidate | 7 |
| [`2026-11-16-checkin-locker-design.md`](2026-11-16-checkin-locker-design.md) | Locker number on the gym check-in card (#1096) | **Done 2026-11-19** | 7 |
| [`2026-11-16-single-set-weight-design.md`](2026-11-16-single-set-weight-design.md) | Change one working set's weight without the cascade (#1166) | **Done 2026-11-19** | 7 |
| [`2026-11-16-injury-mode-design.md`](2026-11-16-injury-mode-design.md) | Flag an exercise that hurts, warn, offer the backup, pause progression | Candidate | 8 |
| [`2026-11-16-plan-pause-design.md`](2026-11-16-plan-pause-design.md) | A holiday/illness pause that nags nobody and keeps the streak | **Done 2026-11-25** | 9 |
| [`2026-11-25-cardio-lockscreen-stop-design.md`](2026-11-25-cardio-lockscreen-stop-design.md) | Stop a running cardio set from the Android Lock Screen, with the exact stop time | **Superseded 2026-11-26** | 19e |
| [`2026-11-26-cardio-block-design.md`](2026-11-26-cardio-block-design.md) | One cardio block per exercise, controlled from the existing workout notification (A1) | **Agreed 2026-11-26** | 19f |
| [`2026-11-16-backup-preview-design.md`](2026-11-16-backup-preview-design.md) | Say what is inside a backup before it replaces the profile, plus a data health report | Candidate | 10 |
| [`2026-12-11-routine-slot-alternatives-design.md`](2026-12-11-routine-slot-alternatives-design.md) | A routine slot with a primary and 1–5 alternatives, chosen on demand in the workout | **Done 2026-12-11** | P1 |
| [`2026-12-11-session-phases-design.md`](2026-12-11-session-phases-design.md) | Ordered mobility/work/accessory/cooldown blocks of whole exercises | **Done 2026-12-11** | P2 |
| [`2026-12-11-write-actions-contract.md`](2026-12-11-write-actions-contract.md) | Shared preview/confirm, audit, scopes and conflict rules for AI writes | **Spec, decisions pending** | P2 |
| [`2026-12-11-mcp-write-actions-design.md`](2026-12-11-mcp-write-actions-design.md) | Extend MCP beyond log/routine writes: notes, equipment, supersets, per-side | **Spec, decisions pending** | P2 |
| [`2026-12-11-coach-write-actions-design.md`](2026-12-11-coach-write-actions-design.md) | Coach plan and active-session proposals with preview, stale checks and undo | **Spec, decisions pending** | P2 |
| [`2026-12-11-gym-contexts-calibration-design.md`](2026-12-11-gym-contexts-calibration-design.md) | Per-gym pulley ratio/calibration, effective load and PR comparability | **Spec, decisions pending** | P1 |
| [`2026-11-16-catalogue-quality-design.md`](2026-11-16-catalogue-quality-design.md) | A semantic catalogue audit, Russian name casing, and regression invariants | Candidate | 11 |
| [`2026-11-16-fork-operations-design.md`](2026-11-16-fork-operations-design.md) | Test hygiene, a fork-status script, and a sync checklist | **Done 2026-11-17** | 12 |
| [`2026-11-16-cardio-records-design.md`](2026-11-16-cardio-records-design.md) | Cardio records and pace trends from the data already stored | Candidate | 13 |
| [`2026-11-16-csv-mapper-design.md`](2026-11-16-csv-mapper-design.md) | Map an unknown CSV's columns once, then import it | Candidate | 13 |
| [`2026-11-16-sync-merge-log-design.md`](2026-11-16-sync-merge-log-design.md) | A device-local log of what the sync merged, for trust and debugging | Candidate | 13 |
| [`2026-11-16-native-backlog-design.md`](2026-11-16-native-backlog-design.md) | Triage of the device-dependent issues (#1255, #1294/#1295, #1264, #1263) | Task | 14 |
| [`2026-11-17-apk-variants-design.md`](2026-11-17-apk-variants-design.md) | Release Standard, Plus and HD APKs, then switch between them in Settings | **Agreed** | 15 |
| [`2026-11-18-finish-exercise-design.md`](2026-11-18-finish-exercise-design.md) | Collapse a finished exercise so the card swipe can no longer reach its sets | **Done 2026-11-18** | 16 |
| [`2026-11-18-replace-in-routine-design.md`](2026-11-18-replace-in-routine-design.md) | Replace the routine's exercise, not just today's, from the swap sheet | **Done 2026-11-18** | 17 |
| [`2026-11-18-superset-up-to-four-design.md`](2026-11-18-superset-up-to-four-design.md) | Supersets of up to four exercises, built from the group itself | **Done 2026-11-19** | 18 |
| [`2026-11-25-challenge-tier-medals-design.md`](2026-11-25-challenge-tier-medals-design.md) | One monthly medal: 1 challenge bronze, 2 silver, 3 gold | **Agreed** | 19a |
| [`2026-11-25-challenge-quests-design.md`](2026-11-25-challenge-quests-design.md) | Five new quests from existing facts, refreshed copy, monthly themes | **Agreed** | 19b |
| [`2026-11-25-challenge-bingo-design.md`](2026-11-25-challenge-bingo-design.md) | A bonus 3×3 bingo card after two completed quests | **Agreed** | 19c |
| [`2026-11-25-challenge-return-design.md`](2026-11-25-challenge-return-design.md) | A softer three-goal month after a 14-day break | **Agreed** | 19d |
| [`2026-12-03-rest-pause-activation-design.md`](2026-12-03-rest-pause-activation-design.md) | Rest-pause activation set as work set, bursts and progression | **Agreed 2026-12-03** | 20a |
| [`2026-12-03-prescribed-set-weights-design.md`](2026-12-03-prescribed-set-weights-design.md) | Preserve prescribed per-set weights when editing a workout | **Agreed 2026-12-03** | 20b |
| [`2026-12-03-last-set-removal-design.md`](2026-12-03-last-set-removal-design.md) | Finish the exercise when the last open set is removed | **Agreed 2026-12-03** | 20c |
| [`2026-12-03-leftovers-correctness-design.md`](2026-12-03-leftovers-correctness-design.md) | Swapped-out leftovers and routine ownership of a leftovers session | **Agreed 2026-12-03** | 20d |
| [`2026-12-03-dumbbell-progression-trends-design.md`](2026-12-03-dumbbell-progression-trends-design.md) | Dumbbell/kettlebell step and set-trend convention | **Agreed 2026-12-03** | 20e |
| [`2026-12-03-hevy-import-fixes-design.md`](2026-12-03-hevy-import-fixes-design.md) | Hevy supersets, measurements, miles and validation | **Agreed 2026-12-03** | 20f |
| [`2026-12-03-session-targets-screen-design.md`](2026-12-03-session-targets-screen-design.md) | Session targets screen for the next session | **Agreed 2026-12-03** | 20g |
| [`2026-12-03-finish-update-routine-design.md`](2026-12-03-finish-update-routine-design.md) | Finish summary updates the routine from the workout | **Agreed 2026-12-03** | 20h |
| [`2026-12-03-timed-holds-double-progression-design.md`](2026-12-03-timed-holds-double-progression-design.md) | "Add time, then weight" for timed holds | **Agreed 2026-12-03** | 20i |
| [`2026-12-03-superset-transition-rest-design.md`](2026-12-03-superset-transition-rest-design.md) | Optional rest between exercises in a superset | **Agreed 2026-12-03** | 20j |
| [`2026-12-03-rir-next-load-policy-design.md`](2026-12-03-rir-next-load-policy-design.md) | Optional RIR-based next-load policy with exercise outcomes | **Agreed 2026-12-03** | 21a |
| [`2026-12-03-completion-programme-weeks-design.md`](2026-12-03-completion-programme-weeks-design.md) | Completion-based programme weeks | **Agreed 2026-12-03** | 21b |
| [`2026-12-03-weigh-in-coach-names-design.md`](2026-12-03-weigh-in-coach-names-design.md) | Weigh-in source labels and Coach names in the app language | **Agreed 2026-12-03** | 21c |
| [`2026-12-03-small-ux-data-design.md`](2026-12-03-small-ux-data-design.md) | Start picker activities, calendar icons, static stretches | **Agreed 2026-12-03** | 21d |
| [`2026-12-03-machine-code-self-host-design.md`](2026-12-03-machine-code-self-host-design.md) | Machine QR/NFC links, mTLS, custom Coach headers | **Agreed 2026-12-03** | 21e |
| [`2026-12-03-strava-health-recovery-design.md`](2026-12-03-strava-health-recovery-design.md) | Strava upload and Health recovery suggestions | **Agreed 2026-12-03** | 21f |
| [`2026-12-03-weekly-checklist-one-routine-design.md`](2026-12-03-weekly-checklist-one-routine-design.md) | Weekly checklist and one routine per day | **Agreed 2026-12-03** | 21g |
| [`2026-12-03-swap-archive-partials-design.md`](2026-12-03-swap-archive-partials-design.md) | Swap logged sets, archived routines, lengthened partials | **Agreed 2026-12-03** | 21h |
| [`2026-12-03-post-port-bug-verification.md`](2026-12-03-post-port-bug-verification.md) | Verify six upstream bugs after the two port echelons | **Agreed 2026-12-03** | 22a-f |
| [`2026-11-19-upstream-p1-specs.md`](2026-11-19-upstream-p1-specs.md) | Upstream P1 batch: fifteen reviewed ports with acceptance tests | **Planned** | 19 |

## Decisions already made (do not re-open without a reason)

- **Strings and locales:** every feature ships its new strings in English through `t()`/`tn()`; the feature
  PR does not edit the locale packs, translations land separately, and untranslated packs fall back to
  English. Imported file headers are data: they are shown as the file has them, never translated.
- **History search:** deep text search (workout name, routine names, exercise names in both languages,
  workout/entry/set notes, gym, day-note tags and text, recovery, activities); filters are type, month and PR
  only; routine and gym are found through the text; the month filters the list rather than scrolling to it; no
  new `S` field.
- **What's new:** an automatic sheet once per version (3–5 in-app items plus a changelog link) and a permanent
  Settings row; first install is silent; no network, no `S` field.
- **Recent routines:** the start picker only (five routines, 90 days); no second "recent" mode in the exercise
  picker, where "Chosen" already sorts by frequency.
- **Keyboard shortcuts:** the minimum — `?` for the list, `/` for the current screen's search, Escape for a
  sheet, and the existing workout keys; no single-letter navigation or command palette.
- **Session length:** a passive label only. No "fits in N minutes" in v1. History first (median of the last
  five sessions of that exact routine set, at least two), plan-based estimate until then. Shown in Plan and
  the start preview; not on Home, not in print, not on the watch.
- **Plan pause:** no catching up. Paused days are excused, not owed. The streak is preserved without spending
  a freeze or the sick/travel allowance. A running programme's week is held only when the sheet's switch is
  on (default on). Only the workout reminder and the missed-workout nudge go quiet; check-in/weight
  reminders stay. The app never blocks a workout during a pause; finishing one offers to end the pause.

- **Collapse sets:** a reversible visual fold — no set is ticked, copied or deleted, and progress is
  untouched. Cards and Focus only (the layouts the card swipe navigates), as a row under Add exercise,
  enabled once every set is ticked; while folded the row says Show the sets. The fold is per workout in
  app memory and survives leaving and returning, not a reload; the List's one-line summary is reused.
  Not in the editor, not in List/Compact.

- **Replace in routine:** from the session's swap sheet, one action changes today's entry and the
  routine's slot; the sheet opens on the slot's replacement plan (sets, reps, weight, rule, rest, note,
  warm-ups carried over), and an edited value goes to both. The slot keeps its position and its superset
  group (`sg`, `sgName`, `sgRest`, `sgCircuit`). Not added to the slot's backups, no undo, and nothing in
  history or the saved-workout editor is written; no new `S` field.

- **Supersets up to four:** a cap on what the app builds, not a data rule — the `sg` model already
  holds any length, and circuits keep their any-size groups. Grow from a member's menu (and the header
  when the pair-buttons setting is on), with a toast at four; the group header's Unpair dissolves the
  whole group and a member's menu detaches one. Imports, plan bundles and older profiles are preserved
  as they are; no new `S` field.

## How to use a candidate spec

1. Read "Why", "Goals", "Non-goals" and "Open questions" (or "Decisions" where the spec is settled).
2. Answer the open questions (or delete the ones that no longer apply); keep decisions that are already
   recorded.
3. Only then write an implementation plan and touch code.
4. If the design changes while implementing, update the spec in the same PR: these files are the record of
   the decision, not a snapshot of an idea.
