---
status: active
owner: audio-speech
last_verified: 2026-12-19
---

# Optional server-side captions and translation

Implemented 24/10/2026 for the production-first/minimize-AI direction. This adds optional adapters and durable admission controls, not an activated paid integration or production acceptance. Room captions no longer start from `SPEECH_LOCAL`, Tutor API credentials or `TUTOR_PROVIDER=ollama`. No learner needs to install a model. Lesson speaking and room caption processing are separate dependencies.

## Activation and ownership

Both adapters default to off. Explicit selection, a supported model, a server-held credential and a positive daily allowance are required independently for each adapter. Provider selection supports `off` and `openai`; malformed selection/limits or incomplete enabled configuration fail startup without printing values. Zero allowance disables the adapter without making an external request or adding its usage table. No factory automatically buys service, downloads models, chooses a model or supplies credentials.

| Server variable | Meaning/default |
|---|---|
| `CAPTION_SPEECH_PROVIDER` | `off`; explicit `openai` enables configuration checking |
| `CAPTION_SPEECH_MODEL` | Required when enabled; no default |
| `CAPTION_SPEECH_API_KEY` | Required server secret; never put in browser/TXT/Git |
| `CAPTION_SPEECH_MAX_SECONDS_PER_DAY` | `0`; global daily admission ceiling, each segment rounded up |
| `CAPTION_TRANSLATION_PROVIDER` | `off`; explicit `openai` enables configuration checking |
| `CAPTION_TRANSLATION_MODEL` | Required when enabled; must support the structured-output contract |
| `CAPTION_TRANSLATION_API_KEY` | Separate explicit server secret; Tutor credentials do not activate it |
| `CAPTION_TRANSLATION_MAX_REQUESTS_PER_DAY` | `0`; global daily translation-call ceiling |

The tested speech request shape uses the singular ISO language field and JSON response. Supported configured speech model IDs are `whisper-1`, `gpt-4o-transcribe`, `gpt-4o-mini-transcribe`, and `gpt-4o-mini-transcribe-2025-12-15`. This is protocol compatibility, not a model-quality/price recommendation. Other transcription models with different contracts are rejected until their protocol is implemented and tested. Current official [transcription reference](https://developers.openai.com/api/reference/resources/audio/subresources/transcriptions/methods/create) documents the file/model/language/format fields; [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) documents strict schemas, refusals and incomplete output. Sources checked 24/10/2026.

`.env.example` and the Tutor container environment show empty/off configuration only. Production secrets and actual budgets must be set by operations outside source. No real environment file was changed. Existing local provider functions are retained for explicit test/development injection; `scripts/service.ts` does not auto-launch the development model helper.

## What is admitted

The existing room API still checks authenticated active practice membership and the speaker's session consent epoch before/after processing. ASR only receives validated mono PCM16/16kHz WAV segments,0.5–6 seconds, and an explicitly supported language. It sends the actual multipart WAV file to a fixed HTTPS endpoint, never a client-supplied URL. Empty recognized speech is unassessed/uncertain, not a pronunciation score or a fabricated caption. The adapter holds no audio file or transcript history.

Translation receives at most 2000 characters of a recognized, authorized caption plus its source/target languages. Source and target matching returns the source without a provider call. Existing caption/target cache and pending-request dedupe remain scoped to the room/session, not the pair of learners or a shared public cache. The remote request disables response storage, requests a strict JSON translation object and limits output to 512 tokens. This request option is not a guarantee about all provider retention policies; region/retention/consent requirements still need verification before activation.

Each request has a 5-second provider budget including database admission, no automatic retry, no tools, no conversation continuation and no automatic provider escalation. Database operations have their own timeout and may finish after cancellation; a second signal check prevents an external call after that wait, so 5 seconds is not a claimed complete HTTP response SLO. A response body is read with a24,000 byte ceiling; incomplete/refused/oversized/malformed/empty translation output or aborted work cannot become a caption. Three transport/response-reading failures open that adapter's process-local circuit for 30 seconds. Already admitted in-flight work may still finish; the circuit is not a distributed concurrency limit. Syntactically valid JSON failing the later translation-schema checks is rejected but does not increment this transport circuit.

## Shared daily admission

When either remote adapter is enabled, additive migration `tutor-006` creates only `tutor_caption_usage(feature, day, units)`. There are no user identifiers, chat text, audio or credentials in this table. PostgreSQL UTC time determines the day; a browser or Node wall-clock change cannot grant a new native-database day. One atomic upsert admits units only if the resulting daily total remains within the configured ceiling. Independent processes/pools using the same Tutor database share that total, including after factory restart, model change or a lowered limit. Rows older than 30 days are pruned during admission.

Speech reserves `ceil(durationSeconds)` before sending its file; translation reserves one call. Invalid inputs, disabled adapters, same-language display, cache hits and rejected over-budget work do not consume provider units. Once reserved, a failed/aborted/crashed request is not refunded: it may already have been billed upstream. This deliberately favors a conservative ceiling over automatically retrying unknown outcomes. Database admission failure prevents the external call. Limits must be consistent across replicas; this patch is not a central configuration service.

These are daily request/audio-unit ceilings, **not a dollar budget**. Translation input size/output tokens are bounded, but actual monetary limits, prices and provider billing need separate deployment configuration and verification. The implementation does not claim an exact-once upstream charge. Nor does it make existing process-local room maps, fairness queues, per-account minute quotas, circuit state or cancellation into shared replica state. Keep sticky ownership or implement shared ephemeral state/consent propagation before distributing an active room across replicas.

The room API preserves sanitized `429 CAPTIONS_RATE_LIMIT` when a shared daily ceiling is reached. Its already-produced source captions remain readable and cached translations remain reusable. Network/provider faults remain unavailable responses; no provider failure changes learning grades, progress, matchmaking strikes or a peer's room rights. Chat/WebRTC remain separate from these adapters. Skip/End/revoke/session-epoch checks still discard late results.

## Verification and remaining gates

The maintained `tests/caption-providers.test.ts` runs against an embedded test database by default and a strictly guarded disposable native database through `tests/native/caption-providers.mts`. It checks explicit activation, request payloads, actual WAV/FormData bytes, bounded/refused/incomplete output, input/abort behavior, shared concurrency/restart/lowered limits, rounded audio admission, server-day retention and circuit recovery. The assembled Tutor room API is exercised for consent → recognized caption → translation → cache reuse → exhausted speech/translation allowance without extra external calls. External transport is mocked; this does not prove actual provider access, latency, pronunciation/recognition quality or human acceptance.

P09/P10 hardware, human CC quality, TURN/cross-network, provider/region/retention and financial-budget choices, shared room state and final N05/P11/E gates remain open. Published sample TTS voice acceptance is a different gate and is not reopened by this change.

Current receipt: [production-caption-provider-evidence.json](../../../.history/evidence/production-caption-provider-evidence.json). Final source 566/564 pass/0 fail/2 existing native-clock skips; native caption 13/13 plus observed row-lock/cancellation, final typecheck 0/build 0. QA was restored from verified stopped processes using the same cluster/accounts; all 69 table projections across 8 databases matched before/after startup. The two QA applications run with AI off. Current human checklist and exact backup are in `<workspace-root>/polyglot-workspace`, outside the implementation repository, with original credentials/results preserved.
