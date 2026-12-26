---
status: historical-snapshot
owner: audio-speech
snapshot_date: 2026-10-24
---

# Server recognition for saved speaking recordings

The actual saved-speaking recorder can now use an explicitly configured server transcription provider. It does not require a model on the learner's computer. Default remains off; no paid provider, real key, model installation, live transcription or release acceptance was enabled by this work.

## Selection

| Setting | Default / purpose |
|---|---|
| SPEAKING_PROVIDER | off; explicit openai or optional local |
| SPEAKING_API_KEY | Separate server credential; never inherited from Tutor/captions/pronunciation |
| SPEAKING_MODEL | Explicit supported transcription model, no default |
| SPEAKING_MAX_SECONDS_PER_DAY | 0; positive integer required for remote recognition |
| SPEECH_PYTHON | Optional existing worker for explicit local development mode |

Unset/off ignores SPEECH_LOCAL, old credentials and cached models. The dev launcher no longer silently selects cached speech models. Explicit local mode only checks the existing configured worker/assets; it does not install or download anything. Missing assets mean unavailable. The actual service assembly uses this selector; trusted internal test injection/raw helpers are separate from HTTP configuration.

The remote compatibility set is the same four IDs already supported by caption transcription: whisper-1, gpt-4o-transcribe, gpt-4o-mini-transcribe, gpt-4o-mini-transcribe-2025-12-15. No model was selected or recommended by default. The [official transcription reference](https://developers.openai.com/api/reference/resources/audio/subresources/transcriptions/methods/create) was fetched 24/10/2026 to verify multipart file/model/language, JSON response and text. No SDK/dependency was added.

## User flow and consent

Record, keep locally, play and download work independently. Analysis is a separate explicit action; saved clips are not uploaded automatically. The existing checkbox names OpenAI when the actual configured processor is remote, in Vietnamese, English and Chinese. It authorizes account storage of recognized text/feedback and does not promise that an external provider erases audio.

Capabilities expose recognitionAvailable and recognitionProvider, never credentials/model configuration. A new remote request requires consent:true and processor:openai. The client binds the processor it displayed into the command. A changed/missing/mismatched remote processor receives SPEECH_PROCESSOR_CHANGED409before inference or audio reservation; reopen the lesson and confirm again. Processor changes clear the prior checkbox and pending command and cancel old work. Deploy this client before activating remote processing.

The processor field is optional for old local requests; absent-field hashes remain unchanged. Accepted owned replay remains free without another upstream call, including when a provider is later disabled. A new cloud request cannot reuse local-only consent. Existing pinned lesson/task/version, authorization, active-exam and post-inference exam checks remain. No confirmation can authorize another learner's task or grant exam hints.

## Processing and feedback

Only English/Chinese task languages are enabled. The same canonical PCM16mono16k validator accepts 0.5–30 second segments; a longer local clip uses the existing explicit segment selector. The server sends only the chosen audio, model and source language to transcription, not lesson answers or a prompt. The result is normalized to transcript/engine/validated duration; unrelated returned fields such as score are ignored.

Recognition is not an acoustic pronunciation score. The existing authored/rule-based feedback and source-sample comparison run on recognized text. The learner can check the transcript and practise the authored sound guides; no grade/completion/streak/ranking is invented from ASR. General unavailable/quota messages describe speaking feedback, not a certified score or loss of the local recording.

Successful recognized text/feedback remains in the existing owned tutor_speaking history (up to 100 records/account). Raw WAV is not stored there. Source task scope, history access and cleanup remain unchanged. Local clip storage/consent is still separate. Actual external retention, account policy, region availability, price limits and representative quality need review before activation.

## Cost and resource controls

Conditional additive Tutor 009 creates tutor_speaking_usage(day,seconds) only when remote mode is fully enabled. Store UTC aggregates only, retaining 30 days. Atomic admission reserves ceil(validated audio seconds) immediately before fetch; even a first clip larger than the entire daily cap is refused. Factories, restarts and consistently configured replicas use the same DB ceiling. Native tests additionally use distinct pools/backend PIDs.

Invalid/pre-aborted clips, mismatched processor, denied task/exam, disabled processing and accepted replay make no paid call. An uncertain reservation is retained; abort cannot prove the provider did no work. Quota returns429SPEECH_LIMITwithout poisoning the process-local 3 failure/30 second circuit. Empty recognized speech remains422SPEECH_UNCERTAIN; malformed/network/bounded-body failure is sanitized 503. No automatic retry is added.

The existing saved-speaking scheduler allows one active/queued operation per account in that process, global 1 worker/4 queued, and 10 new requests/account/minute using the server DB clock. Its 18 second request signal still includes queue/context; the remote adapter adds a12second provider signal. Accepted JSON is limited to 64KiB with strict UTF8. These are cancellation/resource boundaries, not a proven whole-request latency SLO. Monetary caps, distributed concurrency/fairness and exactly-once billing for unknown/in-flight outcomes remain open.

The small shared transcription helper extracts existing multipart construction, compatibility IDs and safe text normalization. Caption keeps its own 0.5–6 second validator,5 second signal,24KiB reader, separate budget/circuit and caption.wav filename. Tutor dialogue, captions, pronunciation and saved-speaking allowances are separate; this is not a single global currency budget.

## Verification scope

Source/native checks use mocked provider transport and synthetic WAV. Browser checks import the real recorder/feedback components, actual IndexedDB and actual PCM conversion in isolated Chrome contexts. A synthetic oscillator generates a valid WebM clip; device capture is forbidden, and API calls are intercepted. All three locales show remote consent, send nothing automatically, submit one processor-bound canonical clip only after confirmation, and preserve the original local clip. Changing processor clears consent. This is not microphone permission, live provider or human transcription-quality evidence.

Examples/Compose stay off/zero. Existing QA processes/configuration, accounts/grades, source audio, locked producers and user frontend edits were preserved. P09/P10physical checks, N05calibration, real ASR/CCquality, P11/E and the overall goal remain open. See [plan](../../archive/plans/2026-10-24-saved-speaking-production.md) and [evidence](../../evidence/saved-speaking-production-evidence.json).

Final verification:613 tests/611 pass/0 fail/2 existing checkpoint native-clock skips,572970.4525ms; native saved-speaking 12/12 plus actual lock cancellation and distinct pools (8 competing/cap3/admit3), caption native 13/13 plus lock cancellation. Real-component browser 3 locale full-recorder cases plus processor-reset case passed with synthetic oscillator audio, actual IndexedDB/PCM conversion and intercepted API; no microphone or real model/provider quality proof. Types 0/build 0/36.26s/1626.34kB chunk with existing chunk/callback notices. Compose config 0 without Docker/image start. All 89 protected paths and external checklist retained hashes; no original QA migration/restart or paid activation.
