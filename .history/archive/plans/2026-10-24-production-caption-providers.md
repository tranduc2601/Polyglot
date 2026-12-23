# Production caption providers implementation plan

> Execute inline using executing-plans; autonomous reversible work is already authorized. No extra agents or early P11 review.

Goal: add optional server-side ASR and translation adapters with explicit activation and a durable shared daily admission cap, without requiring an installed model on the learner's or developer's computer.

Spec: `2026-10-24-production-ai-boundaries.md`; current P10 consent/session/caption contracts remain binding. Existing room state is still single-process and needs sticky ownership/shared state before multiple replicas; this change must not pretend otherwise.

## Decisions and constraints

- Use the existing SpeechProvider/CaptionTranslator interfaces and native fetch/FormData, no dependencies or new services. Support an optional OpenAI adapter without making it the selected or paid production provider. No live external request, key creation, install/download, production deployment, QA restart or original grade change.
- New server variables separately select speech/translation, model, key and positive daily units. Default provider `off`, daily budget0. Unrelated Tutor credentials/local-model environment must never activate caption processing. Existing local factories remain available only for explicit development/test injection; speaking is separate and must not break.
- Enabled remote config must be complete; unknown/invalid configuration fails without leaking values. Reuse one bounded output reader and a fixed HTTPS endpoint per adapter. Translation uses strict JSON schema, store false and512max output tokens; incomplete/refused/malformed/oversized/aborted outputs never become captions. ASR uses an actual PCM WAV multipart file and explicitly configured model/language; it is not pronunciation grading.
- Validate PCM length/header and source/target/text before admission. Same-language translation uses source text without spending units. Do not add automatic repair/retry calls.
- Add conditional migration tutor-006 only when a remote caption adapter is enabled. Store feature, server UTC date and used units only; no user/audio/text. Atomic PostgreSQL upsert admits at most the configured daily units across independent processes sharing this Tutor DB. Speech reserves ceil(audio seconds), translation reserves one call. Consume before fetch; failures/aborts/crashes are not refunded because provider billing may already have happened. Prune aggregate rows older than30days. This is a request/audio ceiling, not a dollar budget; deployments must keep limits consistent and set actual monetary provider caps separately.
- Existing membership/consent/epoch/revoke/Skip/End checks, one-process queues, dedupe/cache and source-only fallback remain. Adapters never fabricate missing conversation or infer language outside explicit preferences.
- Preserve all dirty/untracked user frontend files. User checklists/setup scripts/backups now belong under `D:/Desktop/t-i-2/polyglot-workspace`; do not generate another Desktop copy.

## Task1 — adapters, admission and assembly

- [x] Write RED tests in `tests/caption-providers.test.ts`: default/zero off; unrelated AI credentials do not enable; strict config; real multipart and structured translation payload; privacy/output limits; source-only no charge; incomplete/refusal/oversize/abort/failure; independent factories share an atomic cap and preserve usage on restart. Existing room API integration must see configured providers.
- [x] Add `apps/tutor/caption-providers.ts`; reuse the existing WAV validator in `room-captions.ts` with returned duration, and wire factory in `apps/tutor/app.ts` independently of the lesson-speaking provider. Explicit caption-provider injection remains possible in QA.
- [x] Add empty/off server variables to `.env.example` and Tutor Compose only; do not change real env/config or locked audio producers.
- [x] Run new and affected Tutor/CC/speaking/assistant tests, typecheck and build. Keep real failed logs. Record external transport as mocked, never live provider quality.

## Task2 — native PostgreSQL, evidence and handoff

- [x] Use a new guarded disposable database on the existing owned native cluster, never a user/QA schema. Two separate pools/factories concurrently reserve and must admit exactly the cap; persistence, server-clock/day and cleanup checks must pass. Verify original database OIDs and cluster identity, drop only the generated disposable database.
- [x] Check protected hashes and selective Git index; update product/root ledgers and queue with actual evidence. No activation or production acceptance from contract tests. Remote live credentials, provider data handling/human CC quality, multi-replica room state, dollar budget, P09/P10 hardware/TURN and final gates remain explicit.

Official protocol sources (checked24/10/2026): [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [audio transcription reference](https://developers.openai.com/api/reference/resources/audio/subresources/transcriptions/methods/create). Model and pricing are deliberately not selected here.

## Rulings and evidence

Transport failures now have a per-adapter/process3failure/30second circuit; this is separate from the durable daily admission total. A native row-lock check proves cancelled work cannot call the provider when its admission query finally returns; a reserved unit is conservatively retained. The room API preserves sanitized429for budget exhaustion instead of masking it as503. Initial room fixture assumed a nested caption DTO and failed; corrected to the actual response, then reproduced the genuine503/429 mismatch before fixing it. All failed receipts remain under `.data/production-cc-20261024`.

Unexpected runtime recovery was necessary: fresh native probes showed old PG/P09/P10 processes missing and no listeners. Ruling: reuse the verified existing PG18 cluster/systemID7693119617659604532; automatic WAL recovery, no init/reset, model restart or stopping foreign processes. After recovery, compare all rows in8databases/69tables before/after starting both QA services with every AI adapter explicitly off. Hashes match. This supersedes the plan's original no-QA-restart assumption because no service was left running to preserve. New manual state/checklist and its backup stay under `polyglot-workspace`; the first probe used a stale Desktop path and failed without a write, then used the already-existing authoritative workspace copy and preserved its complete bytes.

Final product source566tests/564pass/0fail/2existingnative-clock skips,233544.3936ms. Native caption regression13/13pass/0skip plus a real lock-wait/cancellation check, original database OIDs retained, disposable database dropped. This is not the separate checkpoint-clock regression and does not clear its skipped cases by implication. Final types/build and selective-commit receipt are linked in [production-caption-provider-evidence.json](../production-caption-provider-evidence.json).
