## 2026-10-22T19:18:14.183953+00:00 — P08/N11 complete; P09 next

Verified canonical17courses/34gradedforms, all15earned-nextcourse lesson/work entries without fabricated placement, EN/ZHrealChrome independentpass->nextlesson, real scopedAI/API/browser3locales, same-schema losslessreload and every original25-table row retained. Current tested backendbaseline508c5b17; maincode2a5f8903. Review: docs/reviews/2026-10-23-p08-canonical-completion.md; evidence docs/checkpoint-canonical-native-evidence.json. N05pending_validation; finite complementary forms and unassessed productive skills remain explicit. Full project notcomplete; P09/P10/P11/E gates remain. Preserve user-ownedFE; further work focusesBE/contracts.

# Course checkpoint progress

Updated: 2026-10-20T03:57:20.161926+00:00. P08 BASE `7ff3b3f34d9245f131311510f84f1812b3800f83`. **Source implementation active; runtime activation pending** under the recorded overlap ruling while P07 owns the long audio job. Task7 remains incomplete, BASE `b6dd10700d622a5379030a4c8a4a2459edd8ef8e`. The source layer now includes eligibility, retained banks/forms, immutable scoring/media/timing/preview policies, scoped Attempt DTO, shared listening presentation and an isolated SQL checkpoint repository. Main HTTP integration is gated by server startup configuration: disabled with no010does not migrate; an existing010is discovered for reading and settling issued attempts even while new issuance is paused. No checkpoint HTTP route, migration, actual runtime issuance, result or grant has been activated. Runtime integration waits for P07 actual media/publication/native preservation gates.

## Verified source work

`checkpointEligibility` computes `ceil(0.70 * unique required IDs)` and unique completed membership in the learner's pinned release. Optional, duplicate, retired and foreign IDs do not increase completion. Empty required content is ineligible. A preserved12-unit release retains its own minimum9;20requires14. This helper does not authorize callers or issue a pass. The server route must obtain the owner's release/completions under the enrollment lock; no client eligibility flag is authority.

All seventeen current course banks contain340source-bound pairs,680original reading/listening items:

| Course | Units | Items | Bank revision |
| --- | --- | --- | --- |
| en-a1 | 20 | 40 | p08-en-a1-items-1 |
| en-a2 | 20 | 40 | p08-en-a2-items-1 |
| en-b1 | 20 | 40 | p08-en-b1-items-1 |
| en-b2 | 20 | 40 | p08-en-b2-items-1 |
| en-c1 | 20 | 40 | p08-en-c1-items-2 |
| en-c2 | 20 | 40 | p08-en-c2-items-1 |
| en-everyday | 20 | 40 | p08-en-everyday-items-1 |
| zh-1 | 20 | 40 | p08-zh-1-items-1 |
| zh-2 | 20 | 40 | p08-zh-2-items-1 |
| zh-3 | 20 | 40 | p08-zh-3-items-1 |
| zh-4 | 20 | 40 | p08-zh-4-items-1 |
| zh-5 | 20 | 40 | p08-zh-5-items-1 |
| zh-6 | 20 | 40 | p08-zh-6-items-1 |
| zh-7 | 20 | 40 | p08-zh-7-items-1 |
| zh-8 | 20 | 40 | p08-zh-8-items-2 |
| zh-9 | 20 | 40 | p08-zh-9-items-1 |
| zh-foundations | 20 | 40 | p08-zh-foundations-items-1 |

Each item has4choices, an exact key, feedback and a valid source-objective index. SHA256 binds exact passage plus ordered VI/EN/ZH objectives. Missing/duplicate/foreign units, changed sources/objectives, invalid keys/options, reused normalized practice prompts and missing licensed attribution are refused. Choice normalization preserves meaningful punctuation. Chinese prompts use the course language without pinyin hints. English text was editorially checked after authoring.

