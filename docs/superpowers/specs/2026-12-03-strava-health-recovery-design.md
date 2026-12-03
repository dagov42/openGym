# Strava upload and Health recovery suggestions

Status: agreed 2026-12-03 for the second upstream port echelon. Not implemented.
Upstream: issue #1517, PR #1485.

## A. Improve Strava upload

- Optional: upload a finished workout/activity to Strava with a clear consent screen, no automatic
  background upload by default.
- Map activity type, start/end, distance, duration and heart rate where available; never invent
  GPS points.
- Handle missing Strava connection, expired token, duplicate upload, offline, server error and
  revoke. Nothing leaves the device without an explicit action.
- Self-hosted app: use the user's own Strava app credentials; no paid API or shared secret.

Corner cases: duplicate activity, manual workouts, cardio vs strength, timezone, units, privacy
zones, token refresh, no network, account not linked.

## B. Recovery suggestions from Health

- Read recovery/sleep/HRV/resting HR only when the user opted into the health integration and the
  recovery card; never send it anywhere.
- Suggestions are optional and explainable ("based on sleep/HRV"); missing data gives no advice,
  not a guessed score.
- Do not change plan, schedule or streak automatically.

Corner cases: permissions denied, no data, multiple sources/duplicates, stale data, platform
differences (Health Connect vs Apple Health), time zone, deletion of health data, recovery card
disabled.

## Impact and tests

- Strava OAuth/network/export path, integration settings, privacy copy; Health readers,
  recovery view, permissions.
- Tests: payload mapping, duplicate/error/offline, token refresh; recovery with/without data,
  opt-out, no auto plan changes.
- No new required dependency; no telemetry.
