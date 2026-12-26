---
status: active
owner: trust-safety
last_verified: 2026-12-19
---

# Writing and speaking feedback

The lesson now gives feedback after submitting writing, and the recorder offers
speech recognition after a second explicit consent. Learners choose free speech or
a sample before recording; the actual reference is visible beforehand and is saved
with the local clip. The mode preference is scoped to account and learning language. Account history and the daily
plan keep the evidence separate from placement scores and course completion.

## Writing

`POST /v1/work` keeps the original owned optimistic-revision and idempotent-command
protocol. `submit` computes `checks-v1` feedback inside the same Learning transaction.
Each result includes its input revision, SHA-256 of the exact text, server timestamp,
authored model/rubric and pronunciation coaching. Self-review retains that feedback;
editing a draft hides feedback for the previous text. Immutable feedback history
remains available at `GET /v1/work/:id/feedback` (latest 50, owner only).

Supported observations include task length and actual lesson terms, with English
word boundaries. Supported corrections include declarative present-tense subject/be
agreement, modern Mandarin negative 是/有 patterns, wrong target script and extreme
filler repetition. Quoted examples and English questions are excluded from the
declarative rule. A different valid response is not graded by model equality.
These checks do not certify overall grammar, meaning, CEFR/HSK or proficiency.
Unflagged work still gets the actual task model, criteria and focused next practice.

Daily suggestions query the latest immutable evaluation per owned current lesson
version. A new draft does not erase a previously observed weakness; a subsequently
submitted correction replaces it. Suggestions are limited to three works per course
and never award learning credit or speaking scores.

## Speaking

`POST /v1/tutor/speaking` accepts an owned request/clip ID, lesson version, published
speaking task, explicit consent, free/sample mode and PCM16 mono 16kHz WAV. The server
derives the sample from the published task; callers cannot provide a grading key.
Free responses get a transcript and supported text-based coaching. Sample mode
compares recognized units in order with the actual selected sample and shows missing
and extra units. These counts describe recognition, not phoneme accuracy. The UI asks
the learner to check recognition against playback before using its feedback.

Whisper-base int8 performs actual local inference through sherpa-onnx 1.13.8; Silero
VAD rejects absent speech, and pinned OpenCC converts traditional ASR output to
simplified Chinese. Dependencies: numpy 2.2.6, opencc-python-reimplemented 0.1.7.
Asset sizes/checksums are pinned in `scripts/prepare-speech.py` and checked again at
provider startup. [Whisper](https://github.com/openai/whisper),
[converted models](https://k2-fsa.github.io/sherpa/onnx/pretrained_models/whisper/index.html),
[Silero](https://github.com/snakers4/silero-vad),
[OpenCC](https://github.com/yichen0831/opencc-python). License copies are in
`docs/licenses/speech` (MIT/MIT/Apache-2.0).

Audio stays in the browser until separate upload consent. A selected segment is at
most 30 seconds/960,044 WAV bytes. Longer existing recordings retain their three-minute
local limit and can be analysed one segment at a time. The subprocess reads a bounded
stdin pipe, makes no network request and writes no audio file. Tutor saves only the
transcript, response and input hash, retaining the latest 100 records per account.
History returns at most 50 owned records, globally or within one lesson/version/task.
Only the learner's explicit button copies recognized text into editable speaking notes.

Per Tutor process: one inference at a time, four waiting jobs, one pending job per
account, 18-second total request budget. A server-minute database bucket permits ten
new analyses; completed identical retries bypass the quota and return the saved result.
Expired rate buckets are indexed and cleaned even after failed recognition. Gateway
propagates client cancellation and allows a 30-second upstream budget; native worker
cancellation stops the owned subprocess. Exam policy is checked before and after
recognition and before returning owned replay/history. This is local single-process
admission evidence, not a production multi-replica capacity certification.

## Run in Antigravity PowerShell

From `<repo-root>`:

```powershell
npm run speech:prepare
npm run dev
```

The existing project has its local Python and pinned assets prepared. An offline
integrity check is `npm run speech:prepare -- --offline`. For another machine,
provide `SPEECH_PYTHON` as an absolute Python executable with the pinned dependencies,
or prepare the existing audio Python runtime first. Startup never downloads a model;
`npm run dev` enables local speech only when the prepared cache/runtime exists.
`SPEECH_LOCAL=0` disables it; the recorder and playback still work.

## Verification and limits

Source RED→GREEN covers submission feedback, exact replay, private revision history,
self-review preservation, concrete EN/ZH errors, vocabulary observations and daily
suggestions surviving a new draft. Speech tests cover consent, task/version validation,
exam refusal, owned replay/history, bounded admission/rate quota and expiry on failures.

Final source 141/141/typecheck passed; native browser 3/3 24.4s, nine prior core
flows 9/9 56.2s and isolated UI33/33 51.3s passed. Native PostgreSQL/Identity/Gateway
HTTP checks observed three identical concurrent
submissions returning one saved result, competing edits 200/409, private history and
real local speech inference/replay. Native browser checks cover EN/ZH writing,
correction/history/next suggestions, separate media/upload consent, actual MediaRecorder
capture of a known Mandarin WAV, native ASR, transcript reuse, reload, account change
and mobile layout. The isolated UI suite checks draft, microphone/storage failures and
malformed speech-history recovery independently.

Two actual published TTS WAVs passed the local adapter in about 1.48–1.50 seconds;
silence, invalid/overlong/clipped audio and cancellation were rejected. Six preliminary
TTS probes included English recognition errors on “Hello” and a proper name. This is
not a human microphone benchmark, calibrated phoneme/intonation grading, or professional
curriculum certification. No paid provider was called and no fabricated score was added.