The bank registry resolves exact pinned source hashes rather than assuming the latest content. Original C1/Chinese8items-1banks are retained byte-for-byte from the pre-clarification Git revision under `checkpoint-banks/history`; current matching sources useitems-2. Only selected required membership enters the resolved bank/form; the serialized bank hash identifies that resolved object. Unknown courses, foreign membership or unreviewed text changes fail closed without falling back to practice answers. All17current banks, both retained source variants and legacy subsets passed35combined registry/bank/form checks in775.1859ms; main TypeScript passed. This preserves source compatibility, not a claim of runtime availability or psychometric equivalence.

Latest focused evidence:56/56cases,0fail0skip1800.4063ms including editorial and retained-catalog checks source work; main TypeScript passed. Bank authoring-only checkpoint21/21 passed626.1289ms at B1. RED was observed before each new bank; additional RED→GREEN checks caught missing license attribution and punctuation collapse. Pure form selection uses pinned required IDs and frozen source versions, seeded balanced reading/listening assignment and a complementary alternate item set. A preserved12-unit required set receives6+6questions; new curriculum publication still requires20. Wrong/duplicate/optional scope and stale source fail closed. Bank content hash is SHA256 of its parsed object serialized by JSON.stringify, distinct from raw bank file hashes. The issuer must obtain and lock the owner release; these pure helpers do not authorize callers.

Public projection emits explicit question fields, reading text and only a content-addressed audio reference for listening. It removes key/feedback/model/phonetic/listening-transcript fields. Tests use synthetic metadata without WAV files and do not establish actual media readiness. A publicly accessible prepared catalog is not a secure-proctoring boundary. Future runtime must bind retake seed/form to issued history and verify actual audio. Matched coverage does not establish psychometric equivalence.

File hashes/counts in [source evidence](checkpoint-bank-source-evidence.json); actual test logs and detailed history in the plan ledger/work-log. These are pure/source checks, not actual source playback, native concurrency or browser acceptance. The earlier full264source pass belongs to P07 before this work.

## Assessment limits

Independent validation now has a [protocol and source audit](calibration-protocol.md):22pinned annotation/metadata files, verified OMPAL speaker mapping, measured split/prompt overlap and score-scale discrepancies. This is preparation, with no corpus audio/model evaluation or external examination linking. N05 remains pending_validation.

Author-reviewed synthetic material; no independent linguistic or pedagogical review claimed. A lexical noncopy check does not establish semantic independence or equivalent test difficulty. Reading/listening comprehension of pronunciation instructions is not measured articulation. Writing, speaking, typing and handwriting must not receive invented proficiency evidence from these choice items.

## Remaining work

Unwired `learning-010` migration source now has8passing embedded SQL checks in6044.3228ms. It preserves earlier migration checksums and legacy attempts/access, represents checkpoint scope with a null lesson ID and an owned course/release, enforces one unsettled checkpoint per owner/course, freezes issued scope/content/deadline, and makes receipts/access grants/skill evidence immutable with ownership foreign keys. Replaying the migration does not grandfather later enrollments. This is one isolated temporary PGlite database, not the running application or native PostgreSQL concurrency proof. The main repository does not invoke010 yet. Activation and the issuer/submit transaction must be completed before any runtime claim.

Explicit `course-progression-v1` paths now pin next-course targets in checkpoint snapshots/public metadata: English Foundation→A1→A2→B1→B2→C1→C2 and Chinese Foundation→1…9. Known terminal courses have a null target; an unconfigured course is a distinct unavailable policy result. Source/language bindings are checked and caller mutation cannot alter shared paths. This helper neither checks target publication nor authorizes enrollment/access.25focused progression/snapshot/scoring/presentation/registry/form cases passed1159.1843ms and backend/frontend TypeScript passed. Initial placement/access enforcement and the actual grant transaction remain required.

`prepareCheckpointMedia` now reads a bounded manifest and actual listening WAV bytes, checks SHA256/monoPCM16 container/sample-rate/frame duration, retains complete source passages and freezes `checkpoint-timing-v1` plus the manifest digest. Its initial internal time budget uses120English word units/minute or180Chinese Han/Latin units/minute, two full listening passes in the budget,45seconds/question and120seconds buffer; round up whole minutes with a15minute floor. Over4hours is unavailable rather than truncated/clamped. These are explicit planning defaults, not pedagogical calibration or a two-play restriction.

