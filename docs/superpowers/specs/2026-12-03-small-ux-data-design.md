# Small UX/data ports: start picker, calendar icons, static stretches

Status: agreed 2026-12-03 for the second upstream port echelon. Not implemented.
Upstream: PRs #1545, #1590, #1551.

## A. Start picker on a rotation day

- When the day is a rotation/rest day, the start picker offers "Log an activity" and
  "Log recovery" alongside the routines, matching Home's actions.
- Starting one does not change the rotation; the day's routine remains next.
- Empty rotation, external queue and a running workout keep current guards.

Corner cases: active workout, combined day, fixed week, external queue, activity/recovery
permissions, back navigation.

## B. Calendar feed routine icons

- The feed uses the routine's emoji/icon instead of a raw marker key in the event title.
- No icon: fall back to the current text; never send an empty title.
- Respect the existing feed language/locale and keep ICS escaping.

Corner cases: two routines, deleted routine, custom emoji, RTL, calendar clients that strip
emoji, no routine.

## C. Static stretches as holds

- Mark the catalogue stretches as `mode: 'time'`/hold where the exercise has no reps and the
  name/instructions describe a static hold.
- Do not touch dynamic drills, cardio or exercises whose instructions ask for reps.
- Preserve ids; no history rewrite. Existing logged sets read as they are.

Corner cases: per-side stretch, stretch with weight, duration absent, translations, custom
exercise, catalogue regeneration, plan targets.

## Impact and tests

- StartSheets/day sessions, Activity/Recovery forms; calendar-feed builder; catalogue build and
  exercise checks.
- Tests: rotation unchanged, feed icon/fallback, catalogue mode snapshots, old plans/history.
