# Write actions contract — MCP and Coach

Date: 2026-12-11  
Status: decisions recorded 2026-12-11; first implementation layer 2026-12-13: shared contract, preview/confirmation and MCP audit; operation extensions continue incrementally.
Related: [MCP write actions](2026-12-11-mcp-write-actions-design.md), [Coach write actions](2026-12-11-coach-write-actions-design.md),
upstream #116, #1585, #1257, #1363, #1930, and the existing MCP write tools.

## 1. Why a shared contract

MCP and the Coach both let an AI propose changes to the user's data. They currently differ:

- MCP has four write tools (`log_workout`, `create_routine`, `update_routine`, `delete_routine`),
  `dry_run` on plan tools, `expected_revision` on exact edits, `confirm: true` for delete, and
  scoped tokens.
- The Coach already never writes directly: the client validates a proposal, applies the accepted
  subset, snapshots the plan, and offers Undo. Its plan edits go through `frontend/src/lib/coach.js`;
  it cannot change the active workout (#1930).
- MCP writes go through the same API sync path and can race a phone; the Coach applies locally and
  syncs afterwards.

If the two grow independently, one gets a confirmation step the other lacks, one writes notes the
other cannot, and a user cannot tell which AI changed what. This contract is the common floor.

## 2. Goals

- Every AI-originated change is **previewable, explicit and attributable**.
- The user sees the same diff and the same wording whether it came from MCP or the Coach.
- A change never silently overwrites a newer edit; conflicts are shown, not retried blindly.
- Undo exists for plan edits, and the audit trail says what happened without prompts or secrets.
- A scoped token can only perform the operations the user granted.
- AI writes never exceed what the person can do in the app, and never touch secrets, auth, health
  exports, media uploads or identities.
- The same operation is idempotent, or refuses a duplicate, across retries and multiple devices.

## 3. Non-goals

- No free-form SQL/patch/state replacement: only named, validated operations.
- No binary media upload in v1 (photos, videos, exercise GIFs); #1585's notes part is in scope,
  media is not.
- No AI access to passkeys, sessions, API tokens, VAPID keys, integrations, health exports or
  other users' data.
- No changing completed workouts' numbers in v1; notes on a completed workout may be allowed.
- No autonomous background writes: a write needs a user turn/confirmation.
- No new telemetry. Audit is local to the profile/server.
- No merging the whole #610-style custom-phase editor.

## 4. Operation model

Every write is a named operation with a typed payload:

| Field | Meaning |
|---|---|
| `op` | `create_routine`, `update_routine`, `delete_routine`, `log_workout`, `update_workout`, `set_note`, `update_equipment`, ... |
| `target` | Routine/workout/entry id; never a name alone when an id exists |
| `patch` | Only the fields the operation owns; bounded and validated |
| `expected` | `expected_revision` and/or a content hash/fingerprint of the target |
| `preview` | Whether to return the diff instead of writing (`dry_run` today) |
| `confirm` | A short-lived confirmation id from a preview, or an explicit destructive flag |
| `idempotency_key` | Client-supplied key for retry-safe writes |

A **preview** returns:

```json
{
  "preview": true,
  "operation": "update_routine",
  "target": "r1",
  "before": { "...": "only changed fields" },
  "after": { "...": "only changed fields" },
  "warnings": ["This removes a superset link"],
  "revision": 42,
  "confirmation": "wct_... (expires in 5 minutes)"
}
```

An **apply** returns `{ saved: true, operation, target, revision, undo? }` or a typed refusal:
`stale`, `conflict`, `forbidden`, `invalid`, `needs_confirmation`, `rate_limited`.

### 4.1 Preview → confirm → apply

Direct writes with only `dry_run: false` are not enough once operations can touch a live session.
The recommended flow is:

1. The model calls the operation with `preview: true`.
2. The user is shown the diff in the app (or by the assistant, but the app remains the source of
   truth) and agrees.
3. The operation is applied with the returned `confirmation` id and the same `expected`.

The confirmation binds the operation, target, before-hash, revision and a short expiry. It cannot
be reused for a different payload or after the profile moved. A confirmation issued on one device
is not a bearer capability for another.

If a client cannot show an in-app confirmation (a headless MCP client), the tool still requires an
explicit user turn and `confirm: true` for destructive operations; it must not turn a preview into
an automatic apply.

### 4.2 Revisions and fingerprints

- Profile-level writes use the existing `rev`/`baseRev` sync contract.
- Exact plan edits take `expected_revision`; conflict means "read again", not "retry blindly".
- Active-workout writes take an `active` fingerprint: `active.id`, entry occurrence id/index,
  entry id, and a stable hash of the target. If the session or entry changed, refuse and show what
  changed.
- Server code must check scope, revision, confirmation and validation **again**; the client-side
  token filter is not authorization.

### 4.3 Idempotency

- `log_workout` keeps its existing duplicate check.
- A retried create/update with the same `idempotency_key` returns the first result, not a second
  entity.
- Deletes are idempotent by id: a second delete reports "already absent", not an error.

## 5. Diff and UI

The diff is field-level, in the app's language, never raw JSON by default:

- Routine: name, weekdays, exercises added/removed/changed, sets/reps/weight/rest/warm-up/superset/
  phase/alternatives/note.
- Workout: name/date/note, sets changed, entries added/removed/swapped; a live session also says
  which occurrence and whether a set is already logged.
- Equipment: profile name, available equipment, gym; which exercises become unavailable.

Warnings are mandatory for destructive or surprising changes: removing a workout's logged sets,
replacing a routine's primary, deleting a phase/superset, shortening a range below a logged set,
or changing a unit.

The preview is not a promise: if the target changed, the apply returns the new state and the UI
shows the conflict, not a retry.

## 6. Confirmation policy

| Operation class | Requirement |
|---|---|
| Create/add (routine, exercise, note, equipment) | Preview + user agreement; can be one-step if no existing data is lost |
| Modify existing plan/session | Preview + explicit agreement; confirmation id |
| Log a workout | Existing `log_workout` flow; `dry_run` when anything was guessed |
| Delete | Always `confirm: true`, preview, `expected_revision`, and a separate destructive confirmation |
| Finish/discard a workout | Not an AI operation in v1 |
| Auth/profile/identity | Never |
| Completed workout numbers | Never in v1; notes and title may be allowed |
| Media/binary | Never in v1 |

## 7. Audit and undo

### 7.1 Audit

Keep a bounded, local audit of AI writes. It must contain:

- time, operation, target, profile handle (never uid/token), source (`mcp`/`coach`), tool name;
- before/after **hashes** and a short human summary;
- scope/token name (never the secret), confirmation id, revision/conflict result;
- no prompts, chat text, notes content, health data, media paths or secrets.

The Coach already has `coach.log` and plan snapshots; MCP needs an equivalent. Recommended: a
server-side `audit-<uid>.jsonl` (append-only, rotated, not synced) written by the API for
token-bearing writes; a local stdio MCP writes the same shape to its own local file or the api if
configured. Do not add a new top-level sync field just for audit.

### 7.2 Undo

- Coach plan edits: existing snapshots + `revertLast`; keep the snapshot unit and the log line.
- MCP plan edits: an explicit `revert_last_ai_write` operation backed by the audit's before-hash,
  with the same confirmation; v1 may defer this if the audit is not durable.
- Workout writes: undo only for notes/title/date, not for logged sets; a delete of a workout is not
  offered undo in v1 (the normal backup/history path is the recovery).
- Active workout: an applied swap/target change can be undone by the existing session undo/restore
  path; AI must not invent a second undo stack.

## 8. Permissions and scopes

MCP scopes are token categories (`workouts`, `plans`, `bodyweight`, `measurements`, `notes`, ...)
with `off`/`view`/`apply`.

- `log_workout` needs `workouts: apply`.
- Routine tools need `plans: apply`.
- Notes on a routine/exercise are part of the plan's apply; notes on a workout are part of the
  workout's apply. A read-only token cannot write them.
- Equipment changes need `plans: apply` (the plan's available exercises) and are refused for
  tokens that only see workouts.
- `notes: view` is enough for reading; if a note write needs its own scope later, add
  `notes: apply` rather than widening an existing apply.
- A token's category never authorizes a different profile; the existing uid check stays.

Coach has no token; it runs as the signed-in user. The app still scopes the proposal by the
current profile and never lets a proposal change identity/auth.

## 9. Threat model

| Threat | Mitigation |
|---|---|
| Prompt injection makes the model call a destructive tool | Preview/confirm; destructive flag; no finish/delete; scoped token |
| A stolen token writes data | Scopes, expiry, revocation, audit; writes through sync; no auth powers |
| A preview is approved after the plan changed | Confirmation binds revision/hash; conflict refuses |
| Replay of a confirmation | Short TTL, one use, bound op/target/payload |
| Malicious/incorrect routine edit corrupts the plan | Validation, bounded fields, unknown ids refused, diff shown |
| A live-session write races the phone | Active fingerprint + conflict; no blind retry |
| Notes leak private text into audit/prompt logs | Audit stores hashes/summaries, not content |
| Media path traversal or huge upload | No media in v1; text only, length caps |
| Token used against another profile | uid check on every write |
| Old client ignores new fields | Additive fields; server normalises; no migration |

## 10. Decisions

Recorded with the product owner on 2026-12-11:

1. **Approval:** a short-lived confirmation id bound to the preview/payload/revision/profile.
   `dry_run` stays as the preview; a destructive or existing-data edit cannot be applied without a
   bound confirmation.
2. **V1 operations:** notes, equipment, supersets/per-side and workout metadata. No binary media,
   no workout delete, no completed-set edits. MCP reuses the owning `plans`/`workouts: apply`
   scopes; no new `notes: apply` category in v1.
3. **Audit:** a local, append-only server-side `audit-<uid>.jsonl`; no new synced state field. The
   Coach keeps its existing bounded `coach.log`/snapshots.
4. **MCP undo:** plan undo only after the audit is durable; no workout undo in v1. A logged
   workout is never undone by AI.
5. **Completed workouts:** title/date/note only; sets and PRs are immutable.
6. **Coach active session:** allowed for the approved session change types with preview and
   per-change stale checks; compact session undo inside the existing `coach` namespace.
7. **Safety:** no auth/profile/identity writes, no secrets in prompts/audit, no media, no autonomous
   background writes.

## 11. Implementation plan

1. **Contract and validation (pure):** operation/diff/confirmation types, bounded patches, active
   fingerprint, idempotency helpers; unit tests.
2. **MCP:** extend existing tools for notes/equipment/supersets/per-side; add preview/confirmation,
   audit and scope checks; no media.
3. **Coach:** active-workout proposals on the same contract; preview/apply/revert; preserve phases,
   alternatives and set-level warm-ups.
4. **Server:** audit writer, confirmation store (or signed token), rate limits, scope checks; no new
   sync field.
5. **UI:** one diff renderer for both sources; destructive warnings; Undo.
6. **Rollout:** token opt-in, feature visibility in Settings, full frontend/API/MCP tests, device UAT.
7. **Out of scope:** media uploads, AI auth/profile writes, autonomous background edits, completed
   workout set edits.
