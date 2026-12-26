# POLYGLOT-FULLSTACK-V3 Implementation Plan

> For agentic workers: execute inline with executing-plans and RED→GREEN for product behavior; one fresh final reviewer. User explicitly authorizes autonomous choices and safe main-runtime maintenance, without confirmation pauses.

**Goal:** safely activate V2 data on the existing local learner databases, deliver playable source-backed timed mock exams, and certify the live browser flows in both presentations and all three UI locales.
**Spec:** the user's V3 objective; existing architecture.md invariants remain binding.
**Architecture:** retain the existing Identity/Gateway/Learning/Community/Tutor boundaries and learner data. Normalize testbank Markdown into private versioned server data; expose answer-free exam snapshots and owner-only graded rationales. Reuse existing assessment/time/auth primitives and Group A visual language.
**Stack:** installed Node/TypeScript/Fastify/PostgreSQL-compatible PGlite/React/Vite/Playwright; no new dependency or paid provider.

## Constraints and rulings

- TaiLieu remains read-only; bridge writes only B/C and preserve Section A.
- Work in the current feat/platform checkout: V3 requires integration with the authoritative concurrent Group A source; a clean separate worktree would omit it. Preserve existing edits and stage only reviewed changes.
- Main maintenance is explicitly authorized by V3-T1. Cold backup and shadow rehearsal precede opening main. Never reset/restore over main or impersonate an existing account; any trusted operator action is separately attributed and audited. Existing enrollment release pins/progress/history must survive.
- Source titles/counts are claims to verify. Missing question text/choices/keys/rationales become explicit extraction issues; never invent them or label AI-generated practice as official exam certification.
- Keep Group A CSS ownership. Any necessary V3 route/API binding uses existing classes and scoped new components; no aesthetic replacement of the current product.
- Provider/audio/IME/hardware calibration remains distinct from browser certification; no public deployment/push/purchase/messages.

## Review focus

1. Stale process/lease or concurrent DB owner: refuse a second writer; archive only a proven dead lease.
2. Constructor/migration/publication changes: hash pre-existing learner rows and assert unchanged pins; retain rollback/cold copy.
3. Markdown outlines, malformed options and inline answer leakage: quarantine incomplete forms and strip all solution material before issue.
4. Submit/reload/expiry/replay races: server deadline and immutable snapshot, owner checks and durable idempotency; no duplicate learning credit.
5. Long VI/EN/ZH text and 320px screens: measure rendered bounds and exercise real UI controls, not source-only claims.

## Task 1: existing-main safe activation and HTTP proof

- [x] Save fresh ownership/ports/RAM observations; cold-copy all four domains with byte manifests and empty directories, without opening main.
- [x] Rehearse current constructors and 17-course/340-lesson publication on a derivative. Check every old learner row and enrollment pin; validate audio and release commands against current source, not old receipts.
- [x] Apply only the proven maintenance on existing main, record operator authority and append-only receipts; verify preservation, then start loopback services and FE5174 with explicit provider-off settings and graceful stop controls.
- [x] Verify actual HTTP/auth endpoints: catalog340, all lesson writing DTOs, vault19621, supplements21/17courses and new EN/ZH four-section placement. Use clearly named QA learners only; never change real learner answers or grant progress.
- [x] Record runtime handles/evidence, typecheck exit0, bridge checkpoint; commit reviewed deliverables.

## Task 2: standardized testbank practice engine

- [x] Inventory every testbank-*.md, inspect representative formats, record actual form/question counts and incomplete/adaptive outlines.
- [x] RED compiler tests for passages, four-choice/key/rationale separation, multilingual labels, provenance, malformed forms and deterministic revision/IDs; implement private normalized output.
- [x] RED SQL/HTTP tests for discovery, issue/resume, server timer, saved answers, ownership, expiry, replay/conflicts and post-submit-only keys/rationales; implement bounded routes/contracts and immutable attempt storage.
- [x] Expose typed API functions and wire Practice Test entry from Vault and Assessment to an accessible existing-style timed workspace/result. Preserve Group A layout/CSS and locale independence.
- [x] Verify real corpus, API and browser workflows, typecheck exit0; document exact contracts in bridge C and commit owned changes.

## Task 3: live E2E certification and final audit

