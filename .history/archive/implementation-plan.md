# Polyglot implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. User authorized autonomous execution; no intermediate user approval. Each task uses RED→GREEN and durable ledger.

**Goal:** Implement the complete platform architecture as a maintainable local microservice application, with meaningful learning/community/admin workflows and honest external-integration boundaries.

**Architecture:** Separate Identity, Learning, Community and Tutor processes behind Gateway; each owns PostgreSQL data. Local PGlite and PostgreSQL server use the same parameterized SQL. React web uses gateway APIs, independent locale/course state and camera/mic off.

**Tech Stack:** Node 24, TypeScript 7, Fastify 5, React 19, Vite 8, pg, PGlite, Node test runner and Playwright.

**Spec:** `docs/architecture.md`; source requirements `../requirements-answers.md`.

## Global Constraints

- No AI/audio/video/identity simulation labeled as real integration.
- UI locale, explanation locale, course language, typing and handwriting are separate.
- Service DB ownership; server authority for time, grading and ranking.
- Browser cookie HttpOnly; role never accepted from signup body; auth assertions signed and expiring.
- No answer key/hint in exam payload; assisted retake cannot settle ranked.
- Mutation validation, ownership, durable idempotency; local files/secrets gitignored.
- Report is not automatic permanent ban; media/recording defaults off.
- No public deployment, purchase, message sending or unrelated home changes.

## Review Focus

1. Concurrent duplicate submit must not double progress/review/streak/rating.
2. A disabled or logged-out account cannot continue via old session/internal identity header.
3. UI switch during a lesson keeps draft and course progress.
4. AI/media unavailable leaves core study usable and reports capabilities honestly.
5. Shared-IP report cannot permanently ban unrelated learners.

## File ownership and interfaces

- `packages/runtime/{database,security,http}.ts`: transactions, assertion, server errors.
- `packages/contracts/index.ts`: JSON DTOs imported by services/web.
- `apps/identity/{app,repository}.ts`: account/session, `/v1/auth/*`, `/v1/me`.
- `apps/learning/{app,repository,content}.ts`: catalog/placement/attempt/review/history/admin.
- `apps/community/{app,repository}.ts`: queue/matches/rooms/blocks/reports/ranking.
- `apps/tutor/{app,providers,scheduler}.ts`: curated/remote assistance with bounded work.
- `apps/gateway/app.ts`: `/api/v1` forwarding, cookie/origin/deadline.
- `apps/web/src`: app shell, auth, dashboard, course/lesson, practice, room, library, history/admin/settings.
- `scripts/{dev.mjs,service.ts}`: process lifecycle; `infra`: Compose/images/migrations/runbooks.
- `tests/{runtime,identity,learning,community,tutor,gateway}.test.ts`: real SQL/service injection.
- `tests/e2e`: real browser/live multi-process workflows.

### Task 1: Runtime, database, contracts and migrations

**Produces:** `openDatabase({name, dataDir?, postgresUrl?}): Promise<Database>`; `Database.query(sql, params?)`, `.transaction(fn)`, `.migrate(version, sql)`, `.close()`. `signAssertion(principal, secret, now)`, `verifyAssertion(token, secret, now)`.

- [ ] Write runtime tests: failed transaction rolls back; migration persists and refuses altered checksum; signed assertion rejects tampering/expiry.
- [ ] Run `npm test -- --test-name-pattern=runtime` (or exact test file) and observe missing feature failure; establish test command syntax against runner.
- [ ] Implement real PGlite/pg SQL, transaction boundary, migration locks/checksum and security crypto.
- [ ] Run runtime tests and `npm run typecheck`; compare clean exit.
- [ ] Commit verified runtime and ledger evidence.

### Task 2: Identity and authenticated gateway

**Consumes:** Task 1 database/assertion.
**Produces:** register/login/logout/me/session inspection; gateway cookie auth and service routing. `createIdentityApp({db, secret})`, `createGatewayApp({services, secret, origin})` return Fastify instances.

- [ ] Write tests: duplicate normalized email; wrong password; role cannot be submitted; logout invalidates; mutation wrong origin; forged user header does not authorize.
- [ ] Run identity/gateway tests RED; implement password scrypt, opaque hashed sessions, preferences and principal assertions.
- [ ] Run suite/typecheck GREEN; add process supervisor and health/readiness; commit with ledger.

