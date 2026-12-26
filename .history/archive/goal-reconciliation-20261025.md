# Current learner goal reconciliation — 25 October 2026

Progress, not whole-goal completion. Product source remains `ae31d9f9` plus the
user's protected frontend changes. This audit did not change product code,
install a model, activate a paid provider or deploy publicly. Production-first
means core learning works without AI; provider-backed assistance is an optional,
explicitly configured and budgeted capability. It does not require Ollama on a
learner's or administrator's computer.

The binding requirements remain the
[U1–U12 specification](superpowers/specs/2026-10-10-learner-experience.md).
The local milestone's historical acceptance does not close later P09/P10,
calibration or production integration gates.

| Requirement | Current evidence and limits |
| --- | --- |
| U1: ordinary screens contain no developer notes | Original copy audit passes 3/3 across 48 Basic screens: 16 per VI/EN/ZH. Captured text has no prohibited-regex matches or additional inspected implementation-keyword candidates. This is finite screen/state coverage, not every future error or Cinematic state. |
| U2: server-authoritative placement deadline | Current native checkpoint repository 13/13, including both real PostgreSQL clock cases skipped by the ordinary suite. Current browser verifies visible countdown/navigation. Earlier deadline-recovery receipt retains actual expiry/lost-ack/reload/two-tab coverage; that larger browser suite was not rerun here. Physical Escape/permission/IME checks remain separate. |
| U3: matching passage, active question, navigation and ABCD | Original current learner suite passes both EN/ZH placement cases, desktop and narrow viewport. No answer-key/AI policy was relaxed. Physical keyboard/IME acceptance remains open. |
| U4: audio follows real playback | Current published EN/ZH readings pass 4/4 at 320/375px: actual HTTP WAV/alignment SHA, source-text match, native playback, token midpoint seeking, pause, rate and replay, visible active token and no horizontal page overflow. No audio interception or proportional timing. This samples two real published assets, not a fresh full-catalog audit. |
| U5: reachable lesson contents | Current original learner TOC/recording-controls case passes, including mobile. Historical draft/focus tests remain scoped evidence; this run does not pretend to exercise every section with a hardware keyboard. |
| U6: recording and meaningful feedback | Current controls are visible. The previous saved-speaking milestone verifies actual recorder/IndexedDB/consent behavior using synthetic PCM, plus server contracts/native quotas. Physical microphone, permission and device playback remain unverified. Remote recognition is off, not a failed local-model installation. |
| U7: assessment beyond self-rating | Current real submitted practice updates only its actual course/language. Existing versioned writing/speaking guidance and pronunciation/saved-recognition contracts remain recorded in their milestone receipts. Synthetic/transport tests do not establish real acoustic scoring accuracy or calibration. N05 remains open. |
| U8: Mandarin sample voice | Retain the user's accepted E/F listening feedback (“đều đạt”). Current real published EN/ZH asset hashes and playback are rechecked. No new human voice-quality claim and no reopening of that accepted comparison; full publication audit remains historical. |
| U9: separate course catalog/progress | Original current catalog filter/order/reload case passes; current real completion leaves the other language at zero. |
| U10: accessible, scoped assistant with exam lock | Current original bubble/mobile bounds, stale lesson reply and stale account reply cases pass 3/3. New AI-off browser cases pass VI/EN/ZH with restored owned history and both visible exam lock and server 403. Synthetic late replies test UI isolation, not a real provider. |
| U11: relevant help with bounded AI | New current AI-off browser cases pass 3/3: different authored questions receive different relevant answers in explicit VI/EN/ZH; saved-response retry yields one history entry; reload restores three answers. General natural/compound prompts still need an optional provider. Old local-AI expectations are not reported as passing; production provider quality is unverified. |
| U12: actual progress and next work | Current original course/dashboard test submits a real practice attempt and verifies completed/remaining counts, language separation and no credit for opening a page. Earlier broader assessment/review evidence remains historical. |

## Failures retained, not hidden

The first unmodified-source audio/assistant run was **11 tests: 3 passed,
8 failed (2.7 minutes)**. These failures are retained in the raw JSON, logs and
traces:

