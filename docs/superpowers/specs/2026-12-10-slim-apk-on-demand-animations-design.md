# Slim APK and on-demand exercise animations

Date: 2026-12-10  
Status: **rejected on 2026-12-10**. The feature shrinks the initial APK and updates, but after all
animations are downloaded it does not save storage; the user decided that does not justify the
complexity. Kept as a record of the analysis and the open licensing/source questions.  
Related: upstream PR #773, discussion #744

## 1. Goal

Offer a **slim Android APK** that keeps the whole catalogue, text instructions, still images,
workout history and every training feature, but moves exercise animations out of the initial
package. Animations are downloaded explicitly, verified, kept offline, and can be deleted again.

Full remains the default release. Slim is opt-in and must never be selected by the existing
updater unless the installed APK is a slim variant.

### What this does and does not achieve

This is primarily a **distribution and install-footprint** feature:

- the initial APK drops the ~164 MB clip payload and the download/install/update is much smaller;
- a user who only trains a subset can download a few clips and keep the rest out of storage;
- a user can delete animations again;
- each app update stays small instead of shipping every clip again;
- full remains available for a complete offline install.

It is **not** a guaranteed storage reduction. If the user downloads every clip, local storage is
roughly the full APK's clip payload plus stills and a small index, so total occupancy is close to
full (and slightly higher because both the APK/data and the downloaded files exist during the
transition). The feature is worth doing only if the smaller install/update and opt-in subset are
the goal. If the goal is "use less storage after everything is installed", compression or a lower
animation quality is a better project, not an on-demand store.

Non-goals:

- no change to exercise IDs, progression, history, plan or sync formats;
- no larger-than-180px media served by us;
- no background service or guaranteed download after the app is killed;
- no automatic deletion of downloaded animations based on a cache policy;
- no iOS, PWA or watch behaviour change in the first version.

## 2. Baseline and size

The current signed fork APK is `openGym-1.4.13.apk`, 229,222,159 bytes (about 229 MB). It is built
from the repository's 180px MP4 clips and stills.