### Task 3: Content, placement, progress, review and history

**Consumes:** runtime principal and DTOs.
**Produces:** `createLearningApp({db, secret})`; public catalog/lesson preview and authenticated enrollment/placement/attempt/review/history/settings/admin APIs.

- [ ] Tests: server grades placement; exam payload hides answer/hints; submitted client score ignored; double submit atomic; separate courses; UI preferences retain data; user cannot publish; incomplete language release rejected; historical revision pinned.
- [ ] Run RED; implement persisted seed lessons/localizations, version pin, server grade, idempotent progress/activity and review schedule.
- [ ] Run learning + full suite GREEN; commit/evidence. Content is starter material, not certified complete curriculum.

### Task 4: Community, ranked, safe room and moderation

**Consumes:** runtime principal/DB, language identifiers.
**Produces:** `createCommunityApp({db, secret})`; queue/offer/accept/cancel, matches/submissions/rankings, room text, block/report/restriction.

- [ ] Tests: ticket unique under concurrent enqueue; same course language for exam; cancel requeues innocent peer; repeated post-offer cancel cooldown; accept/cancel race; duplicate settle; block prevents re-pair; report alone not permanent ban; wrong role cannot moderate.
- [ ] Run RED; implement DB transaction state machine and server deadline, question server grading, private room auth and append-only moderation audit.
- [ ] Run community + full suite GREEN; commit/evidence. Media unavailable capability explicit; no imaginary partner generation.

### Task 5: Tutor, assets, speaking/writing and library integrations

**Consumes:** learning lesson context plus principal.
**Produces:** `createTutorApp`, provider adapters; curated hint/remote tutor, audio/speech capability, safe resource metadata/draft jobs. Browser typing/drawing helpers are in Task 6.

- [ ] Tests: exam rejects hints; bounded concurrent jobs fair by account; timeout/failure falls back to curated content with source; private response not shared; arbitrary private URL rejected.
- [ ] Run RED; implement scheduler, configuration/capabilities, curated explanation and optional provider adapter; define media/audio/CC consent APIs without fake outputs.
- [ ] Run tests GREEN; commit/evidence. Missing credentials tracked as external integration validation pending, not silent success.

### Task 6: Complete learner/admin web flows

**Consumes:** gateway contracts Tasks 2–5.
**Produces:** responsive app in VI/EN/ZH with auth/dashboard/courses/placement/lessons/review/typing/drawing/quiz/game/practice/library/history/ranking/admin/settings and actionable empty/error states.

- [ ] Write browser tests RED: signup→placement→lesson→history; locale switch retains typed draft; exam no hint; independent courses; report/block; publisher role boundary.
- [ ] Implement calm minimalist UI: off-white canvas, charcoal/sage accents, clear sidebar and mobile navigation; no disabled mystery buttons or fake metrics.
- [ ] Typing IME commits; drawing Pointer Events preserves strokes; replay audio with real supported browser TTS or asset and visible unavailability, never fabricated pronunciation score.
- [ ] Run E2E/typecheck/build; inspect desktop/mobile screenshots with browser; fix behavior/layout; commit/evidence.

### Task 7: Deployment, resilience and final evidence

**Consumes:** all runtime services and verified API/UI.
**Produces:** README startup, Compose/images, migrations/backup/restore guide, provider config, ADRs, requirements matrix, report with exact test results/screenshots/limitations.

- [ ] Test fresh start, service restart/data persistence, AI outage, auth revocation, health readiness and concurrent submit/queue under real PostgreSQL when available.
- [ ] Build independent service images/config; validate configs without claiming unrun Docker/server behavior; run load probe and record actual environment/metrics.
- [ ] Run full test suite/typecheck/build/E2E and verify requirements row-by-row; gather screenshots.
- [ ] Fresh reviewer whole-branch review (required by executing-plans), fix important issues RED→GREEN, rerun suite.
- [ ] Commit all verified changes; preserve known gaps honestly. Goal only completes against user objective and actual evidence, no public launch.
