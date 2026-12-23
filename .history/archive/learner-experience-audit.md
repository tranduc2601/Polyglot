# Learner-experience improvement audit

Baseline `4640fb7`, branch `feat/platform`, authoritative desktop workspace.
This is a new goal after the completed core delivery. **Goal active.** Verify all
current requirements and final integration/review, then continue P00 in the
[authorized follow-up queue](../../pending-task-queue.json), as instructed on
2026-10-16. Future product changes remain pending until this milestone passes.

Binding [spec](superpowers/specs/2026-10-10-learner-experience.md) and
[plan](superpowers/plans/2026-10-10-learner-experience.md).

## Current checkpoint (2026-10-17; U1–U12 local acceptance verified)

The single final independent review of candidate `c3501d4` returned five Important
findings and one adjacent explanation-locale Minor. All are resolved in one fix
pass, with meaningful regressions and no second reviewer/review. Completed
placement refresh now restores its result; retakes are explicit/replay safe;
answers save without trailing-delay starvation; server time accounts for transit;
unaccepted changes are reported and drafts retained; unrelated lexical tutor
matches are not successful fallback; long recording segments retain all feedback.
[Review, rulings and fixes](reviews/2026-10-17-u1-u12-final-review.md).

Fresh source **156/156**, no skips/failures (117.437s), typecheck0, PostgreSQL
**3/3**, actual learner/browser **25/25 + 13/13**, focused component/browser
**8/8**, and actual pinned local-model answerability **3 rejected + 1 relevant**
pass. Build0 in21.00s; all **6,535** canonical audio files match public/new build/
raw Git blobs (1,912,998,125bytes), plus **108** non-audio public build files.
The full3,267 catalog remains audio commit `01f2a7e`: English1,420 retained,
Mandarin1,847 Serena. Manifest SHA256
`c069bd3ab47024c88aff441357412f5e4cb33ba93ccdfb7395123c7707d7a546`.

Immutable audio playback proofs from2026-10-16 remain applicable: public core
23/23, longest/mixed320/375px6/6, alignment/metadata recovery6/6. The reviewed
mobile screenshots and source/WAV/native timing evidence remain preserved.
Heard samples do not certify every utterance, physical microphones, unrestricted
grammar, proficiency/psychometrics or production-scale capacity. All declined
review scopes are ruled on explicitly in the linked review document.

This closes the U1–U12 local milestone, not the overall goal or public launch.
Continue authorized P00, then P01–P11; future queue features are not represented
as delivered. No deployment, push, purchase, data reset or model download.

## Earlier preparation checkpoints

2026-10-12 largest-source checkpoint: the new candidate completes the actual
1,160-unit Mandarin reading in 16 fragments, with native acoustic timing,
13.04 MB of PCM and a passing full-asset verification. Two actual mobile cases
pass, seeking both sides of all 15 chunk joins and highlighting the original
`75%` source token. The current importer also freshly verifies all 1,420 English
cache assets. Public audio and listening acceptance remain unchanged; Task 5
is partial. See [audio evidence](audio-alignment.md).

2026-10-12 orchestration checkpoint: a maintained staged-catalog command now
plans complete inputs, resumes validated Qwen/acoustic caches, reuses native
English and writes the manifest only after complete verification. A real
`en-c2-01`/`zh-1-01` pilot passes generation, verification and cache reconstruction;
four actual 320/375px lesson playback cases pass. All 3,267 source plans and
expected 1,420 English cache triplets pass planning/presence checks. This is
not full-catalog generation or listening acceptance. Task 5 remains partial;
see [audio evidence and command](audio-alignment.md).

2026-10-11 provider checkpoint: maintained isolated Qwen PCM and MFA workers
now run through the standard process transport and retain source/WAV/model
evidence. Three real curriculum excerpts generate and align successfully:
32/32 units, measured peak reserved GPU memory 2 GiB. Provider regressions 5/5,
MFA-worker regressions 4/4 and the existing preparation/mapping/acoustic checks
pass; default native preflight still works. Public audio remains unchanged.
These are adapter proofs, with voice listening, full catalog orchestration and
publication still required. See [audio evidence](audio-alignment.md).

