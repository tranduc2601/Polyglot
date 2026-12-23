# Authorized follow-up progress

The U1–U12 local milestone passed at `f019990` after the single final-review fix
pass. Follow-up P00–P11 is authorized by the user's latest workspace instructions;
it continues on `feat/platform` without public deployment/push/purchases.
Authoritative queue: [`pending-task-queue.json`](../../pending-task-queue.json).
Original notes, audit and prepared plan remain preserved outside this repo.

## P00 — lesson actions and reused audio evidence

P00 complete: code/artifact commit `3fde01b`, final source156/156 with zero
skips/failures (116.183s), typecheck0 and native learner19/19. Final maintained
task-done suite and full logs are retained in the plan-scoped durable ledger.
The original report that end-of-lesson buttons did not work had an actual UX
cause: server attempts were created, but focus stayed away from the form; pending
status was absent and prerequisite errors appeared above the current viewport.
Self tests also displayed the Practice heading. Native RED4 and subsequent RED2
reproduced these behaviors. The form, result and errors now use the existing
contents focus/scroll behavior; pending state is visible, and the heading matches
the server-issued mode. Prerequisite checks and server attempt identity remain.

Native P00 GREEN4 exercises both Practice and Self test at the end of substantial
English C2 and Mandarin9 lessons, each at1280/320/375px. Actual Identity/Gateway/
Learning/PostgreSQL calls verify keyboard activation, correctly scoped questions,
reload identity, submit/result focus, failed-response retry, blocked doubleclick
and no duplicated attempt. An unplaced learner receives a visible rejection and
no attempt. Typecheck passes. Expanded learner regression eventually passes19/19;
the first run was18/19 due to the auth incident recorded below. Screenshots are
captured after disabling animations so an entering page is not mistaken for its
final appearance. No physical-device or production-capacity claim.

On this Windows runtime, hardware-rendered Brave headless captures sometimes
omitted painted text while DOM geometry/visibility/focus remained correct. The
same native flow with `--disable-gpu` produced complete frames. Inspected
[English C2](screenshots/lesson-actions-en-c2-320.png) and
[Mandarin9](screenshots/lesson-actions-zh-9-320.png) screenshots use that software
rendering path. This is a screenshot-runtime finding, not a product-code fix or
a GPU performance benchmark. P01/P11 visual captures should use the verified
rendering configuration and disclose it.

N14 reuses the actual published U4/U8 evidence, not an old staged preview:
manifest `c069bd3ab47024c88aff441357412f5e4cb33ba93ccdfb7395123c7707d7a546`,
3,267 sources,6,535 referenced public/build/raw Git objects and108 other public
build files reverified2026-10-17. Actual-public playback23 and longest/mixed
mobile6 from2026-10-16 cover source75%, language boundaries, all joins,
seek/rate/pause/replay and visible current tokens. The relevant implementation,
sources, producer configuration and published assets are unchanged. No second
highlighter, new audio producer or model download was started.

## Open integration observation — single unreplicated session rejection

The first expanded P00 regression received one actual401 `SESSION_EXPIRED` on
placement refresh. The trace/context are retained privately as
`.data/task5-probes/p00-placement-session-401.*`; no tokens are published here.
The exact QA account's database session remained active, unrevoked and valid
for roughly30days. The focused expiry case then passed;1,000 actual Identity
assertion calls using that same live QA session passed without failure; a fresh
whole19-case rerun passed. No clock-change event or root cause was established.
Authentication logic, TTL and clock tolerance were not changed. Do not call this
an authentication fix, erased failure or proven P00 regression. Preserve the
observation for P04/P11 auth/inference-policy integration and final review.

## P01 — remembered themes and accessible lesson contents

Light, Dark and System are available in the header, sign-in and Settings in
Vietnamese, English and Chinese. Identity owns the saved account preference;
the additive `identity-004` migration defaults existing accounts to System.
Guest and account caches are separate. A validated mode-only bootstrap paints
the saved choice before React; blocked storage still permits server preferences.
Queued profile edits check account ownership before sending and applying results.

