# Coach write actions — design

Date: 2026-12-11  
Status: decisions recorded 2026-12-11; implemented 2026-12-13: per-change stale checks, bounded session undo, session notes and the existing plan diff/snapshots. Plan notes are implemented; equipment proposals remain deferred.
Related: [shared write contract](2026-12-11-write-actions-contract.md), [MCP write actions](2026-12-11-mcp-write-actions-design.md),
upstream #1930, #116, #1585, #1257, #1363, and the existing Coach proposal/apply code.

## 1. What the Coach already writes

- The **server never writes state**. It returns a proposal; the client validates it in
  `frontend/src/lib/coach.js`, applies the accepted subset in one store update, snapshots the plan,
  and logs the decision.
- **Plan proposals** already cover add/remove/swap exercise, sets/reps/range/sec/weight/step,
  progression, rename routine, weekdays, warm-up, reorder and created plans. `coach.log` keeps the
  decisions and snapshots; `revertLast` restores `routines`/`week` (plus day-plan/rotation/
  programme restores where applicable).
- **`adapt` during a workout** (`coach-adapt.js`) can swap, change sets/reps/weight, add/skip/move,
  or change rest for the current session; it applies through the same active-workout model as the
  manual controls. It is session-only.
- #1930: a Coach swap can change the plan/advice while the *current* workout does not change as
  expected. The current split between "plan proposal" and "adapt" is the source of confusion.

What is missing:

- A single user-facing model for "the Coach proposes a change" across plan and live session.
- A preview/accept step that shows the active-session consequence (which occurrence, logged sets,
  superset/per-side, phase, alternative).
- Notes/equipment proposals.
- Durable audit/undo for active-session changes.
- A hard guarantee that a stale proposal cannot apply to a session the user changed.

## 2. Goals

- Keep the server read-only; the client applies only after explicit user acceptance.
- One proposal shape and one diff UI for plan and session changes.
- A session change names the exact active occurrence and refuses if the session moved.
- Preserve supersets, phases, alternatives, per-side rows, warm-ups, notes and logged sets.
- Undo the last applied Coach change (plan and, where feasible, session).
- Never finish/discard a workout, delete a workout, change identity/auth, or upload media.
- Keep the Coach log useful and private: decisions, not chat text, credentials or health exports.

## 3. Non-goals

