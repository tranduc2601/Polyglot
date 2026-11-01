# Architecture map

This map is an index of the existing layout. It does not introduce new import
paths or move modules; use the existing direct imports and contracts.

| Domain | Entry points and related modules |
| --- | --- |
| Web application | `apps/web/src/` — learner and admin interfaces |
| Gateway | `apps/gateway/app.ts`, `shield.ts`, `fingerprint.ts` |
| Identity | `apps/identity/app.ts`, `repository.ts` |
| Learning and assessment | `apps/learning/app.ts`, `testbank.ts`, `testbank-store.ts`, `mock-subjective-rubric.ts`, `checkpoint-*.ts` |
| Curriculum and study | `apps/learning/curriculum/`, `content.ts`, `srs.ts`, `study-plan.ts`, `mistake-clinic.ts` |
| Vault | `apps/learning/vault.ts`, `vault-lessons.ts` |
| Community and safety | `apps/community/app.ts`, `safety.ts`, `anti-churn.ts`, `media.ts` |
| Tutor and providers | `apps/tutor/app.ts`, `providers.ts`, `scheduler.ts` |
| Shared contracts | `packages/contracts/` — including `testbank.ts`, `mock-rubric.ts`, `vault.ts` |
| Shared runtime | `packages/runtime/` — database, HTTP, security and feedback utilities |
| Testbank compilation | `scripts/build-testbank-index.mjs`, `scripts/verify-testbank-output.mjs` |
| Tests | `tests/` and `tests/e2e/` |

For service boundaries, data ownership, authorization and release gates, see
[`architecture.md`](architecture.md). The staging directories under
`polyglot-workspace/` are candidate material; their presence is not evidence of
integration or validation.