- [x] Read current Section A/source and enumerate actual primary routes and Group A upgrade flows; refresh live runtime after Task2 safely.
- [x] Run real services/browser with dedicated QA account(s), no response fixtures for core APIs. Cover auth, Vault search/filter/detail/pagination/mock-exam entry, supplements/lesson writing, four-skill placement/skip/results, study/history/settings and available community views.
- [x] Matrix Basic/Cinematic × vi/en/zh × 320/1440: assert zero console/page errors and zero visible text/container overflow; verify state continuity, globe presence/layers and Basic escape. Save screenshots/receipts and inspect representative renders.
- [x] Fix actual failures RED→GREEN; final npm run typecheck and npm run build exit0, with warnings/limits recorded.
- [x] Fresh scoped final review; repair actionable findings, requirement-by-requirement completion audit and synchronized bridge/state/work journal. Close Goal only when all three requested tasks are proven.

## Execution ledger

2026-10-27 BASE1954b298: no Polyglot listener4100–4104/5174; historical BE PID5984 absent, stale ownership file retained pending archival. About8GiB free RAM. Main record169 published lessons; 340 source/QA only. V3 supersedes the earlier main-activation permission gate for its explicit scope. Source investigation found adaptive100Q and advanced20-test files contain outlines/placeholders; actual playable counts must be reported separately.

Task1 VERIFIED_LIVE: cold+shadow four domains0, authorized17main publications0, old row multisets and18enrollment pins retained, mainHTTP340+21lesson writing DTOs/19621vault/EN-ZH4sections and exactWAV SHA0; typecheck0. Runtime BE shell_536bc446771fddbb, FE shell_8fbfe6f71c4b1345; supervisor own IPC drain/reload controls in polyglot-workspace/v3-20261027/runtime.json. First probe used kind instead of actual section.skill, corrected and rerun0. Evidence docs/v3-evidence/task1.json. Dedicated QA learner only; no admin account or original-learner mutations. Task2 pending. Initial inventory245files/76,132,016bytes; candidate1640headers is an incomplete probe (many other heading formats), not a playable-count claim.

Task2 engine checkpoint: actual corpus245files/4881forms,4708playable,42421MCQ,19939unassessed,173unavailable; allsource SHA and immutable checks pass, zero recognized answer markers in public snapshots. Compiler25/25 includes real Chinese/bulleted task parser gaps and wrong-option annotation leak RED→GREEN. SQL/HTTP4/4 and related21/21; actual main browser save/reload/clock tamper/submit13%(1/8) with0console. Vite private answer files initially anonymously readable: fixed fs.deny, bare/raw/import403; favicon200. Typecheck0. Adaptive source contains35 actual questions, not100; retain this source partial rather than manufacturing65 questions. T2 final source fidelity/matrix and final review remain open. Old native supervisor15516+workers and Vite19928 later absent/ports refused: archived proven-stale lease, own hidden relaunch2804/4548 pending readiness. No learner reset or forced termination.

Task3 checkpoint: route matrix12combinations/108states exit0; real deepflowVI/basic320 bothEN/ZH26states0console/HTTP/overflow, finalremaining11combinations running. RED→GREEN narrow TSX repairs for Vault tab shrink/longpath, writingstepper/audio control shrink, placementtimer/navigation/fieldset widths; no protectedA3CSS edited. OptionalMedia capability200false prevents disabled preferences503; source speakinghistory403 during another activeplacement preflighted with existing actualpolicy, serverdeny retained, helper2/2. Fullunit run693=691pass/2nativePGskips/0fail exit0 (later helper/UI edits require related/finalchecks). Observation startup flag enabled; learning-011 adds nullablecolumn, fullrowguard stopped startup, original26tables/17attempts verified exact old-column hashes and newfieldsnull, then restartedready. A QUEUE15/16source/CSS changed concurrently; preserve and repeat finalmatrix/build/typecheck on finalhashes.

Final acceptance 2026-10-27T15:49:01.945Z: all three V3 tasks VERIFIED_LOCAL. Current 248sources/4941playable forms/43668MCQ; 19736Vault/340canonical/21supplements. Actual current-artifact12configurations/108primary+336deepstates,0console/HTTP/overflow; source100adaptive and3advancedforms realHTTP; wholeunit721=719pass/0fail/2nativePGskips, npm typecheck0/build0/sourceStable. Five fresh-review findings fixed; later SRS binding and expired-placement-preparation regressions RED→GREEN. See v3-evidence/completion-audit.md; historical ledger entries above remain historical. A worktree preserved, no publication/deployment or external calibration claim.
