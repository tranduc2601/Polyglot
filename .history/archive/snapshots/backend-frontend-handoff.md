---
status: historical-snapshot
owner: architecture
snapshot_date: 2026-10-26
---

# Backend / frontend development handoff

Updated 2026-10-23. The user owns the frontend; this chat owns backend work. Preserve concurrent frontend files and the user's running services.

## Local connection

Open the frontend at **http://localhost:5173**. Existing Vite configuration proxies `/api` to `http://127.0.0.1:4100`; use relative `/api/v1/...` URLs. Gateway's normal `WEB_ORIGIN` default is `http://localhost:5173`. Keep the browser hostname consistent for session cookies. No additional browser CORS configuration is needed for this proxy arrangement.

User-confirmed frontend URL: **http://localhost:5173** (2026-10-23). Re-read `apps/web/vite.config.ts`, `scripts/service.ts` and `.env.example`: the existing proxy and default origin already match, so no runtime/configuration change is required. The confirmation identifies the intended URL; fresh read-only requests to the frontend, its proxied time endpoint and Gateway readiness did not establish a live connection during this check.

Fresh live checks through that frontend:

| Request | Observed result | What this establishes |
| --- | --- | --- |
| `GET /` | 200 HTML | Vite responds |
| `GET /api/v1/time` | 200 JSON with `data.serverTime` | Frontend proxy reaches Gateway |
| Gateway `GET /health/ready` | 200, gateway ready | Gateway readiness only |
| Unauthenticated `POST /api/v1/tutor/chat`, Origin `http://localhost:5173` | 401 `UNAUTHENTICATED` | Correct origin accepted; authentication still required |
| Same request, Origin `http://example.invalid` | 403 `INVALID_ORIGIN` | Foreign mutation origin rejected |

These checks did not create accounts, change configuration, restart services or prove an authenticated user workflow. They describe the recorded probe `.data/task5-probes/p09-fe-origin-1792697323380.json`; a subsequent read-only check found ports 4100/5173 closed (`ECONNREFUSED`). This chat did not stop those user processes. Ports 4100–4104/5173 belong to the user's runtime. Separate frozen verification runs backend 4200–4204 with observation migrations enabled; Vite 5196 was restored after the reboot described below. Its checkpoint/model/observation acceptance does not enable those capabilities in the user's runtime.

## Course entry and scoped coaching

`CourseAccessState.entryAssessmentRequired?: boolean` is the server's prerequisite decision. An earned checkpoint grant can set it false while actual placement evidence remains null. Do not infer that every null placement blocks entry, or replace null evidence with a made-up score. Existing legacy consumers can retain their fallback when the optional field is absent.

`POST /api/v1/tutor/chat` retains its public body: `requestId` (UUID), `locale` (`vi`, `en`, `zh`), natural-language `question`, and `scope`. Checkpoint practice scope is `{kind:"checkpointPractice", attemptId, questionId}` using the real issued identifiers. The backend resolves the owned, version-pinned question/options. The client must not serialize lesson metadata into the learner's question. Typed practice context is internal to the backend; there is no additional client request field.

Exact request replay does not duplicate chat history. Unrelated practice-context requests return 422 `HELP_CONTEXT_MISS`; foreign attempts are not exposed (404); active formal assessments forbid assistance (403). UI locale, explanation locale and course language remain independent. The P08 canonical evidence describes the exact verified cases and model limitations.

## P09 examination observations — implementation contract, rollout pending

Backend routes already exist. On an unmigrated database, `EXAM_OBSERVATIONS_ENABLED=1` installs the observation schema. Migration/preservation gates passed for the separate owned QA only; canonical integration is still pending. Keep the user's environment unchanged until its own rollout gates pass. When the flag is off and the schema is absent, observations return 503 `OBSERVATIONS_UNAVAILABLE`; do not treat that as an exam grading failure. An already installed schema remains discoverable after the flag is turned off, so the flag is not a rollback or emergency route-disable switch.

