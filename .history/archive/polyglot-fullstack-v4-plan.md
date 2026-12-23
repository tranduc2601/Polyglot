# POLYGLOT-FULLSTACK-V4

Source: user objective attachments `188fa263-8e9d-43c9-841e-4e4a2bacd713/goal-objective.md` and the active goal's `7e493dd2-cb72-44a5-9ae6-fd0f5db73837/goal-objective.md`, 27 October 2026. Both were read and have identical SHA256 `c096ddab0b30565d2d188f542a47156214c9da5c22ac6ecb2087499165fec390`. Execute inline under the user's full-autonomy instruction. This plan records decisions; completion requires current runtime evidence.

## Design and invariants

Keep the existing Basic/Cinematic language-learning interface, Navy/Cyan/Amber palette, typography and motion/accessibility contracts. Add compact actionable review counts to the existing spatial deck. Preserve 320px wrapping, body-portalled inspector and trusted-click motion guard; no landing-page redesign or new motion dependency.

Hanzi: isolate the 1.28MB analysis dataset behind a cached dynamic import. Keep a small synchronous script-conversion table separate so existing text rendering stays deterministic; load full analysis only for Chinese practice/inspection/clinic and rerender subscribers. Concurrent loads share a promise; failure is retryable and visible in the inspector. Preserve curated fallback entries and actual traditional aliases. Verify emitted import graph and native browser network behavior for auth, English and Chinese, not just source import spelling.

Learning owns persistent FSRS cards/review receipts and clinic resolution records. Use authenticated owner identity, published enrollment/release pins and existing lesson unlock checks. No fabricated IDs or course-wide answer leakage. Server time controls scheduling. Unique owner/request receipt plus payload fingerprint and transaction locks make retries idempotent; conflicting reuse returns 409. Scheduling is explicitly FSRS-Lite, not a calibrated full FSRS model. Deck includes due cards and new vocabulary from unlocked lessons only, with bounded limits and exact available totals.

Clinic derives mistakes from the owner's submitted/graded learning and mock attempts and productive feedback; active exam answers remain secret. Return original prompt, learner response, expected answer/rationale, separate skill, immutable source link and real retry route. Resolve only an owned source-backed item; store resolution idempotently. Filtering/counts must match the same sources as the list.

Subjective mock feedback is server-generated from the attempt's pinned question and solution/rationales after submission. Four criteria: task fulfillment, lexical precision, grammatical structure, L1 interference. Length/keypoint matches are observations, grammar/L1 checks that cannot be established remain self-check/unknown. Label `basis: rubric-keypoint-match`, no Ranked rating or fabricated proficiency. Keep authoritative MCQ grading unchanged.

Staged testbank rotations are untrusted inputs: prove option text/answer identity and rationale references are preserved, reject ambiguous transformations, then compile via build-testbank-index and verify every source/projection hash, 0 unavailable/outline. Preserve originals and unrelated learner data. Antigravity staging is read-only to Codex except controlled integration into owned source paths after validation.

## Execution ledger

- [x] T1: Snapshot mixed working tree and V3 guards; inspect all 16 QUEUE-35..42 files and test claims. RED/GREEN lazy loading + full-map conversion, typecheck/build, native loading and V3 guard regressions.
- [x] T2: Implement/test migration, durable owner-scoped deck/review, clinic aggregation/resolution; API types/client + real Quick SRS binding. Publish SRS_Persistence_API and Mistake_Clinic_API to bridge C.
- [x] T3: RED/GREEN rubric evaluator/DTO/UI, no Ranked effects; validate staged balancing and integrate only proven transformations; rebuild and verify testbank.
- [x] T4: Bind live review/clinic counts and retry actions to spatial deck. Run whole unit suite, typecheck, stable production build, actual-service Playwright Basic/Cinematic x VI/EN/ZH x 320/1440 with no console/HTTP/overflow failures; inspect screenshots. Fresh final review, fix actionable defects, preserve external gates.
- [x] Final: Write docs/v4-evidence/completion-audit.md requirement matrix and V4-CHECKPOINT in bridge B only after current evidence proves the complete goal; update project-state/work-log/progress; selectively commit owned changes.

## Preflight / rulings

T1 shared script/dictionary loader feeds T2's Chinese cards and T4's inspectors; maintain synchronous formatting while full data loads. T2 DTOs feed both Quick SRS and HUD; publish contract before UI wiring. T3 feedback feeds clinic but must never reveal unsubmitted exam keys. T4 certification must bind exact final source/build/testbank hashes; V3 reports are historical baselines, not V4 acceptance.

Reuse the existing feat/platform checkout because it contains the integrated V3 runtime and concurrent A work; preserve preexisting modifications with per-file snapshots and scoped diffs. Normal local implementation/tests are explicitly requested; security skill runs in guidance mode, not a separate pen-test or live-service probe. Providers remain off, no deployment/purchase/messaging. Physical microphone/IME/listening, expert language calibration and production multinode acceptance remain external.
