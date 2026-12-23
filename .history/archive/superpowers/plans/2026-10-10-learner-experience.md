# Learner experience implementation plan

> **For agentic workers:** Use superpowers:executing-plans inline, with one fresh whole-branch review at the end. User authorizes autonomous execution. Steps use RED→GREEN and a durable ledger.

**Goal:** Satisfy every U1–U12 requirement as a verified learner-experience milestone, then continue the authorized follow-up queue.

**User sequencing update (2026-10-16):** After full publication/build, integration and whole-branch review resolve this milestone, continue immediately with P00 in the [authorized queue](../../../../pending-task-queue.json) and its linked audit/plan. Keep future product changes pending until that gate passes. This replaces the earlier stop-after-current-task instruction; the U1–U12 acceptance scope is unchanged.

**Architecture:** Keep existing service ownership and immutable Learning snapshots. Extract focused assessment/navigation/assistant components; integrate actual local or configured model inference and exact-asset audio alignment. Preserve private drafts, recordings, progress and editor revisions.

**Tech Stack:** React19, TypeScript, Fastify, PGlite/PostgreSQL, Playwright, native audio/model tools selected through measured probes.

**Spec:** `docs/superpowers/specs/2026-10-10-learner-experience.md`.

## Global constraints

- UI locale, explanation locale and course language remain independent.
- Server deadline/grading/progress authority; no exam answer keys or AI hints.
- No fabricated AI, word timings, skill scores or voice-quality approval.
- Microphone consent and account isolation; no secret upload or recording.
- Preserve existing databases/revisions/assets; no public deployment/purchase.
- Verify every current requirement and final check before activating the follow-up queue; then record this milestone and continue with P00 without renewed authorization.

## Review focus

1. Expiry, reconnection and duplicate submissions must not lose honest answers or award repeated credit.
2. Route/account switching during assistant, recording, alignment loading or saving must not leak previous context.
3. Long Mandarin/English passages, 320px layout and IME need usable navigation and complete content.
4. Model/provider failure or overload must not return generic irrelevant text as successful assistance.
5. Audio highlighting must match actual spoken text through polyphones, percentage/zero transformations and mixed voices.

### Task 1: Baseline and course/lesson navigation (U1/U5/U6/U9/U12)

**Files:** `apps/web/src/{study,lesson,learning-unit,productive-work,local-speaking}.tsx`, `learning-tools.css`, focused `learner-copy.ts`, `lesson-navigation.tsx`; `tests/e2e/learner-experience.spec.ts`.
**Consumes:** Course/Enrollment/Lesson/unit DTOs and existing local recording storage.
**Produces:** Language-filtered catalog; per-course completed/total; reachable section IDs/contents; plainly visible speaking actions, product copy audit.

- [x] Record actual native baseline screenshots and DOM, current provider/runtime capabilities and device budgets.
- [x] Write browser regression for catalog language groups, useful progress, TOC and speaking controls; run against current UI. Expected: meaningful missing-feature failures.
- [x] Implement catalog selection/order, progress/actions, stable section anchors and contents. Remove implementation copy while retaining learning/consent/validation.
- [x] Run focused browser tests, typecheck and full source suite. Expected: pass; inspect desktop/mobile screenshots.
- [x] Record U1 screen audit coverage and remaining module work; commit verified changes.

### Task 2: Placement workspace and deadline (U2/U3)

**Files:** `apps/web/src/assessment-workspace.tsx`, `lesson.tsx`, `learner-copy.ts`, `learning-tools.css`; `packages/contracts/index.ts`; `apps/learning/{repository,diagnostic}.ts`; `tests/{diagnostic,learning}.test.ts`, `tests/e2e/learner-experience.spec.ts`.
**Consumes:** Stored attempts/passages/question IDs, authoritative server time, submit/cancel APIs.
**Produces:** One active question and matching passage; numbered answered navigation; A/B/C/D options; persisted deadline/outcome and safe auto-finish.

- [x] Pin current deadline bug and snapshot-safe presentation in failing HTTP/browser tests. Include clock manipulation, resume, expiry/replay/concurrency and expired reload.
- [x] Implement explicit deadline outcome and saved-answer protocol without trusting client timestamps; preserve issued snapshots and unknown-answer validation.
- [x] Implement desktop split/mobile stacked workspace, numbered question navigation and lettered options. Keyboard and ChineseInput remain supported.
- [x] Run source plus actual PostgreSQL deadline tests and real browser English/Mandarin narrow/desktop flows. Expected: pass, no hint/key payload.
- [x] Record outcomes and commit.