The upstream PoC (#773) measured, on v1.4.1 with the same 180px inputs:

| Build | Signed APK |
|---|---:|
| full | 222.87 MB |
| slim | 56.92 MB |

The 74% reduction is plausible for the fork but must be re-measured after a current-main merge.
The slim build is expected to keep 6,554 stills (about 35 MB unpacked), catalogue data and code;
it drops all 6,554 clips (about 164 MB unpacked).

## 3. Licensing boundary

The exercise animations are licensed from Gym visual, not AGPL. The current repository, web image,
demo and self-hosted server may carry **only the 180px files**. Larger files exist only inside
store packages or store-hosted packs.

Therefore:

- the first slim implementation may download **only 180px MP4 clips**, the same files already in
  the public repository and the current fork APK;
- the download source must be an explicit build input, never a URL the user can type;
- the manifest ships in the APK and remote files are verified by SHA-256;
- if the licence owner does not approve downloads of 180px clips from a particular host, slim
  must not ship with that source.

The 180px clips are the existing public files, not a new resolution or a new encode. The spec does
not assume that "public in the repository" automatically means "approved for a separate download
service"; this is a release gate, not a code decision.

## 4. Architecture

### 4.1 Build modes

`APP_MEDIA_MODE=full|slim`, default `full`.

- **full**: current behaviour. Stage every still and clip; the package is complete offline.
- **slim**: stage every still, `NOTICE.md`, catalogue, instructions and `exercise-media/manifest.json`;
  stage no clips. The manifest lists the clips that can be downloaded and their immutable remote
  paths/digests.
- The Android applicationId, signing identity and user data path stay the same. Slim and full are
  two packages of the same app, not two apps.

`APP_MEDIA_BASE_URL` is the approved HTTPS root for clip downloads. It is compiled into the
manifest/config. `APP_MEDIA_DIR` keeps its current private-media meaning and must never appear in
the repository or logs.

The default `npm run build:mobile` remains full. A separate `build:android:slim` produces a
distinct output directory and runs `cap sync android` only. It must not overwrite the iOS public
directory or the full Android build.

### 4.2 Manifest

Generated from the actual build inputs after Vite clears the output:

```json
{
  "schemaVersion": 1,
  "catalogueRevision": "…",
  "mediaRevision": "…",
  "baseUrl": "https://…/",
  "assets": [
    {
      "assetId": "0001:clip:180x180:mp4",
      "drawingId": "0001",
      "kind": "clip",
      "format": "mp4",
      "width": 180,
      "height": 180,
      "bytes": 123456,
      "sha256": "…",
      "remotePath": "clip/0001.mp4",
      "bundledPath": null
    }
  ]
}
```

Rules:

- stable, sorted asset IDs; no duplicate drawing/kind/format;
- reject absolute paths, `..`, unknown extensions and non-HTTPS base URLs;
- every built-in exercise's male/female drawing has a clip entry (or a documented variant rule);
- `bundledPath` is non-null in full and null in slim;
- the manifest is bundled in the APK; there is no remote "latest manifest" trust;
- a digest/format change makes an old local file invalid for the new manifest.

The MVP may ship a manifest covering clips only. The stills stay bundled and are not downloadable.

### 4.3 Resolver

One resolver answers "what do I play for this exercise and figure":

1. a bundled clip, when full or when the current build still carries one;
2. a verified downloaded clip for the current drawing ID and figure;
3. the bundled still image plus a download control;
4. never the other figure's animation.

The resolver must preserve the existing `Media.jsx`/`Thumb` fallback to a still, and must not turn a
missing clip into an unknown exercise. Custom exercises continue through `CustomMedia`.

Existing `anim-quality` asset packs and `AnimationPacks` (iOS/Play) remain separate. The new
downloaded clips are a third source, not a replacement for store packs. A device with a Play pack
must prefer the pack when its chosen quality is available; otherwise the downloaded 180px clip,
then the still.

### 4.4 Local store

Use a device-local directory, independent of training data:

```text
opengym-catalogue-media/
  objects/<sha256>.mp4
  staging/<job>.part
  index.json
  index.previous.json
  jobs.json
  jobs.previous.json
```

The index stores asset ID, digest, bytes, format, explicit retention, and verification time. It
does not enter `S`, `gym_state_v1`, `/api/data`, backups, sync, MCP or the Coach. Android backup
rules exclude this directory.

Commit order:

1. download into `staging/`;
2. check HTTP status, final URL, content type, length and SHA-256;
3. move into `objects/<sha256>.mp4` atomically;
4. persist the index; only then mark the asset ready.

A crash at any point must leave either a valid committed file + index, or a staging file that is
discarded on restart.

### 4.5 Download transport

The first implementation may use the existing `@capacitor/filesystem` download path only if it can
provide bounded writes, status/Retry-After, final URL and free-space checks. If it cannot, add a
small app-local Android `CatalogueMediaPlugin` using platform HTTP, hashing and `StatFs`; no new
runtime dependency.

Transport rules:

- HTTPS only; reject HTTP and downgrade redirects;
- same-origin redirects only, or an explicit allowlist;
- no cookies, Authorization or self-hosted API session forwarded to the media host;
- maximum response size from the manifest plus a small tolerance;
- stream to disk, never load the whole file into the WebView;
- connection timeout, read timeout and cancellation;
- query free space before a batch: missing bytes + two largest files + 16 MiB headroom;
- errors normalised to `offline`, `network`, `timeout`, `http`, `no-space`, `redirect`, `size`,
  `type`, `hash`, `io`, `cancelled`.

### 4.6 UI

Settings → Workout or Settings → Storage:

- "Offline animations" row with downloaded count, bytes used and current download state.
- A management screen with:
  - download the current plan;
  - download favourites;
  - download all clips for the current figure;
  - pause / continue / cancel;
  - retry failed only;
  - delete selected / delete all / remove obsolete files.
- Each exercise's animation area shows:
  - "Download animation · 2.1 MB";
  - "Downloading 42%";
  - "Not downloaded. Connect to download.";
  - "Download failed. Try again.".

Scope is a **snapshot** at tap time. Plan/favourites/figure changes do not silently download or
delete anything. A tap on a single exercise is explicit consent for that one file.

All new strings go through `t()` and every locale pack. Progress uses a bounded ARIA live region,
not a stream of announcements.

## 5. Corner cases

### 5.1 First launch and offline

- **Slim installed offline**: catalogue, stills, text instructions and training work; every clip
  is marked unavailable; no blocking modal and no repeated download attempts.
- **Source unreachable, GitHub blocked, DNS failure, certificate error**: show a clear offline
  message; keep stills and training; do not retry forever.
- **Proxy returns an HTML login page**: reject by content type/length/hash; never commit.
- **Source returns 404/403/410**: no automatic retry; offer manual retry after the source is fixed.
- **429/5xx**: at most two retries with 2s and 8s; honour `Retry-After`; then fail visibly.
- **Metered connection**: Wi-Fi-only is the default; the user can explicitly allow mobile data for
  a batch; a single-exercise tap shows the byte size.

### 5.2 Process, lifecycle and concurrency

- App killed during download: staging file is discarded, index is untouched, task is shown as
  paused/needs recovery; unfinished files restart from zero (no Range guarantee in MVP).
- App backgrounded: stop scheduling new files; let the current file finish best-effort; never
  promise background completion.
- Two batches need the same file: one physical download, shared result; cancelling one batch does
  not cancel a file still needed by the other.
- Pause finishes the current file but starts no new one; cancel stops new work, keeps already
  verified files.
- Sign out or switch account: cancel that session's unfinished batches; completed public
  animations may stay, but no account token is stored.
- Delete while playing: mark for deletion, release on playback end, report "space pending release".

### 5.3 Storage and integrity

- Low space before a batch: refuse with the estimate and free-space number; do not start.
- Disk fills mid-file: delete the partial file, pause the batch, keep verified files.
- Index corrupt: try `index.previous.json`; if both are bad, rebuild from objects by matching
  length/digest against the bundled manifest.
- File deleted outside the app: reconcile at startup; don't report it as ready.
- Hash mismatch, wrong content type, zero bytes, truncated file: never mark ready; allow manual
  retry; do not overwrite a valid old file before the new one verifies.
- Old manifest after app update: reuse files whose digest still exists; re-download changed
  digests; report removed assets as unavailable.
- Backup restore: downloaded files may be absent; do not restore "downloaded" state from user
  backup; reconcile at startup.
- Multiple devices: download state is local; do not sync it.

### 5.4 Exercise/catalogue corner cases

- Male/female drawing variants: download the current figure only by default; changing figure
  shows the still for the not-downloaded variant; never show the other figure's clip.
- Exercise with a twin drawing: resolve the actual drawing ID, not the exercise ID.
- Custom exercise: never include in catalogue downloads; use the existing custom media path.
- Deleted/renamed exercise or routine: downloaded files stay; no orphan cleanup until explicit
  "remove obsolete"; a retained file may be reused by a future exercise with the same drawing.
- Alias/legacy exercise IDs: resolve aliases only for selection; never rewrite history IDs.
- Duplicate catalogue entries pointing at one drawing: one physical file, multiple asset refs.
- Catalogue update adds/removes drawings: reconcile against the new manifest; no stale "ready".

### 5.5 Packaging and updates

- **Full → slim install**: Android replaces the APK; old bundled clips are not a migration source.
  The first slim launch has no downloads; stills/instructions work. This must be explained in
  release notes.
- **Slim → full**: full bundles clips again; local downloads can remain and be used/cleaned.
- **Same versionCode**: a user cannot install slim over full with the same version unless the build
  is signed and versioned distinctly; official releases must bump `versionCode` and document the
  variant.
- **Automatic updater**: current `update.js` takes the first APK and checksum from a release. It
  must not select slim for a full install. Either a slim release is a separate release/tag, or the
  updater learns the installed variant and matches the complete APK filename + checksum.
- **GitHub release assets**: two APKs in one release require distinct names, checksums and a
  deterministic selection. Full remains `openGym-x.y.z.apk`; slim is
  `openGym-slim-x.y.z.apk`. Do not publish both until the updater is fixed.
- **Play/F-Droid**: Play already has asset packs; F-Droid expects reproducible builds and no
  network media fetch in the core. Slim is initially **sideload only**. Play/F-Droid stay full
  until separately designed.
- **Signature**: slim must use the same release key as full; `versionCode` must still increase.
- **Self-update permissions**: slim sideload retains the installer permission; a Play build would
  not.
- **Backup**: exclude downloaded media; user backup restore must not imply animations exist.

### 5.6 Size and performance

- A slim APK still contains ~35 MB of stills and ~? MB of code; the target is at least 60% smaller
  than full.
- Opening the exercise screen must not read/parse the whole manifest or index on the JS main
  thread; resolve lazily by drawing ID.
- Playback starts from a local file URL; no network round-trip for a ready clip.
- Animated MP4 loops must work with the Android WebView codec on minSdk; test a representative
  sample (not the full catalogue).
- Bundled stills remain the fallback; no blank cards.
- Downloading 6,554 files one-by-one is not viable as a single job; batch metadata and UI must
  report progress without rendering thousands of rows.

## 6. Risks and mitigations

| Risk | Severity | Probability | Mitigation | Owner |
|---|---|---|---|---|
| 180px download source is not approved by the media licence | Critical | Medium | Written approval before any public slim release; otherwise keep full only | Maintainer |
| GitHub is slow/blocked in Russia; users cannot get animations | High | High | Support an operator-configured self-hosted `APP_MEDIA_BASE_URL`; document it; full remains default | Maintainer |
| No server for most users; slim is animation-less | High | High | Make slim explicitly "stills first", show full as the recommended download; do not hide the trade-off | Product |
| Updater installs slim over full or vice versa | Critical | Medium | Separate release/tag for slim or variant-aware updater; test both directions | Release |
| Full → slim loses bundled animations with no migration | High | High | Release notes, first-run explanation, separate opt-in APK; do not auto-switch existing users | Product |
| Downloaded media consumes too much storage | Medium | Medium | Size preview, free-space check, manual delete, no auto-download | UX |
| Partial/corrupt file shown as ready | High | Medium | staging + digest + index commit; startup reconciliation | Code |
| Downloading during playback causes stutter | Medium | Medium | two lanes, local reads, no playback deletion until release | Code |
| Licence notice lost in slim | High | Low | always stage `NOTICE.md`; check in bundle validator | Build |
| iOS/PWA/full build broken by a shared config | High | Medium | Android-only mode, separate output, hash iOS directory in tests | Build |
| F-Droid/Play policy rejects network media | High | Medium | keep those channels full; sideload only for MVP | Release |
| New locale strings incomplete | Medium | Low | all packs, locale check in CI | i18n |
| 6,554 clip manifest makes APK bigger/slower | Low | Medium | compact manifest, lazy parse, measured size budget | Code |
| Downloader adds a dependency or native surface | Medium | Medium | reuse existing plugins first; app-local bridge only if necessary; security review | Code |

## 7. Build and release plan

### Phase A: decisions and proof (0.5–1 day)

- confirm purpose, licence and source decisions (section 9);
- build a slim directory from current inputs, no downloads, measure the signed APK;
- verify stills/instructions/workout work offline;
- produce a size report.

### Phase B: manifest and slim build (2–3 days)

- manifest generator + validation;
- `APP_MEDIA_MODE`, `APP_MEDIA_BASE_URL`, slim output;
- bundle checks: no clips in slim, all stills/NOTICE, full unchanged;
- CI checks; no UI yet.

### Phase C: local store and downloader (4–6 days)

- local index/objects/staging/recovery;
- transport and integrity checks;
- queue, pause/cancel/retry, free-space guard;
- tests for crashes, corruption, duplicate batches, cleanup.

### Phase D: UI and resolver (3–4 days)

- `Media.jsx` resolver and per-exercise control;
- Settings storage manager and batch scopes;
- all locales, accessibility, browser click-through.

### Phase E: device and release (2–4 days)

- real device: download, kill/reopen offline, low space, process death, full↔slim;
- signed APK, size, checksums, updater selection;
- release notes and migration copy;
- only then publish.

## 8. Acceptance matrix

| Scenario | Required result |
|---|---|
| Slim first launch offline | Stills, text, plans and workouts work; clips marked not downloaded |
| Download one clip, kill app, go offline, reopen | Clip plays from local storage |
| Download plan/favourites/all | Correct figure, deduplicated, no re-download of valid files |
| Figure change | Correct drawing or still fallback; never other figure's clip |
| Offline / 429 / 5xx | Bounded retries, visible failure, no infinite loop |
| 404 / HTML / wrong hash | Never committed; actionable error |
| Low space | Batch pauses; valid downloads and training data survive |
| Crash during download | Staging removed; verified files survive; task recoverable |
| Index corrupt / file missing | Reconcile; never count missing as ready |
| Delete while playing | Deferred until release; space reported honestly |
| Full → slim | No false promise of old bundled clips; stills/training work |
| Slim → full | Full works; local files remain manageable |
| Updater | Never cross-installs full and slim |
| Full/Web/iOS build | Unchanged |
| Android slim size | At least 60% smaller than full (target) |

## 9. Decisions and open questions

### Resolved

1. **Release channel.** A separate optional sideload APK. Full remains the default; existing users
   are never switched automatically.
2. **Download UX.** Explicit only: one exercise, the current plan, favourites, or all clips;
   Wi-Fi-only by default; manual delete. No automatic plan/library downloads.
3. **Migration.** Keep existing full users on full. Slim is for new or manual installs; no
   transitional full build that saves clips before upgrading.

### Still blocking

4. **Purpose and expected benefit.** The user asked, correctly, whether this only moves storage
   around and therefore has no value. It does **not** guarantee less storage after everything is
   downloaded. It reduces the initial APK, install/update size, and lets a user keep only a subset.
   If that is not worth the complexity, the right project is animation compression/lower quality
   instead. This needs an explicit decision before coding.
5. **Media source and licence.** Which host may serve the 180px clips: a self-hosted openGym
   server, GitHub release assets/Pages, or both? Is there written permission for that distribution?
   A self-hosted-only source has the smallest licence surface but does not work for users without
   a server; a GitHub mirror works out of the box but needs explicit approval and is less reliable
   in Russia.

Until 4 and 5 are answered, implementation can only build the manifest/slim packaging with test
assets and a placeholder source; it must not ship a public slim APK.

## 10. References

- upstream PR #773 and its design notes;
- `scripts/catalogue/stage-media.mjs`, `frontend/src/lib/anim-quality.js`,
  `frontend/src/lib/anim-packs.js`;
- `frontend/src/components/Media.jsx`, `frontend/src/lib/media-store-fs.js`;
- `frontend/android/app/build.gradle`, `frontend/android/app/src/main/res/xml/backup_rules.xml`;
- `frontend/src/lib/update.js`, `scripts/ci/release-check.mjs`;
- `NOTICE.md` exercise media licence.
