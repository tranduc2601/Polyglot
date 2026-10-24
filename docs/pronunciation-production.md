# Optional production pronunciation assessment

This repairs the existing Azure REST pronunciation path; it does not activate a paid service or replace the separate saved-speaking recognition workflow. Learners do not need Ollama or a local model. Core study, authored pronunciation guidance, listening and local recording remain independent. Human calibration, provider quality and the release gates remain open.

## Activation and rollout

| Variable | Default / requirement |
|---|---|
| PRONUNCIATION_PROVIDER | off; explicit azure required |
| PRONUNCIATION_MAX_SECONDS_PER_DAY | 0; positive integer required |
| AZURE_SPEECH_KEY | Explicit server credential when enabled |
| AZURE_SPEECH_REGION | Explicit region used with the fixed Microsoft host suffix |

Leftover credentials alone do not enable the capability. Zero allowance disables it. Malformed enabled configuration fails startup without echoing values. Examples and Compose default off/zero; no actual env was changed. Trusted provider injection and the raw adapter are internal/test boundaries, not HTTP configuration.

Only enable after choosing a real provider account/region/retention policy, reviewing financial limits, checking output quality and deploying the client that sends consent:true. This adds a required consent field to the existing endpoint. The clean legacy client now sends it only through its existing checked-consent recording flow; markup and controls are preserved. Old clients missing that field are rejected. Nothing installs a model or registers a paid account.

## Audio and result boundaries

The shared canonical WAV validator accepts exactly the app's PCM16/mono/16k layout, not every possible WAV container. Pronunciation supports0.5–30seconds including the exact30second clip previously rejected by a44byte length error. Room captions retain their existing0.5–6second range and error code. Invalid base64, lengths, sample rate, channel format, data payload or unsupported locale fail before daily admission and transport.

The existing REST endpoint returns the overall score as NBest[0].PronScore, rather than the SDK-shaped nested field used by the old adapter. This was checked against [Microsoft's REST reference](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/rest-speech-to-text-short). Only Success with a finite score0–100 is accepted. Responses are limited to64KiB with strict UTF8/JSON and the existing3.5second provider signal. Refuse malformed results and non-array or overlarge Words, overlarge streams and cancelled work. There is no automatic retry; failed transport/result returns sanitized SPEECH_UNCERTAIN, not a fabricated score. Existing word metadata is bounded by the body/array limits, not independently certified phoneme feedback. requiresHumanCalibration remains true.

## Admission and privacy

Conditional additive migration tutor-008 creates tutor_pronunciation_usage(day,seconds) only for an explicitly enabled provider. Store only aggregate UTC days and seconds, pruning rows older than30days. One atomic upsert reserves ceil(actual validated duration) immediately before fetch. A clip larger than the entire allowance cannot create an initial over-budget row. Independent pools/factory restart and consistently deployed lower limits use the same database ceiling. Replicas must agree on configuration.

Pre-aborted/invalid work, disabled capability and denied exam/lesson access send no audio. An uncertain reserved request is not refunded: cancellation cannot prove the provider did no work. SPEECH_LIMIT429survives through the API and does not poison the process-local3failure/30second circuit. This is an audio admission limit, not a currency budget, global concurrency limit, per-user daily entitlement or exactly-once billing guarantee. Repeating the same clip can consume another unit; this endpoint has no accepted-result replay cache.

The existing account scheduler now covers authorization, exam/context checks and inference. Pronunciation shares the existing server-owned20requests/minute help bucket and one pending request per account in that process. Client disconnect propagates cancellation. Exam policy is checked again before publication; a provider reply arriving after an exam starts is not revealed. No raw recording, accepted tutor history, speaking transcript history, lesson completion or grade is written by this route. Actual provider retention is an external policy decision, not a promise that the provider erases audio.

## Verification and remaining gates

Regression coverage includes credential-only activation, consent/ownership/exam/rate policy, canonical boundaries, the actual REST score shape, malformed/oversized output, shared ceil-second admission, first-clip overflow, conservative reservations, UTC retention, cancellation and circuit behavior. The native harness uses a generated database in the verified owned cluster, checks original database OIDs, observes an actual blocked admission query, and drops only its own database. Each run has its own ignored evidence directory, so older receipts are preserved.

Provider transport and waveform fixtures are synthetic. These do not validate microphone hardware, live Azure access, model quality, pronunciation fairness or N05calibration. No original QA account/grade/environment/model/audio was reset. See [plan](plans/2026-10-24-pronunciation-production.md) and [evidence](pronunciation-production-evidence.json). P09/P10/P11/E and the overall platform goal remain open.

Final verification after the last parser guard:601tests/599pass/0fail/2existing checkpoint native-clock skips,497155.383ms; focused14/14, native pronunciation14/14plus actual row-lock cancellation and two independent backend pools (8competing/3admitted/cap3), caption native13/13plus its lock cancellation. Types0/build0/26.50s, 1625.38kBmain chunk and existing chunk/callback notices. Compose config0without starting Docker/building an image. All89protected paths and external checklist retain hashes; original DB OIDs retained/generated DBs dropped. No live provider/hardware quality acceptance, new paid activation or release completion.
