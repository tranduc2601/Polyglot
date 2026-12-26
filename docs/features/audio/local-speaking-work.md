---
status: active
owner: audio-speech
last_verified: 2026-12-19
---

# Local speaking lifecycle and server writing quota

This specification defines browser-local speaking capture ownership, IndexedDB storage limits, and the server-side UTC daily writing save quota (`learning_work_commands` in [Learning Physical Schema](../../architecture/data/schema/learning.md)). It does not cover automatic cloud pronunciation scoring or cross-device recording sync.

## Recorder ownership and recovery

Speaking starts only after explicit consent and a successful browser microphone request. Each recorder callback checks that its recorder is still the active recorder of the mounted component. Releasing a capture clears the active reference before detaching stop/error/data handlers and stopping the recorder, timeout, interval and microphone tracks. A delayed callback from an earlier failed capture therefore cannot stop the next capture's microphone, replace its timer, reset its UI or save failed audio over the new clip.

Normal stop retains the final data event, releases capture resources and saves a private clip to IndexedDB. Error discards the failed capture and offers another start. Component cleanup releases resources and ignores late microphone permission or recording events. Account/lesson/task components remain scoped separately. A storage failure retains a pending clip for explicit retry/export rather than reporting a successful save.

A regression uses real browser MediaRecorder/getUserMedia with a fake microphone device, while controlling the delivery order of the first recorder's error and delayed callbacks. Before the fix, delivering old events ended the second capture's live tracks. After the fix, the second capture continues, its timer advances, no old clip appears, and stopping it produces one clip preserved after reload; both captures' tracks end. The error event uses the browser ErrorEvent shape so the test and production types agree.

Four browser cases pass in one execution (16.1s): normal consent/record/replay/download/delete/reload, delayed old stop/error versus the next capture, permission denial, and an account change while microphone permission is pending. After correcting the test event type, the delayed-event case passes again (9.0s). This is native browser media handling with controlled failure ordering and a fake device; it does not prove human microphone quality, mobile/OS permission behavior or phonetic accuracy.

Limits remain 180 seconds, 3 MiB per clip and 50 MiB per account in this browser. Local clips are not uploaded, synced or automatically graded. Their duration uses a monotonic browser timer for recording management; it does not award server learning streaks or assessment credit. Account scoping protects normal application views, not an account against someone controlling the same browser's developer tools/storage.

## Writing save quota

Productive work uses server `now()` and an explicit UTC midnight: convert the timestamp to UTC, truncate that UTC wall time to a day, then convert it back to a timestamp with time zone. The comparison is independent of a database session's TimeZone and the learner's system clock. The existing maximum is 500 new commands per account per UTC day; it is not an AI inference quota or proficiency score.

The existing account row lock, ownership/version validation, optimistic revision and request ID/payload hash remain unchanged. A previously stored request returns its original response before quota evaluation, so retrying a lost response at the limit does not consume another slot. A new request beyond the limit is rejected and does not advance the work revision.

A real Learning/PGlite regression seeds independently computed UTC timestamps and changes database TimeZone to Pacific/Kiritimati and Etc/GMT+12. It checks yesterday's commands do not count against today, 500 current-day commands block a new request, and replay still returns the identical saved response at the limit. Before the fix, the shifted local boundary allowed a new command beyond the intended UTC quota; after the fix all branches pass. The original private/versioned/concurrent save test also passes (2/2 in 5.84s).

This proves the SQL/transaction behavior on PGlite. Actual PostgreSQL and supported-runtime verification remains required; no database or learner data was reset. Existing command retention policy and the separate server streak/time-zone product policy were not changed by this correction.