### Task 3: Relevant assistant and bounded inference (U10/U11)

**Files:** `apps/tutor/{providers,app,scheduler}.ts`, new focused evidence helper; `apps/web/src/lesson-assistant.tsx`, `lesson.tsx`, `main.tsx`; `tests/tutor.test.ts`, `tests/e2e/learner-experience.spec.ts`.
**Consumes:** Lesson text/unit/vocabulary, actual question/locale and authenticated exam policy.
**Produces:** Grounded question-specific answer/history; accessible bottom-right assistant; real provider capabilities with bounded execution and useful fallback.

- [x] Probe installed local inference quality/latency and available configured providers; select from evidence and document resource limits.
- [x] Write failing tests for different questions, relevant quotation/evidence, ambiguity, out-of-scope and post-request exam/account transition.
- [x] Add full lesson teaching/task context and useful retrieval; implement real provider with deadlines/concurrency/circuit recovery. Do not present fallback as live AI.
- [x] Implement accessible floating chat, lesson/account scope, send/retry/loading, mobile keyboard and exam exclusion.
- [x] Run provider probes, source/HTTP/browser tests and record real answers/latency with no secrets. Commit only verified behavior.

### Task 4: Evidence-based improvement feedback (U6/U7/U12)

**Files:** `apps/learning/productive-work.ts`, `repository.ts`; `apps/tutor` assessment adapter; `packages/contracts/productive-work.ts`; `apps/web/src/{productive-work,local-speaking,private-history,daily-study-plan}.tsx`; focused service/browser tests.
**Consumes:** Owned lesson/task/revision, learner writing or explicitly consented speaking evidence, unit model/rubric.
**Produces:** Specific errors/strengths and next actions with saved revision/provenance; progress keeps independently assessed skills distinct.

- [x] Reproduce self-rating-only limitation with actual writing/speaking submissions and define tested evidence expectations.
- [x] Integrate truthful writing and speaking feedback, bounded inference/audio limits, ownership/version/retry and history. Explain uncertainty through actionable validation only.
- [x] Surface useful next practice/weak areas without inventing proficiency, pronunciation metrics or course credit.
- [x] Run real examples, HTTP concurrency/ownership and browser record/feedback/reload/history. Expected: meaningful actionable feedback, not generic self-rating.
- [x] Record outcomes and commit.

### Task 5: Natural Mandarin and synchronized audio (U4/U8)

**Files:** `scripts/audio-models.json`, `scripts/prepare-audio.py`, alignment tooling; `packages/contracts/audio.ts`; `apps/web/src/audio-sample.tsx`, sample-text component; maintained native audio and browser tests.
**Consumes:** Exact source text, current pinned native WAVs/provenance and validated candidate models.
**Produces:** Clearer Mandarin voice and real per-token alignment tied to source/WAV hashes, all samples usable offline.

- [x] Compare short candidate voices and alignment methods on beginner/advanced/polyphone/number/mixed samples, record actual listening/alignment evidence and budgets.
- [x] Write failing alignment contract/browser tests for English/Mandarin seek/speed/pause/replay and changed asset/source hashes.
- [x] Implement exact-asset alignment and text highlighting, no estimated equal-duration tokens; validate recoverable missing assets.
- [x] Start at most one guarded producer only after voice/model/license/native probes pass; preserve previous published assets until full validation.
- [x] Verify all sample coverage/hashes/licenses/timings, real playback/mixed boundaries and updated build copies. Commit final reachable assets only.

### Task 6: Integration and final handoff (all requirements)

**Files:** `docs/learner-experience-{audit,delivery,review}.md`, state/journal/ledger; any fixes found by independent review.
**Consumes:** All task evidence and spec U1–U12, not prior-goal completion claims.
**Produces:** Complete requirement matrix, fresh whole-branch review, stable runtime/build and concise report.

- [x] Run complete source/type/browser/native PostgreSQL/media/audio checks appropriate to changed code; audit product copy across all screens/locales.
- [x] Fresh independent whole-branch review; reproduce/fix findings RED→GREEN and rerun affected/full checks.
- [x] Verify assets/build/raw Git preservation, clean candidate commits, durable state/docs and all U1–U12 acceptance evidence.
- [x] Record the verified U1–U12 milestone and concise handoff evidence, then continue authorized queue step P00. Do not describe the pending follow-up features as implemented or end the authorized work at this milestone.