Semantic colors cover the existing controls, assessment, assistant, audio marker
and administration. Changing the theme recolors the native handwriting engine
without recreating it or losing an accepted stroke. Lesson contents use one
static blur and a border around each item. Reduced-transparency and forced-color
modes use an opaque background. Long administration tabs wrap on narrow screens.

Focused native tests pass7/7: explicit/system changes, first-frame reload colors,
late account-A responses after loginB, blocked storage and failed saves, native
handwriting strokes, and the three UI languages at320/1280px. The gallery plays
the actual published WAV and samples current-word text contrast. Sampled visible
text/control contrast is at least4.5; this is not a full accessibility certification.
Keyboard focus, reduced transparency and forced colors are exercised. The
enlargement case uses640x406 CSS pixels at DPR2 (physical1280x812); it verifies
responsive reflow, not native browser-chrome zoom or a physical device.

Inspected software-rendered frames:
[dark lesson](screenshots/theme-vi-dark-320-lesson.png),
[light desktop](screenshots/theme-zh-light-1280-lesson.png),
[assistant](screenshots/theme-en-dark-320-assistant.png),
[administration](screenshots/theme-en-dark-320-admin.png) and
[forced colors](screenshots/theme-en-forced-colors.png).
The60-frame desktop scroll smoke test with glass enabled observed p95 below50ms
for all three locales. This is a local headless rendering budget, not a GPU or
production performance guarantee. Exact observations and build-integrity proof
are retained in `follow-up-theme-evidence.json`.

The first gallery failures identified host reduced-transparency preferences and
the native writer's SVG stroke painting, which the tests now measure correctly.
Two actual product defects were fixed: transient low contrast during background
color interpolation, and overflowing English administration tabs at320px. Failed
logs remain retained privately. The machine reboot interrupted QA services;
PostgreSQL recovered its existing WAL and databases without a reset, and all six
services plus the pinned local model endpoint were verified again.

Typecheck and the fresh build pass. All6,535 referenced audio/build/Git objects
and108 other public files match; no audio/source/generator changes or production
jobs were made. The bootstrap is static inline JavaScript: a future restrictive
deployment CSP must provide its hash/nonce before enabling that policy.
P01 complete at `cb0c745`: full source159/159, fail0/skip0 in126.344s;
expanded native browser26/26 in2.4m. The plan-scoped task-done gate passed
and its durable ledger retains the exact command and commit range.

## P02 — progressive writing with separate typed and drawn work

All169 canonical lessons have new immutable revisions. First lessons offer
individual Latin or Han characters; authored sequences move through words,
short phrases and guided sentences. B2+/Mandarin4+ retain extended responses as
optional paragraphs. Seven original foundation lessons now have localized
teaching units. The existing reading passages and answer keys remain intact.
The live native database audit found169/169 exact current canonical revisions.
Prior revisions and submitted work remain readable, and upgrades leave editor
revisions untouched. Original curriculum modules remain historical authoring
baselines for subsequent revision layers.

Writing targets and Typing/Drawing/Both modes retain independent drafts across
switches, reload and account saves. Latin uses bounded native pointer vectors;
Mandarin reuses the actual HanziWriter engine with task-specific draft scopes.
The English Workshop now offers Latin characters, retains each character's
draft and reflects physical key events in the keyboard display. Changing mode
keeps the current practice mounted. IME composition must finish before a save
or submission. A practice action centers the writing pad so sticky contents
cannot intercept its starting stroke.

Typed feedback measures NFC grapheme edit similarity to an explicit copying
target, with a concrete correction and retry guidance. Its label identifies the
typed component. Extended responses retain criterion-based feedback. Freehand
Latin is stored without a recognition score; guided Han evidence remains assisted
client practice. Typing does not manufacture stroke results. None of these
practice writes grants lesson, streak or ranking credit. Optional paragraphs
start collapsed and can be opened through lesson contents.

The existing owned work protocol adds a nullable practice column and preserves
legacy replay hashes. Commands retain optimistic revisions, per-user locking,
request deduplication, enrollment/placement checks and the500/day UTC budget.
Practice data is limited to32KiB and2,048 freehand points, with validated task,
language and glyph indices. History summaries omit vectors. These bounds are
not a production storage-capacity claim; worst-case command retention still
belongs in the P11 capacity assessment.

