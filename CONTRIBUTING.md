# Contributing to Polyglot Platform

## Quick Setup
1. Install Node.js `>= 24.0.0` and run `npm ci`.
2. Activate the repository pre-commit hook:
   ```sh
   git config core.hooksPath .githooks
   ```
3. Never run two processes against `.data/` at the same time (PGlite is single-process).

## Architecture Rules (Enforced by `npm run guardrails`)
- **Service isolation:** `identity`, `learning`, `community`, `tutor`, and `gateway` communicate via HTTP/contracts, never cross-DB queries.
- **No heavy cross-imports:** `apps/community` and `apps/tutor` must import starter items from `packages/contracts/starter-snippets.ts` (never `apps/learning/content.ts`).
- **Browser/Server separation:** `apps/web/src/*` may import from `packages/contracts/*`, never from backend services or `packages/runtime/*`.
- **Database safety:** Schema migrations live in the module creating the table (`IF NOT EXISTS`), and production index scripts stay synced in `scripts/apply-indexes-concurrently.mjs`.

## Before Opening a PR
Run the full local gate before pushing:
```sh
npm run verify
npm run test:ci
```
Do not disable `.github/workflows/ci.yml`, do not weaken assertions in `tests/`, and do not commit `.env`, `.data/`, `backups/`, or local report/workspace directories.