Use `/api/v1/attempts/:id` for placement/lesson exam/course checkpoint, or `/api/v1/matches/:id` for ranked matches:

| Method and suffix | Body / response |
| --- | --- |
| `POST /observation-session` | `{sessionEpoch:UUID}`; server returns resource/scope/epoch, `startedAt`, `leaseUntil`, `serverTime`, `storedEvents` |
| `POST /observations` | `{sessionEpoch, reportedDroppedThrough, events:[{eventId,sequence,kind,elapsedMs,questionId?}]}`; returns acknowledged sequence numbers and epoch |
| `GET /observations` | Owner summary; explicit `ownerId` requires admin when another owner's summary is requested |
| `GET /observation-review` | Owner/admin case and immutable action history, or null |
| `POST /observation-review` | Admin opens a closed resource: `{requestId,ownerId,note}` |
| `POST /observation-review/actions` | `{requestId,expectedRevision,action,note,ownerId?}`; learner `explain` for self, admin `dismiss`/`clarify` |

Events: `visible`, `hidden`, `fullscreen-enter`, `fullscreen-exit`, `question-enter`, `question-leave`, `heartbeat`, `gap`, `session-end`. Only question enter/leave carry a known `questionId`; no answers, keystrokes, clipboard, screenshots or external URLs are accepted. `sequence` starts at 1; UUID event identities and payload must remain identical on retry. Maximum 20 events/16KiB per batch,256 unique events and 16 epochs per resource; lease 30 seconds, ordinary flush 10 seconds. A second live writer gets 409 `OBSERVATION_WRITER_BUSY`; ended epochs require a new claim, preserving the old outbox's identities for replay.

Same identity with different payload is 409 `OBSERVATION_CONFLICT`. Capacity pressure is 429 `OBSERVATIONS_BUSY` with `Retry-After: 1`; do not generate new event identities or aggressively retry. A per-process budget admits 4 operations and 2 per account, with no waiting queue. Exact persisted replay precedes event quota/closed-epoch checks. Grade submission and server deadlines remain independent of telemetry.

`elapsedMs` is a monotonic client estimate clamped to the server lease/deadline. Summaries explicitly report `assurance:"client-reported"`, quality/flags, per-question `activeMs`/reliability, `activeVisibleMs`, `observedWallMs`, hidden episodes, fullscreen exits and nullable `meanAnswerMs`. Missing/unreliable answered timing yields null, not zero. These signals never automatically alter a grade or ban a learner.

Frontend responsibilities remain separate acceptance work: DOM Fullscreen API from the start click, preserving drafts/deadlines on exit, account/resource/epoch-scoped outboxes, identical retry after lost acknowledgement, visibility episodes rather than blur, and honest unsupported/refused capability handling. Backend tests cannot certify physical Escape/minimize/IME/mobile permissions or the current Cinematic UI. See `exam-observation-support.md` for the remaining device matrix.

## Current verification and the next handoff

Backend P09 canonical verification now covers all 17 courses plus placement, lesson exam and ranked English/Chinese through real Gateway/Identity/PostgreSQL. Exact observation replay, writer conflicts, privacy rejection, accepted-answer timing, unchanged grade/deadline and retained historical data passed. The client events in that 21 scope API run are synthetic; see `exam-observation-current-native-evidence.json` for the separate, incomplete native browser evidence. Do not mark the whole P09/N12 gate complete from backend results.

For a physical desktop check, the separate owned QA is available at **http://127.0.0.1:5196** with backend 4200–4204. It uses the frozen Basic frontend; the user's frontend 5173 remains separately owned. Register a test learner, choose English or Chinese and start placement. Then check:

