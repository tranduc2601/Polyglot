---
status: historical-snapshot
owner: ai-tutor
snapshot_date: 2026-10-24
---

# Explicit Tutor activation and shared daily admission

Implemented 24/10/2026 following the production-first/minimize-AI direction. No provider was activated, credential created, model installed or paid request made by this work. This controls selection/admission for the existing lesson and owned-document adapters; it does not certify provider quality or complete the platform's release gates.

## Selection

`createTutorProvider` is the production assembly boundary. Unset `TUTOR_PROVIDER`, `none`, or `off` always means curriculum help only, including when old OpenAI credentials remain in the environment. A zero allowance also disables remote Tutor. Unknown selections or malformed enabled configuration fail startup with messages that contain no configured values.

| Variable | Default and meaning |
|---|---|
| `TUTOR_PROVIDER` | `none`; explicit `openai` or optional explicit `ollama` |
| `TUTOR_MAX_REMOTE_REQUESTS_PER_DAY` | `0`; positive integer required for remote Tutor |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Explicit server credential/model required when remote mode and positive allowance are selected |
| `TUTOR_OLLAMA_URL`, `TUTOR_OLLAMA_MODEL` | Optional explicit local/server-development provider configuration; no new installation or download |

Credentials alone no longer enable live AI. This is an intentional configuration change from the previous fall-through behavior: `TUTOR_PROVIDER=none` previously still chose the remote adapter if credentials existed. Both `.env.example` and the Tutor Compose service now default to none/zero. The development launcher also requires explicit `TUTOR_PROVIDER=ollama` before probing/reusing/starting a cached model; another provider's configuration cannot overwrite that choice. Production `scripts/service.ts` does not run this development helper. Learners do not need a model installed on their computers.

Raw constructors and `options.provider` remain available for trusted internal/test injection, not for HTTP clients. The normal service entrypoint uses the selector. Keys stay server-side; this adds no client configuration UI or secret persistence.

## What consumes admission

With enabled remote mode only, additive migration `tutor-007` creates `tutor_ai_daily_usage(day, requests)`. Each actual lesson/document network attempt reserves one unit immediately before fetch, using one atomic upsert and the database's UTC date. Separate pools/processes sharing this Tutor database share the ceiling, including after factory restart and a consistently deployed lowered limit. Rows older than 30 days are pruned. The table holds no user IDs, questions, resource text, answers or credentials.

Complete authored curriculum answers, accepted request-ID replays, invalid saved-document context and pre-aborted work do not reserve a remote unit. Document validation happens before the admission callback. Existing ownership, active-exam prohibition and accepted-history deduplication stay outside and before paid work. No admission check can authorize a lesson/resource or reveal exam hints.

The existing 2.5 second provider signal now starts before admission and is checked before and after the callback. An admission query may finish after cancellation because the database operation has its own timeout; the late result cannot start a provider call. This is not a2.5 second end-to-end HTTP SLO. Requests already admitted are conservatively retained after network errors, cancellation or uncertain outcomes; a provider may already have billed them. There is no automatic retry or refund.

Quota exhaustion preserves a sanitized `429 HELP_AI_LIMIT` through both lesson and owned-resource chat. The translated validation message says AI help is temporarily unavailable and directs the learner to existing lesson guidance. It does not label the learner's question irrelevant or increment the provider-failure circuit. Known curriculum explanations remain available while the allowance is exhausted. Exams remain forbidden regardless of provider/budget state.

## Limits of this control

This is a daily request ceiling, not a currency budget, distributed concurrency/fairness scheduler or exact-once upstream billing system. All replicas must use consistent limits; changing one process's environment does not hot-update others. Accepted history replay is tested, but unknown/in-flight multi-replica outcomes are not promised to incur exactly one upstream charge. Provider pricing/account financial ceilings, region/retention, real quality and load evidence remain prerequisites before activation.

Room ASR/translation has its own separate [caption controls](../audio/production-captions.md). Paid speech/pronunciation assessment is not counted by this Tutor lesson/document ceiling. Existing process-local scheduling and circuits remain separate from durable database admission. No score, progress, release, source audio or account entitlement changed.