Native browser32/32 covers the existing learner/theme flows plus six writing
cases: mouse drawing, IME and real browser-protocol touch strokes, mode/target
switches, lost save acknowledgement and replay, reload, account isolation,
optional paragraph credit boundaries, physical-key display, and VI/ZH interfaces
with English words/sentences. Native and mock-fixture evidence are distinguished:
the actual stroke components pass8/8 and legacy work/media components pass28/28.
These are software-rendered Brave checks, not physical-device or installed-IME
certification. Inspected frames:
[Latin375px](screenshots/writing-latin-375.png),
[Han320px](screenshots/writing-hanzi-320.png),
[optional paragraph](screenshots/writing-optional-paragraph-1280.png).

The regression exposed and fixed an unintended placement-bank expansion when
foundation lessons gained teaching units. Foundation placement retains its
original course passages, and leveled diagnostics exclude foundation sources.
The pre-existing `Foundation` course level is the compatibility boundary;
versioned assessment blueprints remain P08 work. An editor-version test fixture
was updated to create the next revision rather than overwrite the new canonical
version. Parallel Playwright configurations now use separate artifact folders.
One V8/WASM disposal failure and earlier failed runs remain recorded privately.

The repeated session401 was independently reproduced and fixed in `124939c`.
[Clock-boundary evidence](auth-clock-boundary.md) documents the RED/GREEN case,
10 reproduced failures,7,212 subsequent passing requests, strict negative
checks and the conservative issuance change. Account-session expiry, server
grading clocks and verification rejection rules are preserved.

Typecheck and build pass. Published audio remains the same3,267-source catalog;
no producer, input export or generator changes occurred. Writing-only glyph
targets do not introduce playback controls; existing speaking sources are reused.
P07 will export the completed curriculum once and reuse exact matching audio.
Whole-source task-done passed172/172, zero failures/skips (146799.0725ms),
commits69a43ff..28264d9. The first full run had eight obsolete version
expectations; updated fixtures explicitly preserve exact prior and current
revisions. Focused16/16 and final172/172 pass. P02/N02 complete.

P03–P11 remain pending. Framework equivalence and cross-network media require
real validation; no completion label substitutes for those proofs.

## P03 phonetics — complete

Code415091c adds complete IPA/Pinyin annotations to315 pronunciation sources
without changing their audio text. Native36/36 and compatibility work/media28/28
pass. Both TypeScript checks and the fresh build pass; all6,535 audio files and
108 other public assets match the build byte for byte. A read-only native audit
confirms169 canonical current revisions and169 exact preceding writing snapshots.

The [design and compatibility notes](phonetic-annotations.md) explain source
hashes, UTF16 spans, legacy pinyin preferences, optimistic save rollback and
explicit exam/ranked question projections. Regression tests caught a real
unknown-field hint leak in old assessment snapshots and mobile text-size overflow;
both are fixed. Inspected frames: [English](screenshots/phonetics-en-375.png),
[Mandarin](screenshots/phonetics-zh-375.png),
[sentence](screenshots/phonetics-sentence-375.png).

Whole-source Task3 verification passed178/178, zero failures/skips,173804.6057ms.
The initial177/178 run exposed a static version fixture, repaired in2592dc2;
the focused2/2 and final178/178 pass. Exact current and editor histories remain
verified. P03/N04 complete; P04-P11 remain authorized and pending.


## P04 scoped assistant — complete

The shell assistant uses owned product/course/lesson/resource conversations,
prepared guides, grounded lesson follow-ups and actual bounded document AI.
Native VI/EN/ZH explanations cite real saved excerpts; unsupported compound
questions are rejected. Account/scope changes, exam locks in a second tab,
delayed responses, cancellation and lost acknowledgements have maintained
browser/API coverage. Settings now atomically clears both history families;
a persisted deletion generation blocks in-flight republishing in either API.