1. Starting from the actual click enters DOM fullscreen before the timed assessment appears.
2. Select an answer; use physical Escape, switch to another browser tab, minimize/restore the window, then return. The saved answer remains and the server deadline continues.
3. Return to fullscreen, revisit questions, reload, and confirm answer recovery. Another tab may be refused the observation writer while the old 30 second lease is live; it must not reset the exam or discard accepted answers.
4. Complete the assessment and inspect the observation summary. Hidden episodes must correspond to actual native visibility transitions, not blur alone. Incomplete timing stays qualified/null, and never changes the grade.
5. Record the actual browser/version, desktop/mobile, OS input method and observed result. Physical Chinese/Vietnamese IME, permission dialogs and mobile engines need their own checks; untested cases remain unverified.

The earlier headless browser gate failed to establish its hidden-transition witness. A later run on pinned frontend635e70cb passed both application cases with every original assertion preserved, using an independent synchronous native-event witness. Console and exposed async bindings lost the old document's hidden event during HTTP reload; the stored witness retained it with `isTrusted:true`. This corrects test measurement, not production observation code. Physical/device/current Cinematic acceptance remains incomplete; see `p09-current-frontend-evidence.json`.

Independent P10 media verification now has 12 source checks,5 native backend checks and one real two-account browser/HTTP/PostgreSQL flow with fake devices. Saved audio/video decode both synthetic contributors; consent withdrawal, owned save/delete and cleanup are checked. See `media-current-native-evidence.json`. This is an isolated Practice-component result, not physical hardware, TURN/cross-network or current Cinematic acceptance. The existing canonical QA still has media/speech off; this independent verification does not bypass the ordered P09/P10 rollout gates.

The user subsequently authorized **parallel P10 integration on separate private QA while P09 stays open**. This limited sequencing change does not accept physical/device tests or enable media on original QA 4200/5196 or the user's5173 runtime. The Gateway routes, request fields and local-device responsibilities are documented in [media-backend-contract.md](../api/media-backend-contract.md). Full-app verification is tracked separately from the earlier isolated Practice result.

That separate full Basic application flow now passes: two actual UI logins, sidebar navigation, matchmaking, received RTP, explicit recording consent/start, owned audio/video save/delete, peer revoke and cleanup. Native Chrome/HTTP/PostgreSQL/MediaRecorder/IndexedDB are real; capture sources are synthetic calibration devices. One test passed with zero failures/skips, preserving all 65 original assertion blocks and 35 original await-expect lines. See [media-full-app-qa-evidence.json](../evidence/media-full-app-qa-evidence.json). A backend worker separates service execution from Vite cold compilation; no production timeout was changed. Physical hardware/TURN/current Cinematic and P09 remain open. The completed test's ephemeral QA ports closed. A separate supervised private 5199 runtime is now ready; see `media-live-device-qa-evidence.json`. It depends on retained Codex exec session 19291, not a deployed service.

User correction: all requested human checks now belong in the single external `<workspace-root>/Polyglot-kiem-tra-thu-cong.txt`, including P09. It contains the live QA URLs, dedicated test credentials, check IDs and result fields. A/B Sign in was verified through the actual UI on both 5196 and 5199 (four cases); passwords are outside source and are not repeated here. Preserve the user's annotations and add future manual checks there rather than repeating chat questions. The user's original login failure is not diagnosed solely by these passing dedicated-account cases. See `manual-qa-handoff-evidence.json`.

## Natural-language tutoring fix and recovered runtime

The main backend source now includes `TUTOR-NATURAL-HELP-01/02` (`5275c14d`, `10e800f6`). Ordinary Vietnamese/English/Chinese requests to explain the current exercise use that owned question rather than interpreting “I am stuck” or “我看不懂” as vocabulary to teach. Short source excerpts retain relevant authored explanation in the requested language. Specific word requests keep their original intent; mixed requests cannot borrow exercise context to answer unrelated questions. Public chat payload and formal-exam restrictions are unchanged.

