# Polyglot Platform — Repository Rules for Collaborators & Agents

Every contributor and AI agent working in `outputs/polyglot-platform` MUST uphold these invariants (enforced automatically by `npm run verify`, `.githooks/pre-commit`, and `.github/workflows/ci.yml`):

## 1. Architecture & Dependency Boundaries
- **Microservice boundary:** `identity`, `learning`, `community`, `tutor`, and `gateway` each own their schema and communicate strictly through HTTP + `packages/contracts/*`. Never run cross-service SQL joins.
- **No heavy cross-imports:** `apps/community/*` and `apps/tutor/*` MUST import starter items from `packages/contracts/starter-snippets.ts` and NEVER import `apps/learning/content.ts` (5.45 MB).
- **Web vs Server isolation:** `apps/web/src/*` may import types/helpers from `packages/contracts/*`, never from `apps/{learning,identity,community,tutor,gateway}/` or `packages/runtime/`.
- **Contracts purity:** `packages/contracts/*` stays framework- and runtime-free (no imports from `apps/*` or `packages/runtime/*`).

## 2. Database, Migrations & Query Discipline
- Every migration lives inside the domain module that creates the table (`CREATE TABLE IF NOT EXISTS ...`), tracked idempotently via `schema_migrations` (`hasMigration` / `appliedMigrations`).
- Production index additions MUST also stay synchronized in `scripts/apply-indexes-concurrently.mjs` (`CREATE INDEX CONCURRENTLY IF NOT EXISTS`).
- Never leave PGlite transactions open around read-only endpoints; prefer single batched `ANY($1::...)` / `unnest(...)` SQL over N+1 loops.

## 3. Security & Privacy Invariants
- Never ship pre-submit answer keys, model exemplars, rubrics, or AI hints in active assessment/exam responses or `sessionStorage`.
- Never log secrets, session tokens, PII, or raw external AI payloads (`sanitizeTutorPayloadForExternalAi` / `assertLocalOllamaUrl` apply before model egress).
- Keep `infra/nginx.conf`, `apps/web/public/sw.js` privacy bypasses, and DOM XSS sanitization intact (`npm run audit:security` fails on regressions).
- Never commit `.env` (except `.env.example`), `.data/`, `backups/`, `polyglot-workspace/`, logs, or large binary dumps.

## 4. Domain & Honest Testing Invariants
- Keep UI locale, explanation locale, course language, typing vs. handwriting, desktop keyboard/mouse, mobile keyboard/touch/both, and Basic vs. Cinematic3D presentation independent.
- Server time and server grading remain authoritative. Never mark simulated/mocked AI outputs as live AI.
- **Zero-fake test rule:** Never edit existing baseline tests to hide failures, never add `.only`, static `.skip`, `passWithNoTests`, or swallowed assertions. Add new regression tests in dedicated test files.
- Never modify locked files listed in `../../agent-bridge/locked-manifest.txt` or run concurrent writers against `.data/`.

## 5. Required Verification Before Commit / PR
Run:
```sh
npm run verify
npm run test:ci
```
Enable the local commit guard once per clone:
```sh
git config core.hooksPath .githooks
```