- Four audio cases fetched a lesson immediately after registration without the
  now-required enrollment/placement. They received the expected prerequisite
  403. An audit-only copy adds real enrollment and submits its newly owned
  placement before testing audio. Every original playback/hash assertion stays;
  that prepared run passes 4/4 in 15.4 seconds. No prerequisite was removed from
  the product and original test files are unchanged.
- Two assistant cases expected provider-backed natural questions to succeed
  under intentional AI-off. The second natural question returned 422; another
  retry case likewise received 422. Their responses are not counted as valid
  generated answers. Separate AI-off scenarios use supported authored requests
  and retain distinct-answer, localized-answer, history, retry and exam checks.
- Two advanced lesson/local-AI cases timed out at 65/60 seconds. Their old setup
  does not establish advanced-lesson access or a live model in this current
  environment. They remain failed/inapplicable evidence, not successful local
  inference or cancellation verification. The advanced/provider path is open.

## Availability recovery and data protection

Private QA was initially unavailable: old PostgreSQL and QA PIDs were actually
absent and ports unbound. Same PostgreSQL 18 cluster/system ID
`7693119617659604532` completed ordinary automatic WAL recovery. No initialization,
reset, stale-PID deletion or account/grade rewrite. All eight databases' 69
tables retain exact rows and column metadata across the QA app constructors.
That baseline follows WAL recovery and cannot prove pre-crash zero loss.

Hidden breakaway processes: PostgreSQL `25212`, P09 `22944` on 5196 and P10
`8376` on 5199. Native birth times and readiness/auth receipts are in the JSON
evidence. Existing A/B login/me/logout passes 4/4; capabilities confirm authored
help and no live AI, pronunciation or saved recognition. Initial Learning rows
in both private QA databases remain after new uniquely owned audit fixtures.
The disposable native checkpoint database was dropped; original database OIDs
were retained.

Original user URL `http://localhost:5173` also had all six old processes absent
and all six ports unbound. Before restarting, all four embedded DB directories
were copied and all **4,139 files** checked byte-for-byte by SHA. The hidden
supervisor `19492` reopens the existing data and compares every table before and
after its app constructor: **54 tables unchanged**. The fresh A/B login/me/logout
probe passes 2/2 at the original URL, with AI off. This restart makes no
checkpoint/control-file repair, database reset, original-user replacement or
private `.env` edit. The cause of the earlier process disappearance is unknown.
It does not establish production uptime or future persistence across reboot.

Backups, launch scripts and runtime receipts for the user URL are under
`D:/Desktop/t-i-2/polyglot-workspace`, including
`Polyglot-5173-runtime-20261025.json` and
`backups/main5173-relaunch-20261025`. The existing manual TXT and annotations
are preserved; its earlier 5173 update came from the separate restoration work.

All 89 protected frontend paths retain exact hashes/deletion state. All 16
fingerprints in the latest saved-speaking source receipt remain unchanged.
Consequently the previous 613-test source run (611 pass, two native-clock skips)
and type/build receipts are historical coherent-source evidence; they were not
unnecessarily repeated for this docs/runtime audit. The native 13/13 result here
explicitly exercises the clock cases without representing device acceptance.

## Remaining release gates

P09 and parallel P10 remain open for real permission/fullscreen/IME, camera,
microphone, consent/revocation and TURN/cross-network checks. Keep these requests
in the existing external manual TXT; do not repeat the questions in chat.
Real ASR/translation/pronunciation/provider output quality, N05 calibration and
chosen financial/region/retention policy are open. Shared room/consent state,
distributed concurrency/fairness and monetary limits are not supplied by daily
usage counters. Do not enable multiple replicas or claim complete production
readiness based on this audit.

No early P11 reviewer or E queue execution. The next step is actual missing
acceptance evidence or an authorized independent production defect, not a repeat
of unchanged green tests or another local-model installation.

Machine-readable receipt: [goal-reconciliation-evidence-20261025.json](goal-reconciliation-evidence-20261025.json).
Local raw folder: `.data/goal-reconciliation-20261024` (started on 24 October).
