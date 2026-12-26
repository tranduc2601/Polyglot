# P10 session layout, privacy and captions

User instruction: two equal video panels (remote left, self right), accessible icon controls, separate chat below; Skip/End clears both parties' session text; live CC with optional translation under each speaker; repair wrapping and verify Vietnamese learning availability.

Implementation is authorized by the user's current request and standing autonomous-work instruction. Existing physical-device acceptance and release gates remain open.

1. Keep capture and recording consent ownership unchanged. Expand the active room, keep the two video columns, and separate chat. Abort stale message requests and clear draft/IME when leaving or changing room.
2. Serialize practice closure, purge message text, retain only bounded recent timestamps needed for rate limits. Skip creates a fresh match identity, reuses language and anti-abuse policy; duplicate Skip cannot enqueue twice. Ranked matches retain their existing rules.
3. CC uses only an explicitly consented existing local microphone stream. Four-second PCM segments, no audio files or transcript history, bounded single in-flight upload with overload reported. CC and speech-sharing consent default off and reset each session. Revoke/disable/leave stops the audio processor without stopping capture-owned tracks.
4. Tutor checks current practice membership before and after speech/translation. Ephemeral bounded caption state, consent epochs and sequence checks prevent stale jobs republishing. Translation references actual recognized text, with no curriculum fallback. Unavailable models produce an honest unavailable state. Caption routes have bounded queues, payloads, deadlines and rate limits. Single-process ephemeral state requires sticky routing or a shared ephemeral store before multiple Tutor replicas.
5. Keep source text and optional translation beneath the correct speaker's video. Distinguish silence, working, overload and unavailable states. Translation quality and recognition remain fallible; do not call deterministic fixtures human audio acceptance.
6. Scoped wrapping fixes for intrinsic grid/fieldset widths, auto-height answer buttons, stable choice badges, inputs, card gaps. Test representative Basic/Cinematic/light/dark and narrow/desktop cases, then actual pages.

Validation: focused red/green session and layout tests; caption authorization/consent/race/resource bounds tests; actual installed local ASR and translation probe; two-browser room layout/message lifecycle and CC; typecheck/build/full relevant source suite. Preserve other frontend work, existing QA accounts, results and production audio. Record missing physical/NAT/quality checks in the external desktop TXT, not source code.
