# Weekly checklist and one routine per day

Status: agreed 2026-12-03 for the second upstream port echelon. Not implemented.
Upstream: issue #1662, issue #1670.

## A. Completion-driven checklist for cardio and check-ins

- Optional compact checklist for the current week: cardio goal/check-in/recovery tasks, each
  marked done from existing data; no new tracking map.
- Tapping an item opens the relevant screen; checkboxes are read-only where the source is
  derived.
- Hide when the feature is off or the week has no items. Do not duplicate the challenge card.
- Respect the user's cardio goals, check-in reminder and recovery settings.

Corner cases: no goals, multiple cardio goals, unit changes, rest day, paused plan,
check-in completed manually/Health, weekly boundary, locale.

## B. One routine per day

- On a fixed-week day with several routines, offer a single "one routine per day" mode: the day
  is complete when one of them is trained; the others remain available but are not "missed".
- On a rotation/combined day, do not silently drop sessions; show what is optional.
- Nudge/reminder/finish counts and streak use the same definition; no double count.
- Existing combined sessions and dayApart behaviour stay unchanged unless enabled.

Corner cases: external queue, planned combined day, one routine deleted, extra session,
check-in only, cross-midnight, timezone.

## Impact and tests

- Home/Plan day rows, queue/week tally, reminders/nudge, finish summary, checklist component.
- Tests: derived checklist, weekly boundary, one/day completion, combined/external, no new S
  beyond an explicit opt-in setting.
