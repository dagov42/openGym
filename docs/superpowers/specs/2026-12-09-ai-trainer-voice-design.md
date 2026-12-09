# AI trainer voice: spoken workout cues

Status: **Proposed**, large feature, not implemented. Upstream: #1393, #1390, #1600, #1601, #1602,
#1612, #1829, #1890, #1891, #1892, #1893, #1894, #1905.
Depends on: existing spoken cues (`lib/spoken-cues.js`, `lib/voice.js`), native audio on Android
and iOS.

## Why

openGym already announces a few moments (rest end, set done) in some builds. A trainer voice should
carry the workout without looking at the screen: count the next set in, say what was just done,
name the tempo, call the rest, and keep the phone in the pocket. It must stay local-first: no paid
TTS API, no audio upload, no telemetry.

This spec covers the coach-like voice, not the AI Coach chat. The two may share scripts, but the
voice works with the Coach off.

## Goals

- One opt-in **Trainer voice** switch, off by default.
- A deterministic cue script per workout: start, set call-ahead, set result, rest, next exercise,
  finish, optional tempo cues.
- Ten-second call-ahead before a timed hold or a rest ends, configurable 5 to 30 seconds.
- Voice selection: system voices, with a per-phone choice; a natural voice pack is optional and
  downloaded only on explicit action.
- Works with the screen locked, over music, with Bluetooth, and in the car.
- Every cue is short, translated, and never says a number in a language it cannot pronounce.
- No network is required after the pack is installed.

## Non-goals

- No cloud TTS, no paid API, no voice cloning.
- No always-on microphone and no conversation.
- No autoplay of Coach chat answers.
- No new AI-generated routines here.
- No leaderboard, social voice, or sharing recordings.

## Data

Existing:
- `S.spokenCues` already enables spoken cues.
- `S.voice` and native voice preferences are device-local.
- The workout rows and rest timer are the source of the script.

New, device-local only:
- `S.voiceCues = { on, callAheadSec, tempo, result, rest, next, finish, volume }` with clamped values.
- `S.voicePack` is only a pack id and version; the audio/models live in the native asset pack,
  never in synced data.
- No cue text or workout audio enters the sync document.

A user with the setting off gets exactly today's behaviour.

## Cue script

The script is derived, not stored. A pure scheduler receives a snapshot of the active workout and
the rest/work timer, and returns at most one pending cue:

```js
{ kind: 'start' | 'next' | 'callAhead' | 'result' | 'rest' | 'restEnd' | 'finish' | 'tempo',
  dueAt, textKey, args, priority }
```

Rules:
- Only one cue speaks at a time; a newer high-priority cue cancels a lower one.
- `callAhead` for the next hold or rest at `endsAt - callAheadSec`.
- No cue for a set already announced; a re-tick does not replay it.
- No result cue when the set was undone.
- Rest cues use the profile's rest kind, so a superset round can say "round done".
- Tempo cues only for a configured tempo and only while the hold is running.
- A skipped rest says nothing about the rest it skipped.
- On finish, one summary cue, then stop; no cue after the session ends.

## Native layer

Android:
- `TextToSpeech` for system voices; `SpeechCue` keeps audio focus and ducks music.
- Optional natural voice pack uses the existing asset-delivery mechanism; no network at runtime.
- Rest-over and locked-screen cues go through the existing `RestAlert` foreground service.

iOS:
- `AVSpeechSynthesizer` for system voices; `AVAudioSession` `.duckOthers` and `.mixWithOthers`.
- Optional natural voice pack ships as an on-demand resource; no server.
- Locked-screen cues use the existing background audio session.

The web build speaks only through the browser's SpeechSynthesis and only while the tab is alive;
it is not a target for locked-screen cues.

## UI

- Settings → Voice:
  - Trainer voice on/off.
  - Voice picker and Preview.
  - Call-ahead 5/10/20/30 s.
  - What to say: results, rest, next exercise, tempo, finish.
  - Natural voice download, with size and delete.
- Workout header: a small voice button to mute for this session.
- The workout settings sheet repeats the same choices for the current session.
- No modal on first use; the settings row says what will be spoken.

## Accessibility and privacy

- All cues have text equivalents on screen; a deaf user loses nothing.
- Every spoken line uses `t()` and the exercise-name language rules.
- No audio leaves the phone; the diagnostics bundle never includes voice text or audio.
- A downloaded voice pack is a local asset; deleting it falls back to the system voice.

## Corner cases

- Screen locked, app backgrounded, phone in silent mode, vibrate-only.
- Bluetooth headset connected/disconnected mid-rest.
- A phone call or another audio app takes focus; resume after the interruption.
- Voice unavailable or removed; fall back to the system default or stay silent with a toast.
- RTL and languages with a different number reading; numbers formatted by `fmtNum`.
- Workout paused, resumed, abandoned, finished from the watch.
- Per-side sets and supersets; no duplicate side announcement.
- Reduced motion does not affect sound.
- Battery: no wake lock while no cue is pending.

## Tests

Pure:
- Scheduler fake clock: start, call-ahead, result, rest, skip, finish, no duplicate on re-tick.
- Priority and cancellation.
- Locale keys present in all 25 packs; pt-BR fingerprint.
- No network call in the scheduler.

Native/manual:
- Locked screen Android and iOS, music ducking, Bluetooth, silent mode.
- Natural pack download, delete, fallback.
- Battery and notification permission denial.

## Rollout

1. Scheduler and text keys behind the off-by-default setting.
2. Android system voice and locked-screen cues.
3. iOS system voice and ducking.
4. Optional natural voice pack.
5. Only then consider the trainer-mode arc and recaps from #1892.

## Risks

- Voice is culturally sensitive; keep the default voice plain and never shame.
- A wrong cue is worse than no cue; the scheduler must fail closed when the row moved.
- Natural voice assets add hundreds of MB; keep them optional and deletable.