2026-10-11 preparation checkpoint: the standard aligned CLI now persists and
validates bounded Mandarin chunks, protects contextual pronunciation phrases,
and resumes after interruption. Preparation 19/19, mapping 14/14, acoustic 8/8;
all 3,267 inputs preserve exact source in planning. Real complete `zh-1-01`
generation/verification/reconstruction pass and reproduce identical PCM; actual
320/375px lesson playback passes 2/2. These are preparation/timing proofs on the
original voice. A/B rejection stands, E/F listening is pending, public audio
remains unchanged and Task 5 is partial. See [audio evidence](audio-alignment.md).

## Requirement matrix (final integration pending)

| Requirement | Fresh verified result | Remaining gate / practical limit |
| --- | --- | --- |
| U1 Copy | VI/EN/ZH learner/admin/settings/library/community screen audit in the native 38-case suite. Validation, consent and teaching remain. | Review resolved; no remaining U1–U12 gate. |
| U2 Server deadline | Versioned autosave, expiry, refresh, client-clock resistance, lost acknowledgements and account isolation; actual PostgreSQL deadline check and native browser recovery. | Review resolved; no remaining U1–U12 gate. |
| U3 Assessment layout | English/Mandarin and legacy four-choice questions, original active passage, navigation and narrow layout pass native tests. | Review resolved; physical-device IME differs from automated composition tests. |
| U4 Word following | Exact source/WAV/native timing coverage for all3,267; actual-public longest/mixed320/375 playback, all joins, percentage, seeking, speed, pause and replay pass. | Review resolved; timing checks are not phonetic certification. |
| U5 Contents | Native desktop/mobile focus navigation reaches actual lesson sections without replacing route or drafts. | Review resolved; no remaining U1–U12 gate. |
| U6 Speaking | Native MediaRecorder consent/save/reload/play/history and separate consented ASR upload pass; late events, permission denial and account switching pass component/native recovery. | Review resolved; audio fixtures do not certify physical microphones. |
| U7 Feedback | Native EN/ZH writing and captured Mandarin submission produce actionable source/model/rubric evidence; revisions and owned history survive reload and guide next practice. | Review resolved; no unrestricted grammar or phoneme/proficiency score certification. |
| U8 Voice | Accepted Serena/Vivian listening; fullSerena3267 publication, source/license/PCM/native timing checks, actual public playback and build/Git preservation pass; English retained. | Review resolved; heard samples do not certify every generated passage. |
| U9 Catalog | Native language selection/reload, per-course completed/total, level order and eligible next lesson pass. | Review resolved; no remaining U1–U12 gate. |
| U10 Assistant | Native bottom-right open/close/focus/mobile bounds, owned history, route/account response isolation, retries/cancellation and exam exclusion pass. | Review resolved; global-site chat belongs to the pending queue. |
| U11 Help | Six actual VI/EN/ZH local-model evidence selections inspected, two unrelated/unsafe questions rejected; native advanced answer and server bounds/history/cancellation tests pass. | Review resolved; authored evidence selection is not unrestricted generation or production-capacity certification. |
| U12 Progress | Native completed/remaining/weak-next work, cross-course/locale separation, replay and server calendar/client-year2099 checks pass; PostgreSQL daily/quota checks pass. | Review resolved; no remaining U1–U12 gate. |

## Mixed-source coverage checkpoint (2026-10-11)