The final candidate passed 42 source tests, backend TypeScript and four real API/model cases with exact replay and 16 unrelated/mixed-request rejections. See `tutor-natural-help-evidence.json` for exact scopes and remaining limitations; this does not establish unrestricted teaching quality.

The machine rebooted at 2026-10-23 08:07+07. The owned PostgreSQL cluster was recovered in place through normal WAL recovery, without reinitialization/restore, and the same pinned cached model was restarted after verifying all five blobs. The original P09 QA is restored at 5196/4200–4204 using its frozen provider. The new provider is separately available through candidate Gateway 4207/Tutor 4206 and is integrated in main source; it has not been silently swapped into that frozen QA. The user's frontend 5173 and gateway 4100 configuration were preserved.

Post-recovery checks retain durable learning/history rows from 53 table projections and the same four database OIDs. Two own QA daily help counters increased as requests were made; three original ephemeral two-minute rate-counter hashes no longer appear. Their former buckets were not retained in the hash-only baseline, so complete original-value retention for all 55 tables is not claimed. New owner receipts under `.data/task5-probes/tutor-natural-postboot-*` supersede pre-reboot PID assumptions.

## Overlapping tutoring evidence repair — 2026-10-23

`TUTOR-EVIDENCE-OVERLAP-01` fixes the repeated Chinese explanation visible in the earlier real-model sample. If a selected passage is already present as a complete line/block inside another selected passage, render the complete authored block once. Partial-line matches and distinct passages remain intact; no new facts, translations or API fields are generated. Backend TypeScript and all 44 affected Tutor tests pass. After RAM became available, all four direct cached-model cases and four authenticated actual API cases passed, with 16 unrelated/mixed-request rejections, exact replay and one scoped history entry per accepted request. See `tutor-overlap-evidence.json` for source hashes, transcripts and limits.

The updated provider is running on the separate candidate Gateway 4207/Tutor 4206, pinned worktree4a66720c (same provider/test bytes as main 85 cacecd). Only the idle old candidate 21480 was stopped through its held native handle; its replacement is 10400 under manager 22056. PostgreSQL, model, original QA 4200–4204 and frozen frontend 5196 retained their process births. No schema changes or user FE restarts occurred. Original durable data retention was rechecked after the normal owned practice/chat/cancel API activity, with the same previously qualified quota/rate exceptions. Original QA 4200 retains its frozen provider.

Fresh supported Browser/Windows-control preflight returned `privileged native pipe bridge is not available; browser-client is not trusted` and `Windows Computer Use Sky runtime is unavailable`. No desktop input was issued. Physical Escape/tab/minimize/IME/mobile acceptance remains unverified; backend 4200 and frozen frontend 5196 still responded 200 during the read-only check.

A subsequent about:blank headless-Chrome diagnostic observed no native hidden event in five browser-protocol paths, even after disabling focus emulation and allowing event dispatch to settle. This narrows the failed browser gate to an unfulfilled visibility precondition in the tested environment, rather than asserting an application defect from tab focus alone. See `exam-observation-headless-capability-evidence.json`; the original failed run remains failed and the physical/device gate remains open.

## Current FE snapshot and real backend verification

Frontend635e70cb was tested in a separate clean worktree, with ephemeral Vite 5198/Gateway 4209 and the existing owned QA domain services. Two contract cases (English 1280px, Chinese 320px) verified root fullscreen at formal issue,20 question navigation, A–D choices, accepted-answer reload, unchanged server deadline/10%fixture grade and active-exam Tutor 403. Both workspace screenshots were opened for inspection. This snapshot does not accept later concurrent frontend edits or Cinematic mode.

The stronger application run then passed all 20 original observation assertions and 16 original expectations. English replayed the exact batch after a lost actual storage acknowledgement, reacquired a writer after 40.174s, and recorded one trusted hidden witness matching one server episode. Chinese recorded zero native hidden episodes and the summary correctly remained zero; both second writers were denied 409, programmatic fullscreen exit/return retained answers/deadlines, and a client clock 2099 did not change the server result. English timing remained qualified/null after incomplete telemetry; Chinese had a supported observed estimate. No physical Escape or device support is inferred from these results.