The first whole-source gate passed190/190 on40b33ee (228401.9396ms).
A final compatibility inspection then found the Settings clear-history gap;
its controlled RED and final34/34 complete affected Tutor/Gateway tests pass
on71c6224 (55448.5421ms). Native51 unique cases passed across the recorded
suite and focused repairs/additions; work/media28/28 pass. Both TypeScript
checks, fresh build and exact6,535-file audio/build/Git byte proof pass.
Initial service-timeout and metadata-observation failures remain documented;
no product timeout, audio quality threshold or source asset was relaxed.

[Implementation and limits](global-assistant.md),
[sanitized evidence](follow-up-assistant-evidence.json),
[actual load probe](assistant-load-probe.json) and
[document examples](assistant-document-samples.json) preserve the scope.
One running/four queued local requests was measured, not production capacity
or distributed exactly-once inference. Remote calls are mocked only; no paid
request or public deployment occurred. P05-P11 remain authorized and active.


## P05 product feedback — complete

Code5525d88 adds Settings submission and owned history, plus an administrator
queue with revisioned new/triaged/closed actions. Identity owns persistence,
canonical request dedupe, rolling3/minute and20/server-UTC-day quotas. Page
references are local routes, HTML remains literal text, and an account-scoped
pending UUID supports safe retry after a lost acknowledgement and reload.

Initial source3/3 missing-route RED and native404 were replaced by real persisted
responses. A trimmed astral-character case exposed a SQL500; normalized Unicode
codepoint validation now returns400. Complete affected12/12 tests, native13/13
and both TypeScript checks pass. Native coverage includes VI/EN/ZH, A→B→A draft
isolation, exactly one saved result after a lost acknowledgement, admin triage,
learner status and editor403, plus theme/handwriting/history-clear compatibility.
Inspected375px frames show the Vietnamese form and dark administrator queue.

Whole-source Task5 passes194/194 with zero failures/skips (245097.3737ms).
The fresh build and6,535-file public/build/raw-Git audio proof pass;3267 audio
sources,108 other public assets and the pinned manifest remain unchanged.
[Design/retention notes](product-feedback.md) and [evidence](follow-up-feedback-evidence.json)
record the configurable365-day activity-driven purge and storage/production
limits. No outbound messages, paid calls or public deployment occurred.
P06-P11 remain authorized and active.


## P06 anonymous rankings — complete

Codecc51b5c adds persistent server-random aliases and a named/anonymous choice.
Both owned preference and ranking JSON use the alias when anonymous, including
responses to old-client displayName payloads. Existing named consent and points
survive the additive migration; new accounts start opted out/anonymous. Versioned
writes, no-store responses, refetch and read-epoch guards prevent stale names from
returning after a privacy change. Opt-out preserves all earned results.

Affected source10/10 and whole-source Task6 passes196/196 with zero failures/skips
(241135.6632ms). Native community3/3 and legacy privacy/locale/handwriting1/1 pass;
a final privacy probe on the latest backend also passes1/1 (7.2s). The new probe
settles actual EN/ZH matches, inspects response fields/headers, switches all UI
languages, releases a delayed named response after anonymization, exercises stale
revision recovery and verifies unchanged peer points and Identity.name.

Both TypeScript checks, fresh build and full audio byte proof pass. An inspected
375px Chinese frame shows all four columns, without hiding points/match counts
behind horizontal scrolling. [Privacy design](ranking-privacy.md) and
[evidence](follow-up-ranking-evidence.json) record the scope and limits; aliases
are not verified identity, and the board remains the foundation knowledge ruleset.
No public deployment, paid calls, new audio production or secret was introduced.
P07-P11 remain authorized and active.

### 2026-10-22T03:35Z — P07/N10 closed on actual native publication and integration; P08 begins

Latest human voice approval "đều đạt" retained, fullgoal ACTIVE. Local release89b2bd353aea36f6611057fb3d4ba4d069ba18d4 native0,4978files after successful automatic Git packing; fresh tree clean. Original3267audio assets retained;5753published sources/11506actual public+built files verified, staged manifest exact2c383a...; no synthesis/config/quality weakening, public push or deployment. Repairs committed: f21c8708 locator,cf217bb0 current source-version assertion,ebcc6cde beginner-writing test contract,c8727348 real highlighted-word clipping on resize,abbc637c native UI/roles,3b831502 real Tutor contextual retrieval. Full audio42PASS; reflow RED2→GREEN2 and actual screenshot; audio contracts10PASS; learning-core9PASS;17course first/last×3UI/explanation17PASS/102combinations; admin17currenthead2/20required/private permissions1PASS; types/build0, existing bundle/outdir warnings retained.