Both full mixed reading and actual speaking-model response pass measured composition,
complete source/WAV/native timing checks and four real mobile playback cases, including
script transitions. Bounded exact-source chunks persist verified results and resolve
observed monolithic neural runtime limits. All eight exceptional source classes have
actual timing proofs; all 1,847 Mandarin inputs now pass source/lexicon planning.
This is original-voice timing evidence and input eligibility, not improved voice
acceptance or all-catalog acoustic publication. E/F listening remains pending.
Task5 partial, Task6 pending. [Detailed evidence](audio-alignment.md#complete-mixed-source-and-exceptional-input-checkpoint-2026-10-11).

## Instructed voice comparison checkpoint (2026-10-11)

Qwen 1.7B NF4 produced actual E/F same-source120UTF16 comparison WAVs within
240s/sample and 3.53GB peak reserved GPU memory. Both WAV/header/hash checks,
168-source-unit native acoustic mapping and four 320px/375px browser playback
cases pass. Original A/B remain rejected; the E/F question supersedes C/D and
has no acceptance yet. Full catalog generation/publication has not started.
Task5 partial, Task6 pending. [Voice evidence](audio-alignment.md#larger-voice-model-checkpoint-2026-10-11).

## Acoustic alignment checkpoint (2026-10-11)

The isolated native MFA/Kaldi probe produces complete 84-character acoustic maps
for both provisional C/D WAVs; reader method `acoustic-forced-v1` keeps
source/WAV binding and complete lexical guards without invented timings.
Meaningful RED→GREEN regression, source 154/154 and typecheck pass; actual
C/D plus English mobile playback 8/8 passes with hashed metadata, seek, speed,
replay and visible current tokens. Full English staging 1,420/1,420 native
source/trace/model/WAV hash and byte budgets verified. No public catalog change.
Mandarin dictionary-only input coverage 1,745/1,847 leaves 102 needing extra
mapping; broad acoustic coverage and voice acceptance remain outstanding.
MFA timing is not pronunciation/naturalness certification. See
[audio evidence](audio-alignment.md#acoustic-alignment-checkpoint-2026-10-11).
Task5 partial; Task6 pending; goal active.

## Verification and actual runtime

### Combined native integration and current build (2026-10-11)

The current combined native suite passed 48/48 in 4.4 minutes across placement,
curriculum, scoped assistance, productive feedback, copy/locales, cross-course
progress and both audio regression groups. Identity/Gateway/PostgreSQL, local
Qwen selection and Whisper recognition are real. Staged audio previews route
verified sidecar/WAV bytes while retaining real released lesson API responses.
The actual advanced assistant request used the pinned local model; no cloud
call or model download was introduced. Native media/feedback/history flows
also passed together with the new calendar clock check.

Build passed in 13.10 seconds. Independent byte comparison found all 6,643
current public files / 1,966,315,765 bytes identical in `dist/web`, including
the original 3,267-entry audio catalog. Its manifest SHA-256 remains
`f0e75ce60d433ccfe93305351fafea533d773d951525a501fb596326e16432fc`.
This proves the current build preserves current assets; it does not validate
or publish the incomplete controlled candidate. Source 153/153 and typecheck
from the preceding calendar checkpoint remain the current code checks.

The updated same-source A/B pair compares original `zf_001` (22.4707s) with
controlled `melo-zh` (25.4955s); both actual WAV hashes were checked before
sharing. The new optional listening question supersedes the older random
candidate question. The user's answer was **both voices still need improvement**.
Neither voice has listening acceptance. The controlled producer was cancelled
after verifying its parent PID/creation and Mandarin worker command; the parent
unwound its cleanup and both native workers exited. No candidate manifest was
published. Technical stability checks remain useful, but do not satisfy U8.
New voice samples must pass listening evaluation before another full batch.
Final complete-catalog audit, publication, updated asset build and fresh
whole-branch review remain required.

### Cross-course completion checkpoint (2026-10-11)

The activity calendar previously generated UTC date labels while native
Learning credits and streaks use the server's `Asia/Saigon` civil day. Between
local midnight and 07:00, that omitted today's credited square. The UI now
anchors its 28 dates to the returned server timestamp and credit timezone,
then enumerates civil dates without client-clock or daylight-saving shifts.
Four boundary/clock tests reproduced the old UTC behavior, then passed 4/4:
local midnight, year boundary, leap day, daylight saving and a client clock
set to 2099. The actual native progress flow also passed after setting the
browser clock to 2099 and reloading: the last square still matches the real
server civil day and today's real completion remains marked. Server grading,
credit storage and streak calculation are unchanged.

The maintained native progress flow registers a fresh learner, enrolls in
`en-a1`, `en-b1` and `zh-1`, and establishes real placement results. The learner
then completes actual English/Mandarin lessons through the UI. Course progress,
remaining count and the next lesson update immediately; replaying each exact
submission leaves completed lessons, session count and streak unchanged. A
zero-score submission in the other English course earns no completion.

VI/EN/ZH catalog, course and dashboard screens retain the exact per-course
counts through language filtering, UI-locale changes and reload: 1/12, 0/12
and 1/10. Native Identity/Gateway/PostgreSQL are real, with no API mocks or
direct progress mutation. The flow passed 1/1 in 20.0 seconds; typecheck passed.
The initial ambiguous Back-to-course locator was a test-fixture error, not a
product failure. This supplies U9/U12 completion evidence, while final
whole-goal integration and independent review remain pending.

### Broad product-copy checkpoint (2026-10-11, before final integration)

A follow-up semantic audit found that removing `FOUNDATION V1` also removed
the leaderboard's useful scope. Native Community results are restricted to
the foundation quiz ruleset, with separate English/Mandarin queries. The
header now names that scope in plain VI/EN/ZH product language, without an
implementation version marker. Correctly scoped native assertions reproduced
the missing description in all three locales, then the full 45-state copy
audit passed 3/3 in 22.4 seconds; typecheck passed. The first selector typo
(`page-header` instead of `page-heading`) was fixture error, not product RED.

The native copy audit covers 15 screens/states in each UI locale (VI/EN/ZH):
home, catalog, course, lesson, practice, workshop, library, graded/private
history, rankings, settings, authentication, and all four admin panels.
Identity, Gateway and the owned PostgreSQL databases are real; no API responses
are mocked. Each locale has a fresh learner with an actual graded placement,
then only that new QA account receives the admin role in the strictly guarded
QA Identity database. Existing learner/admin accounts remain untouched.

The completed audit reproduced implementation notices in all three locales
(3 failing cases), then passed 3/3 in 26.9 seconds after removal. Practice no
longer announces unconnected media services; rankings omit the development
edition marker; settings omit clock-manipulation commentary. History uses
localized assessment types and plain time labels instead of internal course
IDs, mode values and snapshot version columns. Personal draft revision numbers
remain useful for identifying the feedback's submitted draft. The stored
snapshots and account data are unchanged. Media consent and evidence-specific
uncertainty remain visible. The history truncation notice appears only when a
list actually reaches the 50-item bound, as an actionable limit warning.

Initial audit fixture errors (an obsolete course-list selector and missing
reload after role promotion) are not product RED evidence. The corrected
failure logs/traces retain the actual notices. Full-page text and screenshots
are recorded under `.data/learner-experience/copy-audit`; screenshot animations
are disabled to avoid capturing the route fade halfway through. Source tests
146/146 passed in 76.184 seconds; typecheck passed. This is U1 progress during
the single staged audio producer, not completion of Task5/Task6 or the goal.

Task4 current checkpoint: source141/14165.911s/typecheck passed; native new browser3/3
24.4s, prior core9/9 56.2s, actual Identity/Gateway/PostgreSQL concurrency/private feedback/native ASR HTTP
passed; isolated fixture33/33 51.3s passed. [Feedback contract](productive-feedback.md).
Fresh QAowner9144 creation2026-10-10T19:57:25.799669UTC and all six children verified
live/ready on5196/4200; existing four databases retained, native PG6400/5449.
Windows reboot terminated all older runtime PIDs and user5173/model11435; neither
user/global service was stopped by this task. Auxiliary local Tutor restored from existing pinned cache on11435 (owner17900/model15580); native integrated browser38/38 passed. No public audio asset changed; native timing is verified in staged previews, while full publication and listening acceptance remain pending.
Goal active; Task5–6 and final whole-branch review/build remain required.

### Historical Task1/2 checks (older process IDs are not current runtime)

Current owned native QA identities were freshly checked with WinAPI; owner13768
and all six services are live, with creation times recorded. The two controlled
refreshes reused the same four databases and preserved learner state. Web5196
and native PostgreSQL5449 are separate from user5173/5432/Docker5448. No database reset.
In-app Browser failed native-pipe trust twice, so maintained Playwright/Brave
is the actual audit/testing surface. No unsupported native UI automation.

New UI tests3 observed meaningful RED (missing language control/contents/progress),
then GREEN3/3 in11.4s. Full source118/118 in52.290s; typecheck passed. Existing
native learning/rendition9/9 in56.2s covers real Identity/gateway/PostgreSQL,
locale separation, six beginner/advanced paths, work/exam/history. Before/after
desktop/mobile screenshots and real DOM are ignored under
`.data/learner-experience`; no inference of UI quality from counts alone.

Two initial unit-fixture invocations skipped26 because UNIT_FIXTURE was missing;
they are not passing evidence. Correct fixture run exposed obsolete assertions
requiring the developer notes the user now prohibits. Those assertions now
check absence of notes and retain stronger no-fabricated-score checks, actual
recording/consent/history tests and actual-WAV playback assertions. Final corrected fixture run passed10/10 in22.2s, covering local actual recording,
permission denial, late callbacks, account isolation, draft/revision recovery and
exam separation. These fixtures do not claim native provider feedback.

Provider investigation uses the existing local Ollama model, without new weights
or paid requests. Environment has no configured OpenAI model/AzureSpeech;
credential values were neither printed nor transmitted. API contract checked
against [official Ollama documentation](https://docs.ollama.com/api/chat).
No working provider, improved Mandarin voice, word alignment or new assessment
is claimed from that investigation.

Current Task2 evidence and the individually revised176 extra choices are in
[placement-workspace.md](placement-workspace.md). Source122/122/typecheck passed,
native deadline/real-lock1/1 passed3.398s, native browser22/22 covered placement plus
nine prior learning paths, and final learner15/15 passed after mobile navigation
and expired-reload/account checks. Lesson fixtures26/26 passed separately.
Task3–6 and the whole learner-experience goal remain active. The sections below
describe the earlier server-only milestone, not the current UI/runtime.

### Task2 server deadline primitives — UI integration remains open

Maintained HTTP lifecycle regression initially RED404 for missing answer-save route, then PGlite GREEN1/1 3.210s. Added migration learning-006 with owned saved_answers/revision; strict bounded PUT /attempts/:id/answers, expected-revision concurrency and identical replay; deadline POST /attempts/:id/finish accepts no client answers. Resume returns same expired pending placement until finalization, preserving issued snapshot/deadline. Finalization under row lock grades accepted saved answers only; concurrent replay returns one result, placement grants no lesson/streak credit. Other lesson attempts retain existing expiry behavior. Database clock_timestamp is checked after locking so waiting cannot extend the deadline.

Whole source119/119 PASS55.369s and typecheck PASS. Fresh owned native PostgreSQL lifecycle1/1 PASS1.779s, extended real lock-wait case1/1 PASS2.799s: confirmed request blocked before deadline, released after deadline and new answers rejected/revision unchanged. This is actual native DB/HTTP injection with principal validator fixture, not new UI/full-stack proof. Only a unique new owned schema was removed; existing learner DBs, QA stack and user runner untouched. Live native QA Learning15284 remains old source/schema until controlled owned restart/reload; do not assume Vite refresh updates backend. U2/U3 still pending visible workspace/autosave/countdown/finalization, authored fourth distractors and real browser tests. No voices/alignment/provider feedback published. Task2 not complete; goal active.

Ruling: durable saved-answer/finish endpoints initially apply to placement only — user deadline critique is specifically placement; extending expiry credit to ordinary lessons would alter streak/progress semantics — retain exam/practice behavior until explicitly designed/tested. All whole-goal acceptance requirements remain open where evidence is absent.