Missing helper RED→GREEN;30combined source cases passed1306.1945ms with byte tampering, false duration, malformed PCM, extended full readings, unsupported extreme time and Chinese mixed-script/language checks. Container fixtures contain measured one-second synthetic PCM and do not verify spoken content or voice quality. Backend/frontend TypeScript passed. A separate read-only measurement checked real retained audio for all17original course sets/169units/34forms: budgets15–99minutes, slowest media check210.081ms, no database attempts/inference/public-catalog change. [Measured evidence](checkpoint-timing-evidence.json). This is not the new20unit/full5753catalog gate, HTTP load testing or browser acceptance. Measure all new complete forms after P07 actual publication, display the exact selected policy/time before issue, and recheck under the enrollment lock.

- All17source banks are authored. Integrate and verify the pure balanced forms, complete rubric/pass-policy versions and exact prepared-passage audio. Do not alter the frozen P07 TTS catalog or use reordered practice questions as a new bank.
- Declare the actual productive-skill/pass policy and scope of any internal next-course access assessment. Unavailable skills remain unassessed; no completion-to-CEFR/TOEIC/IELTS/HSK conversion. Independent calibration requires legitimate cohort/holdout/rubric/method/reviewer evidence; N05 cannot close from self-review.
- Measure actual advanced-form playback/read load before choosing and versioning the checkpoint deadline; do not reuse a20minute ordinary lesson budget without evidence. Show duration before issue.
- Real checkpoint scope without a fake lesson ID, old-snapshot compatibility, server deadline, answer revision/resume, formal/assisted-retake isolation, no keys/models/hints in public DTOs. Inspect every existing Attempt consumer first.
- Atomic result/grant/activity and replay, explicit same-language progression including terminal/unpublished targets, retention of existing access. Resolve course enrollment/placement interaction in the ledger, not by silently removing old access.
- Native PostgreSQL competing issue/submit/upgrade/expiry and rollback/replay; all3locale Gateway/browser learner flow, pass, fail/remediation/different retake, account isolation, deadlines and actual audio. P08 source tests alone close neither N11 nor N05.

No public deployment/push, purchase or external communication is authorized. No agents before the single fresh P11 whole-follow-up review. The long goal remains active.

The two source clarifications are now immutable successors en-c1-05v5 and zh-8-20v2. Prior sources and exact seeding pairs remain, and C1/Chinese8banks now useitems-2bindings. Actual input export retains all5751precedingrecords and adds2readings,total5753. Audio/nativepublicationvalidation remains pending; no new public catalog or native seed.

All17current source banks were additionally built into34paired forms:680uniqueitemIDs, eachform20questions(10reading10listening), eachsourceappearsinbothmodalitiesacrossitspair. Version/text/audioLocale/prompt/keybindings checkedagainstactual340currentlessons. This is source integration, not real audio or runtime issuance.


## Source checkpoint 2026-10-20T04:15:57.249596+00:00

The issued form freezes course-readiness-v1: equal weight per reading/listening question, pass70/100, independent of the70percent lesson-completion eligibility gate. Compare the exact correct/total ratio before display rounding. Practice assistance prevents formal grant eligibility. Choice comparison preserves punctuation and rejects unknown/unoffered answers. Writing/speaking/typing/handwriting remain unassessed; this helper does not mint a grant or claim an external examination score.

Checkpoint Attempt is a discriminated course-checkpoint scope with no lessonId. Its immutable snapshot retains per-question content-addressed listening media, so later catalog replacement does not repin an issued attempt. Public projection whitelists question and audio fields, copies mutable references and omits listening text/keys/feedback. The shared workspace renders native audio for listening and keeps legacy reading. New drafts and two-tab recovery use checkpoint scope/release; legacy placement keys remain compatible. No running QA service was restarted and no migration/native database/public catalog was changed.