Ephemeral 5198/4209 closed after the runs. PostgreSQL/model/original QA/frozen frontend/candidate process births were retained, published audio manifest matched before/after, and read-only historical preservation passed with the same previously qualified quota/rate exceptions. Evidence: `p09-current-frontend-evidence.json`. Original QA 5196 remains stable for the pending physical check; no canonical media activation or later queue gate was performed.


## Local runtime recovery — 2026-10-26

Current Polyglot URL is http://localhost:5174, using own Vite 20804 and gateway/domain process 17788 on 127.0.0.1:4100–4104. At recovery,5173 was a different TravelEasy checkout; it was not stopped by this task and was later absent. No product port/proxy config was rewritten; explicit launch arguments and gateway origin use 5174. Prior 5173/QA/model process statements above are historical, not current liveness. Separate physical QA 5196/5199 was not restored.

Four current main embedded databases were cold-copied/validated before opening. Their 54 tables/1663 rows have equal semantic hashes before/after constructors. Final 14 local HTTP checks pass, including all readiness, nonempty catalog/server time/status through 5174, anonymous 401 and invalid-origin 403. AI/ASR/caption providers are off; no account reset or new credentials. Backup/script/stop/status instructions are in <workspace-root>/polyglot-workspace/Polyglot-runtime-20261026.txt. Runtime JSON/PID alone is not future liveness.

The external preflight/launcher now share exclusive ownership through backup/startup, and failed app/DB close retains the lease for intervention. Actual-source dummy cleanup checks reproduce 1 pass/2 fail before the fix and 3 pass after; live-lease/concurrent-copy refusal and final 4DB preflight pass. Source-only review found no remaining P1/P2 in this modified logic; actual faulty DB close was not injected. Evidence: external backlog-20261025/integration-B43-evidence.json. This local readiness does not close physical/media/TURN/calibration/provider or release gates.


## Existing-main scope correction and staging — 26/10/2026

At 07:28 UTC local5174passed14readiness/origin/anonymous checks under ownBE 5984/FE 17684 with providers off. These are connectivity checks. The actual anonymous main catalog has 17 courses/169 published lessons and 0 checkpoint-capable courses; the earlier 340 native-QA acceptance is a separate dataset. Main has 340 canonical drafts, but release heads/feature activation have not advanced. Original main account/learning rows remain unchanged after the guarded publication attempt.

B45derivative publication/rollback and B46assessment migrations pass with old 18 owner pins preserved; see main-assessment-staging.md and script-voice-coverage.md. Actual main publication stopped before opening Learning because there is no existing active admin. The pending user decision must authorize any different maintenance authority; no role promotion, real account creation or forged browser session was performed. New questions were appended to the existing external manual TXT with original bytes retained. Runtime process IDs/JSON are snapshots, not future liveness.


B47 private QA recovery was not started: available physical RAM2.84GiB is below its existing 5GiB admission, and pg_controldata.exe was refused by Lean-ctx before execution. The PostgreSQL 5432 Windows service was identified as a separate data directory and left untouched. Existing P10 launchers contain stale PID/source pins; see private-qa-recovery-2026-10-26.md. External manual TXT was appended with original bytes/annotations retained.

B48 independently verified17x20publication followed by checkpoint migrations and34actual20question forms on a new main-backup derivative: seeded 13/20 completion denied,14/20 eligible,65 fail/70 pass, exact same-language progression, replay/one-result invariants,31 post-migration baseline tables and 18 oldpins preserved. Dummy fixtures and production audio only; no real learning/calibration or device acceptance. See main-checkpoint-integration.md and external checkpoint-B48-evidence.json. Main remains 169 lessons/checkpoints 0 pending explicit operator authority, with no main role/data/flag changes.