## Remote answer validation

Both remote lesson and saved-document adapters now limit accepted response bodies to 64KiB with strict UTF8 decoding and the existing 2.5 second signal. Failed HTTP responses, oversized streams, cancellation and malformed JSON yield sanitized validation; unsuccessful streams are cancelled. No new retry or provider activation was added.

A response must be complete and error-free, with completed assistant messages. Only final-answer text is used when explicit final phases exist; otherwise completed unphased messages retain their order. Commentary and reasoning never become the learner answer. Tool output, incomplete messages and empty/oversized answers fail closed. Refusal cannot be combined with text to bypass validation; for saved documents it retains the existing unsupported-result behavior. Structured document answers still require fullySupported and valid source citations. These checks validate the transport envelope, not semantic correctness.

Unavailable remote lesson help now returns translated503HELP_AI_UNAVAILABLE instead of incorrectly blaming the learner's question with422HELP_CONTEXT_MISS. Three failed provider attempts open the existing process-local 30 second circuit; an open circuit is also unavailable when no authored answer exists. The existing local evidence-rejection/context-miss behavior is preserved. Complete curriculum remains usable,429 admission is preserved and does not poison that circuit, and exams still prohibit hints. Invalid responses are not published or saved to accepted history; already reserved attempts remain charged conservatively. See [response integrity evidence](../../evidence/tutor-response-integrity-evidence.json) and [plan](../../archive/plans/2026-10-24-tutor-response-integrity.md).

## Verification

Maintained regressions are `tests/tutor-provider-policy.test.ts` and `tests/local-tutor-opt-in.test.ts`; `tests/native/tutor-provider-policy.mts` runs the policy tests against a guarded disposable native database and additionally observes real blocked upserts/cancellation for both lesson and document methods. Remote transport and local-model tag probes are mocked; no model/service is started by those fixtures. Tests preserve API behavior for curriculum, history replay, owned-resource scope, exhausted quota and exam prohibition.

The native helper first checks the owned cluster identity and a fresh generated database name, then verifies every prior database OID remains and drops only its generated database. Native cancellation helpers abort pending work and retain transport mocks until pools close even on assertion failure. Their cleanup behavior was tightened during this work; it is not a claim that a real provider call leaked.

The current manual checklist remains `<workspace-root>/polyglot-workspace/Polyglot-kiem-tra-thu-cong.txt`, with existing user results and credentials unchanged by this component. Hardware, human/provider quality, TURN, N05/P11/E and the overall goal remain open. See [plan](../../archive/plans/2026-10-24-tutor-production-policy.md) and [evidence](../../evidence/tutor-production-policy-evidence.json).

Policy-selection milestone (commit14aff8ef; before response-integrity changes):576 tests/574 pass/0 fail/2 existing native-clock skips,433857.9272ms; serialized test execution kept memory admission unchanged. Native Tutor policy 8/8 plus separate observed row-lock cancellations for both methods; caption 13/13 plus its lock check rerun after native-harness cleanup. All native disposable DBs dropped and original database OIDs retained. Types 0/build 0/21.88s,1624.51kB main chunk and existing chunk/callback notices. Local helper probes and remote transport were mocked, not actual provider/model acceptance. Initial none-mode capability and cached-model selection defects were reproduced before changes. Initial typecheck failed on the missing `.mjs` declaration and was corrected. One initial malformed-config test accepted the generic missing-factory assertion; its predicate was strengthened to require the actual configuration-error prefixes before final verification.

Response-integrity milestone:587 tests/585 pass/0 fail/2 existing native-clock skips,436028.3403ms; affected 29/29 plus unchanged load 2/2, native policy 8/8 plus both actual lock/cancel cases, types 0/build 0/23.00s. The first full run caught two local/injected-provider 422-to 503 regressions; both original assertions were retained and now pass. Strict decoding also has a strengthened malformed-byte fixture. All 89 protected user paths and the external checklist retain their hashes; real provider activation and quality remain unverified. Full receipts are in [the response-integrity evidence](../../evidence/tutor-response-integrity-evidence.json).