- No server-side writes; no new Coach write token/API.
- No autonomous/background changes.
- No media uploads (#1585 media part).
- No completed-workout set corrections in v1; notes/title may be proposed.
- No custom phase/colour editor (#610) through the Coach.
- No new sync namespace if the existing `coach` namespace can hold the bounded data.
- No "the AI decides for you": the user accepts each change.

## 4. Proposal model

### 4.1 Scope

A proposal has a scope:

```js
{ scope: 'plan' | 'session', planHash?, session?: { activeId, fingerprint }, changes: [...] }
```

- `plan` changes are the existing routine/week changes.
- `session` changes target the active workout only and never write the routine.
- A proposal cannot mix plan and session changes in one apply step; the UI shows them separately.

### 4.2 Session change types

Reuse the existing `ADAPT_TYPES` where possible and add only what is safe:

| Type | Effect | Constraints |
|---|---|---|
| `swap` | Replace one occurrence | New exercise exists; mode-compatible or a confirmed row relabel; logged sets kept |
| `sets` / `reps` / `weight` | Change the open target | Only unlogged/open rows; never rewrite completed sets |
| `add` | Add an exercise | Valid config; no duplicate self-backup; applies to the session only |
| `skip` | Skip an exercise/set | Session-only; logged sets stay |
| `move` | Move an occurrence | Superset members move together or detach explicitly |
| `rest` | Change rest | Session-only |
| `note` | Add/edit a session/exercise note | Bounded; no media |
| `phase-skip` | Skip the remaining phase work | Only when the session has phases; confirmation |

Do not add `finish`, `discard`, `delete`, `rename workout`, `date change`, or `set-level correction`
to Coach session actions in v1.

### 4.3 Plan change types

Keep the existing `CHANGE_TYPES`. Extend only where the shared contract and the app already support
them:

- notes on a routine/exercise;
- equipment profile changes (optional v1; requires an explicit warning list);
- phases/alternatives in a created plan (preserve what the plan carries; no custom phase editor);
- supersets/per-side in exercises, with the same validation as the app.

## 5. Preview, acceptance and staleness

1. The Coach returns a proposal; nothing is written.
2. The client validates the shape and every target.
3. The diff shows before/after, warnings, and the exact occurrence for a session change.
4. The user accepts all or a subset; rejected changes are logged as declined, not applied.
5. Apply is one store update; then normal sync.
6. If the plan hash or active fingerprint changed since the proposal, the affected changes are
   marked stale; applying them requires a fresh proposal. The rest may still apply if independent.

For a session change, the fingerprint is:
`active.id`, `entry.id`, `occurrenceId`/index, `rid`/`slotAt`, and a stable hash of the target and
the set count. A change to a different occurrence is not the same change.

## 6. Undo and audit

- Plan: existing `pushSnapshot` + `revertLast`, unchanged.
- Session: before applying, keep a compact snapshot of only the changed entries (target/sets/sg/
  group metadata). Do not snapshot the whole active session or the whole log.
  - Where to store it: preferably inside the existing bounded `coach` namespace
    (`coach.sessionUndo`), not a new top-level field. If that would grow sync too much, use the
    existing active-session undo path and do not promise undo after reload.
- `coach.log` records one line per proposal/apply/revert with change types, targets, acceptance
  status and a short summary. No prompts, note text, health data, tokens or media.
- Undo is single-step for session; plan undo keeps its current behavior.

## 7. Conflicts and edge cases

| Case | Behaviour |
|---|---|
| Plan changed since proposal | `markStale`; do not apply stale changes |
| Active workout changed since proposal | `session` changes stale; show what changed |
| Session finished/replaced | No apply; offer a fresh plan-only proposal |
| Entry swapped/removed | Target gone; refuse that change |
| Logged set on the entry | Only open rows change; never rewrite logged sets |
| Superset member | Whole unit moves/swaps; detaching is explicit |
| Per-side set | Target both sides; per-side notes unchanged |
| Phase | Phase skip only when phases exist; phase labels and progress stay correct |
| Alternative chosen | Session acts on the chosen occurrence; primary is not rewritten |
| Warm-up rows | Never relabel a warm-up as work or vice versa through the Coach |
| Circuit/AMRAP | Keep circuit metadata with the unit; do not split across phases |
| Offline/sync conflict | Apply locally, normal sync/409 merge; if the active session was rejected, show it |
| Two devices | Session fingerprint prevents applying to another device's changed session |
| Backfill/edit mode | No live session changes; notes/title only |
| Watch active | No watch protocol change; phone applies |
| Proposal replay | Applied proposal ids/change statuses prevent a second apply |
| Coach log budget | Bounded; old entries trimmed without losing last applied undo |
| Note text | Bounded; not sent to audit; not accepted from a stale proposal |
| Equipment shrink | Warn which planned exercises become unavailable; explicit accept |
| Media request | Refuse and point to the app |

## 8. Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Applying to a session the user changed | High | Fingerprint, stale marking, explicit re-ask |
| Logged sets rewritten | High | Open-row-only rule; tests |
| Superset/phase corruption | High | Unit-aware validation; preserve metadata |
| Proposal injection | High | Client validates target/shape; user accepts; no secrets |
| Undo snapshot too large | Medium | Compact changed entries only; bounded coach namespace |
| Duplicate apply | Medium | Change statuses/proposal id; one-shot |
| Coach and MCP diverge | High | Shared contract, diff renderer and validation tests |
| Notes leak into log | Medium | Log summaries only; no text |
| Active-session sync race | Medium | Normal sync; fingerprint; show conflict |
| User cannot tell plan vs session | Medium | Explicit scope labels and diff sections |

**Main blocker:** whether the Coach may write the active session at all and where the session undo
snapshot lives. Do not code until section 10 is answered.

## 9. Implementation plan

### Phase 0 — decisions

Answer section 10.

### Phase 1 — proposal contract (2–3 days)

- Shared `scope`, diff, fingerprint and stale helpers.
- Extend `CHANGE_TYPES`/`ADAPT_TYPES` only as approved; pure tests.
- Session snapshot shape and size budget.

### Phase 2 — apply and UI (3–4 days)

- One diff renderer for plan/session; stale badges; accept subset.
- Apply atomic store update; preserve phases/alternatives/supersets/per-side/warm-ups.
- Session undo + plan revert; log decisions without prompts.

### Phase 3 — Coach outputs (3 days)

- Server/validator changes for scope and new fields; no writes.
- Adapt prompts updated to name exact occurrences and preserve metadata.
- Tests: validator, apply, stale, undo, sync, offline, watch/backfill.

### Phase 4 — UAT

- Plan proposal + apply + undo.
- Mid-session: swap, target change, add/skip, phase skip, logged set protected, superset, per-side,
  chosen alternative, conflict with another device.
- Full frontend/API suite, build, locales.

### Out of scope

Media, finish/discard/delete, completed set corrections, custom phase editor, server writes.

## 10. Decisions

Recorded with the product owner on 2026-12-11:

1. **Active session:** allowed for the approved types (swap, sets/reps/weight, add, skip, move,
   rest, note, phase-skip) with preview and per-change stale checks. No finish/discard/delete.
2. **Undo:** plan undo stays on the existing snapshots; session undo uses a compact snapshot of the
   changed entries inside the bounded `coach` namespace; no full session snapshot and no new
   top-level field.
3. **Notes/equipment:** notes are in v1; equipment changes are deferred to a later phase.
4. **Phase skip:** included; it only affects the current session and preserves logged sets.
5. **Plan changes:** existing proposal types plus notes; no equipment/superset/per-side expansion in
   this release beyond what the app already supports.
6. **Stale:** per-change stale marking; independent changes may still apply, a stale change is
   re-asked.
7. **Completed workouts:** title/date/note only; sets, PRs and records are immutable.

Recommended defaults are now fixed. The remaining work is implementation and normal review.