Actual17freshaccount×20lessons native0 at03:10:29Z:340real source-version reads/grades100/exactreplays/pinnedhistory/completion, no unassessed skill inflation. Proof p07-canonical-twenty-unit-1792638609630.json. First3 newly authored validation failures were wrong test DTO/Foundation/history assumptions, not product findings; corrected source-bound assertions, original failures and own QA rows retained. Actual current-source real model probe exposed EN answer missing route and Chinese argument question answered with word definitions. Context repair uses Intl.Segmenter and lexical-only dictionary candidates; focusedRED2/control1, focused6GREEN, broaderTutor20PASS0skip/34.03s, types0. Actualsame10modelprobe8relevant positives/2refused controls; replies remain lengthy authored excerpts, not general/concise teaching certification.

ONE controlled same-QA refresh: old14276parent and6workers intentionally stopped; first private supervisor halted at child TerminateProcess failure. Fresh exact observation showed all7oldprocesses gone/6portsfree, exact child-exitcause UNKNOWN; start-only recovery killed nothing further and launched ONEcurrent15648birth03:19:51.442894Z under independenthidden24396birth03:19:51.184473Z. Sixreadiness200; samePostgres14488/systemID7693119617659604532/5449 untouched. Fivecached Tutor blobs/manifest0edc... hashed, no download/cloud; model Node23200/serve24172/manager2576 exactbirths retained. Main local Tutor ENABLED, futurecheckpoint/observation/media flags and speech remainOFF; Learning010/011/Community004 remainunapplied. Source model helper originaldisabled override fixed only in new ignored runtime copy; no private credential/config printing.

Fresh22table baseline833enrollments/1142results BEFORE refresh and AFTER newconstructors exactPASS; all4DBOIDs/migrationchecksums exact. Proof p07-canonical-preservation-before-1792638863831.json/after-1792639245122.json and p07-qa-tutor-identities-after.json. AuthenticatedMAIN nativeTutorAPI native0 at03:23:17Z proves2repaired answers liveAI/sourceversions,2sameUUIDreplays/historynotduplicated, bilingualVI directno-model, unrelated422, foreignhistoryempty, actualexamhelp/history403 restoredaftercancel. Proof p07-main-tutor-context-1792639397502.json. Laterfresh APItest legitimately adds its own activity; do not compare older whole-table baseline after new QA writes.

Root queue N10/P07 COMPLETE/currentStepP08/in_progress; N05 remainspending_validation; Task7 checklist checked with calibration limitations. Old queue archived privately p07-pending-queue-before-close.json. Evidence docs/curriculum-native-publication-evidence.json and 2026-10-22 P07 review reports committed. Next re-audit P08 source/native runner and current cluster/audio authority, keeping4GiBphysical/6GiBcommit and8GiBmodel admission. Actual native file checkpoint-upgrade-race.mts; private runner stillold16924/1792578771 and retained-checkpoint oldc069 guard require verified rebase. No P08DDL/mainflags yet. OrderedP08–P11 thenE00–E06, ONEfreshP11reviewer only, no agents now; actual chat-acquisition remains required forE00. Global memory not written; wholegoal notcomplete.


## 2026-10-22T19:18:14.183953+00:00 — P08/N11 complete; P09 next

Verified canonical17courses/34gradedforms, all15earned-nextcourse lesson/work entries without fabricated placement, EN/ZHrealChrome independentpass->nextlesson, real scopedAI/API/browser3locales, same-schema losslessreload and every original25-table row retained. Current tested backendbaseline508c5b17; maincode2a5f8903. Review: docs/reviews/2026-10-23-p08-canonical-completion.md; evidence docs/checkpoint-canonical-native-evidence.json. N05pending_validation; finite complementary forms and unassessed productive skills remain explicit. Full project notcomplete; P09/P10/P11/E gates remain. Preserve user-ownedFE; further work focusesBE/contracts.