Observed missing-feature RED then GREEN:6score,4snapshot/projection and2server-rendering cases. One expected old projection-key whitelist was updated to disclose the new pass policy. The initial SSR run exposed a JSX runtime import issue; the component now imports React explicitly and passes under the repository test command. Focused68/68 source cases passed with0fail/0skip in7371.8134ms; backend and frontend TypeScript passed. SSR confirms markup boundaries, not real browser playback/concurrency. HTTP integration, real row-lock/replay/grant transactions, timing measurement against final audio,3locale browser flows and independent calibration remain pending.


The additive scope migration now normalizes legacy placement inserts, demonstrated by a real constraint failure before the fix and8/8embedded checks after it. The existing owned-enrollment lock-then-release-hydration implementation is shared in enrollment-state.ts for checkpoint integration, preserving its SQL and errors; the existing placement/ownership/unassessed-skill scenario passed before extraction and again after it (7231.7531ms). Backend TypeScript passed.010remains unwired and unapplied to native/QA databases.


## Isolated checkpoint repository

The new repository implements owned readiness/issuance, durable request receipts, disclosed-preview/release rechecks, exact pinned forms/media, explicit exam versus assisted practice, autosave revisions, saved-only deadline settlement, cancellation, atomic results/access grants/activity/skill evidence and independent formal/assisted profile buckets. Existing enrollment completion and placement evidence are retained. A complete retake alternates the complementary authored form; this remains a finite bank, not unlimited novel or psychometrically equivalent forms.

