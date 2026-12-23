# Tutor production selection and shared admission

Execute inline under standing autonomous authorization. Spec: production-first/minimize-AI direction in `2026-10-24-production-ai-boundaries.md`; preserve current P09/P10 queue and physical/final gates. No external calls, new credentials/models, deployment, original grades/config changes or extra agents.

## Scope and decisions

Existing assembly falls through from `TUTOR_PROVIDER=none` to the remote adapter whenever OpenAI credentials are present; the development helper also initializes an installed cached model without explicit selection. Reproduce these as actual policy defects. Introduce `createTutorProvider(db, env)` as the production selection boundary: default/none/off means curriculum only, explicit `openai` additionally requires a positive `TUTOR_MAX_REMOTE_REQUESTS_PER_DAY`, explicit `ollama` retains optional developer/server configuration without restoring any local installation.

Admission is reserved immediately before an actual remote network request, after document-context validation and before fetch. Both lesson and owned-document requests share one Tutor-owned UTC-day counter (`tutor-007`, day/requests only), atomically updated across pools. Known complete curriculum answers, cache/replay and pre-aborted/invalid-document input do not call or reserve. Possibly billed errors and cancellation after reservation are not refunded. No attempt to infer a money cap or exact-once upstream billing; global monetary policy, distributed fairness/concurrency and paid speech assessment remain separate pending work.

Raw adapter constructors stay available for trusted injection in tests; user API requests cannot inject a provider. Extend existing raw adapter configuration with a pre-request hook and use the same2.5second provider signal around admission/fetch. Do not change model, prompt, output format, lesson/citation semantics, score or history ownership. Quota exhaustion returns a sanitized translated validation error when no authored answer applies, and must not masquerade as an irrelevant learner question or trip the provider-error circuit. Guard saved-document and lesson paths alike.

The local development launcher may probe/start a cached model only after explicit `TUTOR_PROVIDER=ollama`; mode selection must not be overwritten by the presence of unrelated credentials. No default autostart/download.

## Work and verification

- [x] RED actual Tutor capability with none mode plus remote credentials, default cached-model launcher, explicit local selection; RED missing shared selector/admission.
- [x] Add `apps/tutor/tutor-provider.ts`; adjust `providers.ts`, `document-provider.ts`, `app.ts`, localized validation mapping and `scripts/local-tutor.mjs`; add only off/zero examples in `.env.example` and Tutor Compose.
- [x] GREEN mode/default/config, no charge for curated/replayed/invalid/pre-aborted work, shared lesson/document ceiling, independent factories/restart/lowered caps, error/cancellation handling, no accidental local/network start.
- [x] Native guarded disposable DB: real separate pools/concurrent cap, server UTC under forged Node clock, actual blocked admission cancellation, original OIDs retained and only generated DB dropped. Keep all existing QA off and untouched.
- [x] Full affected/source checks, types/build/Compose validation; preserve protected hashes/index, commit only owned paths and update evidence/root records. No live provider quality or whole-goal completion from mocked transport.

## Rulings and verification

Mode defects reproduced: none plus stale credentials advertised remote AI; absent mode rewrote itself to local with a cached-model fixture, while explicit local mode refused reuse. Initial tests10/9fail/1pass; the1pass was a malformed-config predicate accepting the generic missing-factory assertion, corrected to require real configuration-error prefixes. First implementation10/9pass/1fail exposed the genuine quota error masked as422; lesson and owned-document handlers now preserve the translated429and do not poison their provider circuit. Final focused10/10; complete source576/574pass/0fail/2existingnative-clock skips433857.9272ms, serial execution chosen for memory without weakening admission.

Native Tutor policy8/8plus actual locked admission cancellation for both methods; caption native13/13and its lock regression revalidated after tightening helper failure cleanup. Pending controllers are aborted before pools close and before restoring real fetch. No actual leaked provider call was observed or performed. Original database OIDs retained, each generated DB dropped. `.mjs` declaration added after an initial TS7016typecheck failure. Final typecheck0/build0(21.88s,1624.51kBchunk and existing notices); Compose parse/config0without running Docker services. See [runbook](../tutor-production-policy.md) and [evidence](../tutor-production-policy-evidence.json).