Submit locks enrollment before attempt. An initial nonlocking, owner-scoped identity lookup supplies the immutable course ID; all state is reread under the locks. This order also accounts for receipt foreign keys implicitly locking the parent attempt. Save/cancel lock only the attempt. [PostgreSQL row-lock compatibility](https://www.postgresql.org/docs/18/explicit-locking.html#LOCKING-ROWS) informed this design; actual competing PostgreSQL transactions still require native testing. No deadlock claim is established by PGlite.

Saved-answer acceptance uses a single database-clock CTE after the attempt lock, for both the expiry predicate and persisted answers_saved_at. A positive saved revision requires that timestamp at or before expiry; revision0has no saved answers. Physical commit/acknowledgement can finish later, without admitting a new late answer. Final submitted choices remain private audit data. Closed attempts, checkpoint result documents, evidence, grants and receipts cannot be silently rewritten.010is still an unwired, not-yet-native-applied migration;001–009remain unchanged.

Delayed deadline recovery attributes activity and daily credit to the actual last accepted work time, preventing an old expired attempt from manufacturing today's streak. The recovery/assessment date remains current server time. One activity/attempt, grant/owner-target and credit/owner-day are enforced by database keys. A downstream SQL failure rolls the entire grade/result/grant/evidence/activity transaction back.

Initial missing-repository RED, missing-practice-view RED, missing acceptance-stamp guard RED and missing immutable-result guard RED were observed and fixed. Latest combined source/embedded verification81/81passed0fail0skip17265.6852ms, backend/frontend TypeScript passed. Source tests use a NEW temporary PGlite database and measured synthetic PCM fixtures; they verify SQL behavior, not independent pedagogy, real multi-session PostgreSQL locking, application HTTP/Tutor/UI integration or production audio readiness. Existing native/QA010and endpoints remain unactivated; source HTTP integration is now implemented behind the disabled startup gate. Initial placement/access policy and authoritative API enforcement must be finished before activation; a grant table alone does not prevent an enrollment/lesson bypass.


## Gated source HTTP integration

`COURSE_CHECKPOINTS_ENABLED=1` enables startup/issuance; it is currently unset and was verified false in this environment. Disabled startup against schema9does not apply010. Updated instances discover an already committed010even if they started before migration, retaining owned attempt read/active/save/submit/finish/cancel, receipt replay, profile and history while new issuance remains paused. The switch changes availability, never media, scoring or authorization predicates. No existing native/QA process was restarted or database migrated.

HTTP now exposes course checkpoint eligibility/issue, course skill profile and owned attempt retrieval. Existing generic save/submit/finish/cancel dispatch to the checkpoint repository before legacy lesson grading. Explicit scoped active lookup requires courseIdand keeps default course queries as placement. Strict schemas refuse client eligibility/clock overrides. Private no-store headers cover attempts/history/profile/time and other learner data. Checkpoint attempts expose open/submitted/cancelled state without a fake lesson ID; result history uses the immutable release's course title. Pausing issuance does not strand an active timer or erase results.

Observed HTTP RED404versus503, then real Fastify injection against one NEW temporary PGlite database passed the complete legacy→enabled→updated-paused-node protocol in10370.5954ms. It covers signed owner assertions,13/14eligibility, strict inputs,20questions/no keys, scoped/default queries, private headers, foreign ownership404, autosave/read/submit/replay, Tutor policy flag, restored results, paused issuance and versioned title/history. Identity validation is a source fixture; this does not establish real Gateway/Identity/native PostgreSQL/browser acceptance.

Latest combined checkpoint, HTTP, legacy learning and curriculum-upgrade regression:90/90passed0fail0skip70723.9588ms; backend/frontend TypeScript passed. CORE_CURRICULUM_UPGRADE_TEST_URL was verified unset, so these tests used ephemeral embedded databases. Initial placement/progression access enforcement, checkpoint coaching context, active-upgrade navigation, learner UI/3locales, final new audio and actual PostgreSQL competition remain open gates. Keep the startup switch OFF during the P07publication/preservation refresh.


## Learner page source integration

The new checkpoint route uses the shared timed ABCD workspace and shows owner-authorized readiness, selected duration/pass mark before issue, independent versus assisted mode, submitted/cancelled state, latest result, exact server pass status and separate dated formal/assisted skill evidence. Course and history entries lead to it. A migrated paused node keeps that entry visible so existing work remains reachable. UI/course/explanation languages remain independent; VI/EN/ZH labels and recovery errors are translated. Productive skills display unassessed rather than0or a fabricated external band.

An account/course-scoped validated start intent is persisted before posting and reused after acknowledgement loss, including reload. Unknown outcomes keep the same request ID. Account/route changes abort outstanding client work; final server ownership is still enforced on every request. The issue request dispatches assessment-change for Tutor policy refresh. Already committed grading remains visible when a subsequent profile refresh fails. Version-pinned remediation requests the owned historical lesson and displays its retained objective, audio/reading translation and teaching examples; its API/ownership and actual browser navigation still require native acceptance.

RED4missing learner panels,2missing pending-receipt parsing boundaries and1missing localized checkpoint errors were observed, then28combined source/rendered-markup/receipt/form/scoring cases passed1078.6872ms with backend/frontend TypeScript. One overbroad test regex initially matched70%as0%; it was corrected to the standalone value. Latest HTTP-inclusive readiness/paused-entry check7/7passed11500.026ms in a temporary embedded database.

Three browser fixture scenarios are prepared for320px navigation/listening-only source/remediation, lost-start-ack reload with same receipt/device-clock shift, and all3UIlocales retaining the course-language question. They are included in the existing isolated unit fixture config and typechecked, **not run yet**. Measured free RAM fell to1.85GBthen2.62GBwhile the owned audio producer was live, so no browser/heavy inference was started. No browser playback, accessibility/layout, native microphone or real Gateway/concurrency acceptance is claimed. Actual final5753audio publication/P07native gate, authoritative access/initial placement, checkpoint coaching/upgrade consumers, full learner browser acceptance and final review remain mandatory.


A pure course-entry-v1 policy now binds chosen course/language/release to the minimum required-source lesson level. All17actual course scopes, empty/duplicate/foreign/mixed-language sources and invalid diagnostic/policy values are checked. Missing helper3RED→3GREEN812.9487ms plus backend TypeScript. This helper does not issue access or certify proficiency. The actual initial-placement grant, pre-lesson/productive/Tutor guards and learner denied-access flow are still pending.


## Actual isolated native lock regression

The legacy curriculum-upgrade implementation locks attempt rows before enrollment; that conflicts with the checkpoint's enrollment-first submission/receipt lifecycle. Two separate native PostgreSQL runs reproduced the issue; the instrumented run confirmed40P01deadlock detected. A shared transaction advisory lock now coordinates checkpoint issue/submit and curriculum upgrade per owner/course before their row locks. Other learners/courses are not serialized by this lock; save/cancel still hold only their attempt. Existing legacy grading order and migrations001–009are unchanged.

[Native evidence](checkpoint-native-race-evidence.json) records RED→GREEN on newly created isolated databases. The strengthened final run also verifies parallel issuers returning one attempt, competing autosaves returning one accepted revision/one conflict, parallel identical submissions producing one result/evidence/activity/grant/day, different-payload409and post-grade upgrade retaining the old release result. Final native1/1passed0fail0skip; all children terminated with actual native exit status and preexisting database OIDs remained unchanged. The initial runner encountered42501because the application role cannot create databases; it then used the existing owned maintenance configuration to create only a new task-prefixed database owned by the app role, without changing privileges.

The native test uses trusted fixture publication and measured synthetic PCM. Existing coreQA/user databases were not migrated or restarted; canonical5753publication and actual Gateway/browser/initial-access/expiry/rollback coverage remain separate gates. This low-memory native test was explicitly ledgered as an exception to waiting for P07, to address an actual concurrency defect while avoiding another PGlite/browser/model process. Source TypeScript passed.


## Authoritative access source integration

Once010exists, selecting/enrolling in a course permits placement but does not grant lesson access. Published lesson/current-version/historical-version reads, lesson attempts, productive-work writes, Tutor lesson context and checkpoint readiness/issuance check the owner's durable course grant. Initial placement freezes course-entry-v1against the owned release's required-source minimum level. A server diagnostic can grant direct entry to that chosen course, avoiding mandatory completion of every lower course; advanced entry also requires coverage of all lower diagnostic bands, so a lone available advanced band cannot auto-qualify a zero-score learner. These are internal reading/typing readiness signals, not productive mastery or external examination bands.

Legacy enrollment grants are backfilled once by010and never revoked by a later failing assessment or curriculum upgrade. Placement and checkpoint grants coexist; UNIQUEowner/targetpreserves the first access record. Missing access exposes a course state and a published suitable-course suggestion; the learner can retake placement. Course lesson controls and the daily plan no longer send the learner into inaccessible content, while goals, completion, original placement level and private history remain intact. Administrative published-content review remains available through a validated trusted role. Existing schema9behavior is unchanged while rollout is off.

Observed native access RED200versus403and study-plan status RED, then actual new-isolated-PostgreSQL HTTP/SQL GREEN: previous access retained; direct current/versioned lesson, lesson-attempt, productive and Tutor-context bypass refused; failed C2placement stays locked; multiband qualified C2placement opens that course with one replay-safe source-linked grant; daily suggestions have no inaccessible next/review/practice items. [Evidence](course-access-native-evidence.json). Latest32combined source/embedded checks passed0fail0skip24284.7117ms and backend/frontend TypeScript passed. Pure band-coverage guard4/4passed814.9743ms. The actual existingQA/userdatabase is still schema9with rollout off. Foundation initial-diagnostic coverage and all final realGateway/browser/publication/load gates remain to audit.


The prepared isolated browser scenarios have now actually run after the full audio producer terminated:3/3passed20.1s with one software-rendered Chrome worker. The320px flow passed duration/pass disclosure, ABCDreading→listening-only source, failed-result/unassessed skills and exact historical lesson/explanation review without horizontal overflow. Lost start acknowledgement survived reload with the same request ID; a2099device-clock shift did not expire the server-timed attempt. VI/EN/ZHUIlabels retained the English course question and duration. The source fixture has2questions and mocked protocol data: it is not actual20question/nativeGateway/Identity/audio playback evidence. Log:task-8-checkpoint-browser-first.log.


The curriculum-upgrade preview now returns an explicitly scoped checkpoint target with courseIdand no fake/null lessonId. Its resume control navigates to the checkpoint page. A real isolated native assertion first failed on the missing scope, then the full concurrency/access-history scenario passed after the contract/query/UI correction. The query reads content.kindrather than requiring010columns, preserving schema9compatibility. Backend/frontend TypeScript passed; recorded native evidence includes both runs.
