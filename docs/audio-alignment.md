# Audio synchronization investigation

Task 5 is in progress. The playback component and integrity checks work with
native timing fixtures. The 3,267 published lesson WAVs have not yet been replaced
or given alignment metadata; full catalog alignment and a materially better
Mandarin voice remain acceptance gates. This document is technical evidence,
not a claim that U4/U8 are complete.

## Longest Mandarin candidate and complete English reuse verified (2026-10-12)

The actual catalog importer now verifies all 1,420 current English inputs,
including source text, expected fingerprint, model identity, PCM header/hash and
native duration evidence. This fresh audit passes in 150.328 seconds without
generation. Evidence: `.data/task5-probes/qwen-english-reuse-audit.json`.

The largest Mandarin source, `zh-9-06`, has 1,282 characters and 1,160 spoken
units. Its one guarded Qwen pilot completes all 16 fragments in 1,359.703 seconds;
actual neural generation totals 1,273.676 seconds. Native MFA aligns the 16 real
WAVs in about 45 seconds. The measured composite is 271.76 seconds and
13,044,524 bytes, with 171,464 bytes of metadata, below the existing 20 MiB WAV
and 1 MiB metadata limits. Peak reserved GPU memory is 3,229,614,080 bytes.
WAV SHA-256: `f3909adf75af8937c07a1083e5e10d084405de3a40d5158af13bea74038cca8a`.
All 1,160 source units remain bound to actual native acoustic intervals and the
original source hash. `--verify-only` reconstructs and validates the complete
asset in 4.219 seconds without model inference.

Two real 320/375px lesson playback cases pass in 28.9 seconds after extending the
maintained browser check to seek on both sides of every measured chunk join.
This covers all 15 joins, the original `75%` token, first/middle/last words,
visible current text, speed, pause and replay. The actual 320px screenshot shows
`75%` highlighted in the unchanged lesson text and the playback controls visible.
Typecheck passes. Retained evidence is under
`.data/task5-probes/qwen-longest-native` with result, verification and browser
logs beside it. The owned producer is terminal exit 0; no Qwen producer remains
live. The published audio manifest is unchanged.

These results validate the largest-input resource and synchronization case for
the Serena candidate. They do not establish naturalness or pronunciation
fidelity. A/B remain rejected, E/F feedback remains pending, and a complete
new-voice mixed-language case, full candidate catalog, publication/build and
final whole-goal integration/review are still required.

## Complete staged-catalog command and real two-course proof (2026-10-12)

`scripts/prepare-qwen-audio.py` now orchestrates exact-source planning, persisted
Qwen PCM, native English reuse, bounded MFA batches, measured composition and
split timing metadata. The final manifest is written only after every input is
covered in order and all output WAV/metadata hashes and byte budgets pass.
Failed preparation preserves the previous manifest. Public output directories
are rejected: this command stages a candidate before the separate release gate.

The planner keeps punctuation-only gaps in original UTF-16 offsets without
inventing speech or silence. Existing contextual phrases remain intact, and the
special `反诘` dictionary is restricted to the exact authored vocabulary ID and
source. Cached acoustic intervals must match actual raw MFA data, current model,
dictionary and mapper/worker hashes. `--verify-only` reconstructs the measured
Chinese PCM and timings from validated chunks and checks the copied English
asset against its verified source. It does not start speech or acoustic workers.

Run from the repository root, using the existing isolated environments and
verified model/dictionary caches described above:

```powershell
& ./.data/tools/audio-python/python.exe -X utf8 scripts/prepare-qwen-audio.py --config scripts/audio/qwen-catalog.config.example.json --input scripts/audio-input.json --output .data/qwen-catalog
& ./.data/tools/audio-python/python.exe -X utf8 scripts/prepare-qwen-audio.py --config scripts/audio/qwen-catalog.config.example.json --input scripts/audio-input.json --output .data/qwen-catalog --verify-only
```

These are the full-catalog commands; the full producer has not run and the
voice-quality gate remains pending. The example selects Serena for technical staging and
does not record listening acceptance. Environment paths can be adjusted in the
config file. The existing derived dictionaries and isolated environments are
required; this command does not install or download them.

A controlled two-source pilot completes on actual `en-c2-01` and `zh-1-01` in
297.781 seconds. English reuses the exact previously verified 245.3997-second
WAV and 596 timed units. Mandarin produces two real Qwen fragments, receives
native MFA timings for all 84 units, and composes 44.56 seconds of measured PCM.
The pilot's `--verify-only` passes in 2.063 seconds; cache reconstruction passes
in 1.922 seconds without another model run. Four real 320/375px English/Chinese
lesson playback checks pass in 18.2 seconds, including seek, speed, pause/replay,
the current text highlight and the unchanged released lesson API source.

The initial browser attempt found the owned QA stack stopped (`ECONNREFUSED`),
before any page interaction. The existing owned PostgreSQL cluster and QA
services were resumed with their original databases; the learner runtime and
data were untouched. Earlier interrupted pilot handles were confirmed absent
along with their processes before a single controlled resume. The completed
producer and browser sessions are terminal. The public manifest is unchanged.

Planning all 3,267 current inputs passes exact source/unit/context and lexicon
coverage: 1,847 Mandarin sources yield 2,817 bounded Qwen fragments; all 1,420
English source cache triplets are present at the expected fingerprints. This
is planning/cache-presence coverage, not synthesis or voice-quality approval for
the full catalog. Maintained regressions pass: catalog 4/4, preparation 20/20,
Qwen 5/5, native acoustic worker 4/4, source mapping 14/14 and conversion 8/8.
Evidence is retained under `.data/task5-probes/qwen-catalog-native` and adjacent
logs. Voice listening, broader/longest-source quality and resource verification,
one complete candidate producer, publication and final integration/review remain
required. Task 5 is partial; the full goal remains active.

## Maintained isolated Qwen and native acoustic adapters (2026-10-11)

The larger Qwen candidate now has a maintained offline PCM worker,
`scripts/audio/qwen_worker.py`, and `QwenTtsWorker` uses the standard preparation
process transport. It runs in the existing isolated Qwen Python environment,
checks all 13 pinned model files, and requires the measured runtime versions.
The model is Qwen3-TTS-12Hz-1.7B-CustomVoice revision
`0c0e3051f131929182e2c023b9537f8b1c68adfe` (Apache-2.0). NF4 uses the measured
234 quantized layers, retained output heads, a 240-second request deadline,
bounded codec generation and GPU memory fraction; no CPU fallback or foreign
model unloading. Provider evidence binds original and spoken text, instruction,
speaker, model inventory, actual PCM hash/frames and native codec frame count.
The parent verifies this evidence before promoting the WAV. Word timing is
explicitly unavailable from Qwen and listening acceptance remains false.

`scripts/audio/mfa_worker.py` runs the pinned native MFA 3.4.2 environment on
batches of at most 64 bounded fragments. It checks dictionary/model hashes,
exact input WAV bytes, transcript labels and lexical coverage, creates a fresh
native workspace and converts actual raw MFA JSON into source/WAV-bound timings.
Both word and phone guards remain active; input/model/dictionary changes fail.
Acoustic-source parsing now imports without RapidFuzz; only native English
phoneme matching loads that dependency. A reproduced isolated-environment
failure and a missing-dependency regression failed before that fix.

Native verification through the maintained provider produced three exact
curriculum excerpts: four tones (`妈、麻、马、骂，声音一样吗？`), ideographic zero
(`材料三是林先生一九八〇年的回忆稿。`) and contextual rereading
(`在家重读了文章`). Their PCM durations are 4.96, 3.12 and 1.92 seconds;
generation takes 25.410, 14.968 and 9.713 seconds. Peak reserved GPU memory is
2,147,483,648 bytes. A fresh final native MFA run passes all 32 source units
in 40.625 seconds and its raw results reconstruct identical verified timings.
Provider native session 95057 and final MFA session 98531 are terminal exit 0;
retained evidence is `.data/task5-probes/qwen-provider-native/verified.json`.

Qwen regressions pass 5/5; acoustic-worker regressions 4/4; preparation 19/19,
mapping 14/14 and acoustic conversion 8/8 pass. The default standard native
CLI also passes actual 84-unit preflight after the transport change. These
checks prove the adapters and hash/timing binding. They do not certify natural
speech, actual pronunciation fidelity or full-catalog quality. A/B remain
rejected, E/F listening is pending, public audio is unchanged, and the full
Qwen/acoustic catalog orchestrator, accepted-voice resource/quality gate,
publication and final whole-goal integration/review remain outstanding.

## Standard preparation now resumes bounded source chunks (2026-10-11)

`prepare-audio.py --aligned` now uses the same bounded source planner in its
preflight and generation paths. Long Mandarin and mixed-language samples retain
each completed chunk under an output-scoped cache. Cache identity includes exact
source, voice settings, model archive, context lexicon and generator/timing code;
reuse validates the actual WAV and native duration evidence. Truncated PCM,
changed durations or changed voice settings regenerate the affected chunks.
An interruption leaves the previous output WAV intact. Composition verifies the
whole source and measured frame trace before promoting the completed output.
Existing contextual pronunciation phrases remain within one chunk; a phrase
larger than the budget fails explicitly. English-only preparation keeps its
existing source and asset fingerprint policy.

Two new behavioral regressions failed before implementation; preparation now
passes 19/19, mapping 14/14 and acoustic conversion 8/8. Planning all 3,267 current
inputs preserves their text and source units, including all five authored
context-phrase occurrences: 1,420 English and 1,847 Mandarin, with 222 Mandarin
inputs split into multiple parts. This is planning coverage, not synthesis or
voice-quality approval for the whole catalog.

A real offline CLI run on the complete `zh-1-01` source produced 84 native timed
units and 22.4916 seconds of PCM: initial preparation 46.265 seconds,
`--verify-only` 0.610 seconds, reconstruction from retained chunks 3.984 seconds.
The reconstructed asset metadata and WAV are identical (WAV SHA-256
`37f2a40eaeada80443844321de6a1be1b56d96a7b920a0754521a3e8eae65aea`).
Two real 320/375px playback cases pass in 9.4 seconds using this CLI output and
the actual released lesson API. Native evidence is retained in
`.data/task5-probes/production-chunks-native/report.json`; browser and regression
logs are beside it. All jobs terminated successfully. The published manifest is
unchanged. This validates preparation and timing on the original voice;
rejected A/B voices remain rejected, E/F listening feedback remains pending,
and the new voice, full catalog publication and final review are still required.

## Complete mixed-source and exceptional-input checkpoint (2026-10-11)

Maintained `source_chunks` prefers punctuation boundaries within a spoken-unit
budget, uses complete-unit boundaries if punctuation is absent, and preserves
all original text, words, numbers, dates, percentages and paragraph whitespace.
Three missing-feature regressions failed before implementation; all 14 mapping
checks now pass. Acoustic mapping 8/8, preparation 17/17 and typecheck pass.
No JavaScript product behavior changed in this checkpoint; the previous complete
155-source-test/build/public-byte-preservation checkpoint remains separate.

The full `zh-9-07` reading now completes as 17 persisted parts (four independently
verified legacy spans, thirteen new final-span chunks). Exact-source native traces,
model/voice/code/context fingerprints and WAV hashes gate cache reuse. Preparation
took 326.516 seconds: 78 actual neural batches took 320.061 seconds, with a maximum
batch of 7.265 seconds. This proves why a 240-second monolithic deadline failed;
per-chunk deadlines and persisted results finish the same source without weakening
signal or timing guards. Native MFA maps the fifteen Chinese parts in 36.605 seconds.

Measured joining produces the full 1,353-character / 1,108-unit reading, 284.0058
seconds, WAV SHA-256 `6cc85bbcf090b94626c418ececf00809201f1fa59ca0da58efd2085d7cad7b79`.
It passes actual 320px/375px reader cases 2/2 in 15.9 seconds. The maintained browser
check now seeks both adjacent tokens at every Chinese/Latin script transition,
in addition to first/middle/last, speed, pause, replay, pointer and visibility checks.
The released lesson response is not mocked or changed.

The separate 434-character `zh-9-07-speaking-model` completes eight native parts
in 203.781 seconds; MFA maps six Chinese parts in 41.628 seconds. Joining preserves
375 source units, 99.8879 seconds, WAV SHA-256
`c6b36d99539946f2acb01562d98413c9b02b31ca1be3cf3d4e9d804e8ac5a660`.
Actual model-response playback passes 2/2 in 13.5 seconds at 320px/375px, including
script transitions. The test first verifies the actual lesson's speaking task
model, then opens its real Worked model section; it does not substitute a reading
or mock the lesson API. Both probes are terminal with native exit 0; no full producer
was started. These are timing proofs on original voices, not an improved-voice release.

A source-scoped acoustic dictionary entry for `诘` in the authored `反诘` vocabulary
uses the exact existing `劫` phone row. Authored `fǎnjié` and primary lexical entries
for [反诘](https://www.zdic.net/hans/反诘) and [劫](https://www.zdic.net/hans/劫)
confirm this jié reading. Native MFA maps both original-wave units in 34.832 seconds.
This curated alias is restricted to `zh-9-09-vocabulary-11`; it is not a global
polyphonic reading rule or a certificate that a TTS wave pronounces the word faithfully.

The remaining three `〇` writing/speaking/reading sources also retain bit-identical
original WAVs and pass native acoustic mapping for all 1,580 source units (44.774s).
Together with the previous full date/percentage checks and the two mixed cases,
all eight formerly exceptional inputs now have actual timing evidence, indexed in
`.data/task5-probes/mandarin-exception-native-index.json`.

Current exported source matches all 3,267 published source texts. Input planning and
lexicon coverage pass for 1,847/1,847 Mandarin assets with zero unsupported inputs;
this is eligibility, not all-catalog waveform/acoustic/quality validation. Reports,
raw model intervals, per-part wave hashes and browser artifacts remain in
`.data/task5-probes`. A/B remain rejected; E/F human listening remains pending.
No new voice or complete catalog is published. Full candidate voice acceptance,
broad candidate-native quality/resource validation, catalog publication and final
whole-goal integration/review remain required.

## Measured mixed-source composition checkpoint (2026-10-11)

`compose_measured_wave` reuses the existing PCM join/resampling routine and
projects each provider's measured boundaries onto the actual output sample grid.
Its `measured-composite-v1` descriptor distinguishes mixed native-duration and
acoustic timing. Before atomic promotion it checks exact concatenated source,
complete source-unit coverage, source/WAV identities, finite ordered timings,
actual input/output frame counts and unchanged source waves. A segment boundary
cannot split a source word. Invalid preparation preserves an existing output.
The reader retains its full source/WAV guards for this third measured method.

Whitespace-preserving acoustic fragments retain the complete original hash and
UTF-16 offsets without changing their native acoustic intervals. Maintained
regressions observed missing composition/fragment support and invalid splitting
before the fixes: preparation 17/17 and acoustic mapping 8/8 now pass. The complete
source suite passes 155/155 in 61.632 seconds; typecheck passes. The current build
succeeds and all 6,643 public files / 1,966,315,765 bytes match the built copies.
This is preservation of the original 3,267 audio entries, not candidate publication.

The actual authored `zh-9-07` excerpt “下一句说：I am not yet convinced that the
shorter guide improves understanding.” joins the cached Qwen/MFA Chinese prefix
and new same-pass Piper English wave. Native English evidence and the composite
map cover 15 source units, 142,343 actual PCM frames at 24kHz (5.930958 seconds).
The English source is 102,554 frames at 22,050Hz; resampling produces 111,623
frames after the 30,720-frame Chinese prefix. Its report is retained under
`.data/task5-probes/mixed-measured-native`. This is an excerpt proof, not a full
released reading or approved voice.

The full 1,353-character mixed reading has five original source spans. A bounded
original Mandarin/Piper timing probe completed the first four; the last 878-unit
Chinese span exhausted the original total limit. After verified reuse of those
four exact source/WAV/model/native traces, the last span also reached its
240-second deadline (captured native exit 124). No incomplete wave was published.
A separate bounded profile completed planning in 2.391 seconds and reports 78
native neural batches for that span. The next action is bounded sentence-level
preparation with retained validated chunks and actual per-batch evidence, rather
than another blind timeout extension. Full reading composition, native acoustic
mapping and browser playback remain unverified. E/F listening is also pending;
no full-catalog producer or improved-voice publication is authorized by these
technical passes alone.

## Larger voice model checkpoint (2026-10-11)

The [official Qwen 1.7B CustomVoice model](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice)
supports instruction-driven delivery. Its revision
`0c0e3051f131929182e2c023b9537f8b1c68adfe` has 13 verified local files,
4,520,218,951 bytes total. Download took 225.784 seconds and transferred
3,833,465,306 bytes; the identical codec was reused only after matching its
upstream LFS digest. This remains an offline preparation experiment.

An isolated `bitsandbytes==0.50.2` target installation leaves the existing
voice and Whisper dependencies intact. Native 0.6B NF4 feasibility succeeded
with 233 actual quantized linear layers and 1,753,219,072 bytes peak reserved
GPU memory. Transformers' default deep-copy failed on Qwen's `dict_keys`;
the documented explicit output-head skip list avoids that operation and keeps
the output heads in BF16. Installed libraries were not patched.

The actual 1.7B model loaded in 20.7 seconds with 234 quantized layers.
For the same authored 16-character date excerpt, instructed Serena produced
3.12 seconds in 14.561 seconds and Vivian 5.04 seconds in 21.460 seconds.
Peak reserved GPU memory across both samples was 2,181,038,080 bytes.
Independent PCM/header/frame/hash checks passed. Native MFA/Kaldi alignment
completed in 33.799 seconds; the maintained converter accepted all 32 source
units with actual ordered acoustic boundaries and source/WAV binding.

Whisper returned the same shortened transcript for both new voices and the
prior unquantized 0.6B diagnostic. This uncertain proxy does not establish
that the models omitted speech or that the larger model sounds better.
No human listening acceptance, full catalog generation or publication follows
from these resource and timing results.

The subsequent exact same-source `zh-1-01` probes both completed within the
240-second per-sample limit: E (Serena) 46.88 seconds / 200.566 seconds generation,
F (Vivian) 48.32 seconds / 207.392 seconds generation. Peak GPU reservation was
3,529,506,816 bytes. Both retain the exact authored 120 UTF-16 characters,
source SHA-256 `517c1d032ed8e68beac2cb6c209a06dfd0e3a97a0f43e3349f98b8151a0feb46`;
PCM frames/header and raw WAV hashes were independently verified. The native
probe exited with code 0, and matching launcher/native processes are absent.

Native MFA completed both dialogue maps in 35.087 seconds. The maintained
converter accepted 168/168 source units, including strict phone/word intervals
and WAV/source binding. Each candidate passed actual mobile playback at
320px and 375px: Serena 2/2 in 9.3 seconds, Vivian 2/2 in 9.5 seconds. These
previews use released lesson responses and actual native media clocks, hashed
sidecars, physical seeking, speed changes, replay and visible current tokens.
The first anchored grep selected no tests; it was corrected before running
these four cases. No product fix or quality claim derives from that harness error.

Whisper covers both full waves in bounded 20-second chunks and still reports
omissions/homophone substitutions; it is an uncertain diagnostic rather than
phoneme grading. Actual E/F WAVs were presented with a new listening question
superseding the pending C/D selection. No answer or acceptance has arrived.
Evidence is retained under `.data/task5-probes/qwen17-*`; the public manifest
still hashes to `f0e75ce60d433ccfe93305351fafea533d773d951525a501fb596326e16432fc`.
No complete-catalog producer has been started. Voice acceptance, broader native
source/quality coverage, full catalog publication and final integration remain open.

## Current listening decision (2026-10-11)

The user listened to the same-source original `zf_001` and controlled Melo
`noiseScale=0` samples and reported that **both still need improvement**.
Neither is accepted as the improved Mandarin voice. Earlier sections recording
pending listening questions or a live candidate producer are historical.
The rejected batch was cancelled by stopping its verified owned Mandarin worker
22332; producer 20436 unwound its cleanup and English worker 22064 also exited.
All three processes and the parent's console host were verified absent.
The last complete log checkpoint was 2,280/3,267 (860 generated, 1,420 reused);
there is no completed candidate manifest. Existing public audio is unchanged.
Caches, comparison WAVs and technical regression evidence are retained.

Ruling: evaluate short samples from a different voice family before another
full batch. Repairs to clipping, signal floor and native timing remain valid
technical work, but cannot substitute for listening acceptance. Qwen3-TTS
0.6B CustomVoice is the first bounded local investigation: an isolated Python
environment, official revision-pinned safetensors (under 3GB model-download
budget), no paid API or voice cloning, and only authored curriculum samples.
GPU/RAM and inference duration must be measured before any catalog decision.
The [official project](https://github.com/QwenLM/Qwen3-TTS) and
[model card](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice)
identify native Chinese speaker profiles and Apache-2.0 licensing. No candidate
audio quality, word alignment or production readiness is claimed from that.

The bounded native probe subsequently completed both same-source `zh-1-01`
samples offline on the actual RTX 3050 Ti GPU: Serena 33.52s/1,609,004 WAV
bytes, generated in 123.773s; Uncle Fu 48.8s/2,342,444 bytes, generated in
179.065s. PCM16 mono 24kHz, exact source equality, WAV frames and hashes were
independently checked. Peak reserved GPU memory was 3,665,821,696 bytes.
Both processes exited and released their GPU memory. Isolated runtime
`qwen-tts==0.1.1`, Transformers 4.57.3, PyTorch/torchaudio 2.9.1+cu128 passes
`pip check`; existing audio/Whisper runtime dependencies were not changed.
The declared model snapshot's 13 files total 2,498,388,392 bytes and both
weight digests match upstream LFS metadata. No student startup model download
or published audio replacement was introduced.

The actual local WAVs were presented as C (Serena) and D (Uncle Fu), with a
new optional listening question. No acceptance has been received for these
samples. A bounded actual Whisper check covers both WAVs in 20-second chunks;
transcripts include omissions/substitutions, especially for D. This is an
uncertain intelligibility proxy, not a certificate of faithful pronunciation
or naturalness. Unmodified source/WAV hashes, codec counts, resource use and
transcripts are retained under `.data/task5-probes/qwen-voice-samples`.
Their acoustic codec frames do **not** supply character/word timing.

Alignment research is separate: upstream Qwen3-ForcedAligner predicts
audio/text timestamps, but its [processor source](https://github.com/QwenLM/Qwen3-ASR/blob/main/qwen_asr/inference/qwen3_forced_aligner.py)
interpolates anomalous timestamp runs, and [issue 197](https://github.com/QwenLM/Qwen3-ASR/issues/197)
reports zero-duration lexical spans. Do not adopt those repairs as exact
timing or invent positive durations. Qwen aligner weights have not been downloaded.

## Acoustic alignment checkpoint (2026-10-11)

An isolated CPU-only MFA 3.4.2 environment now aligns the actual C/D WAVs with
the official Mandarin MFA acoustic model and China dictionary v3.0.0. The
[model](https://mfa-models.readthedocs.io/en/latest/acoustic/Mandarin/Mandarin%20MFA%20acoustic%20model%20v3_0_0.html)
and [dictionary](https://mfa-models.readthedocs.io/en/latest/dictionary/Mandarin/Mandarin%20%28China%29%20MFA%20dictionary%20v3_0_0.html)
declare CC BY 4.0. Native Kaldi/MFCC decoding completed both files in 34.288s.
Each output contains all 84 lexical characters in source order, with positive,
finite, nonoverlapping intervals within its actual WAV duration. No interval
was interpolated or stretched. Source, WAV and raw export hashes were checked.
Forced alignment follows a supplied transcript; these checks do not certify
that the voice pronounced that transcript faithfully or naturally.

The CPU environment's 206 packages match the explicit version/build/SHA-256
plan (412,637,225 download bytes). Micromamba, environments, caches and MFA work
files remain under `.data`; no system installation or PostgreSQL service was
started. Windows' 260-character extraction failure was resolved with a shorter
project-local package cache, without changing registry settings. The model and
dictionary total 96,180,240 bytes; their locally observed SHA-256 digests are
retained, but those older upstream releases supplied no independent digest.

The reader now distinguishes `acoustic-forced-v1` from TTS same-pass
`native-duration-v1`. Both require exact source/WAV binding and complete lexical
coverage. A meaningful regression failed before accepting the acoustic method,
then passed with the existing malformed-data guards applied to both methods.
Source 154/154 and typecheck pass. Actual browser playback of both provisional
WAVs with separate hashed JSON metadata passes at 320px and 375px (8 cases,
including the unchanged English comparison): native play/pause, seek,
speed/replay, current-token visibility and mobile pointer access. Screenshots
were inspected. These previews do not change published audio.

The full English staging audit verifies all 1,420 prepared samples against
the current authoritative input, native timing traces, model SHA, source/WAV
hashes and browser byte budgets (51.14s). This establishes staging coverage;
it is not a claim that public audio has those timings yet.

Mandarin input eligibility was checked across all 1,847 authored samples:
1,745 have complete coverage by the current single-Han-character dictionary
prototype; 102 need extra mapping, including characters available only inside
dictionary words, `〇`, digits and Latin text. Eligibility is not an acoustic
test. General dictionary segmentation, polyphones, normalization/mixed text,
broader native audio quality, listening acceptance and a complete validated
catalog remain required. Probe scripts/results are retained under
`.data/task5-probes`; no production MFA generator is claimed.

A subsequent dictionary experiment derives 29 of the 30 missing Han characters
from exact official word-phone sequences. Known prefix/suffix pronunciations or
a unique syllable partition supply the mapping; ambiguous partitions are
rejected and source-word proofs retained. No new phones were invented. This
reduces dictionary-only exceptions to eight entries (four `〇` readings, one
percentage passage, two mixed English readings and `反诘`). These are input
eligibility counts, not full-catalog acoustic results.

An expanded diagnostic dictionary was then used on five existing public WAVs:
`玻璃杯`, `反馈`, `尴尬` and two complete examples containing `匆忙`/`覆盖`.
Native MFA/Kaldi completed in 33.021s; all 34 lexical characters have positive,
finite, ordered intervals and complete source coverage, with source/WAV/raw
export hashes checked. No unknown-phone interval appears. This validates five
cases on the original voice, not an improved Mandarin voice or all derived
pronunciations. The added dictionary rows have no estimated pronunciation
probabilities; their lack of calibrated priors remains an experimental limit.

## Source normalization checkpoint (2026-10-11)

`scripts/audio/acoustic_alignment.py` now converts native MFA exports to the
existing reader contract using the shared source-unit/UTF-16 helpers. Its
explicit reading plan replaces `〇` with `零` and expands supported integer or
decimal percentages into Chinese. The displayed source and its SHA remain
unchanged. An expanded percentage has one source token, whose boundaries come
from the first and last actual native labels; no duration is divided by text
length. Unsupported mixed-language or numeric units fail explicitly.

Seven Python tests cover normalization, source/WAV binding, missing/different
labels, malformed native word/phone tiers, nonfinite/overlapping/zero intervals
and duration limits. Actual NaN export-duration and invalid-phone regressions
failed before their guards, then passed. The embedded runtime's script-path
setup was corrected before evaluating those behavioral failures. Existing
source mapping 11/11 and preparation 14/14 also pass.

Three bounded Qwen Serena diagnostics use exact authored spans: an `〇` date,
`75%`, and the Chinese prefix of a bilingual quotation. Their spoken reading
plans, full lesson/source-span hashes, raw WAV frames and hashes were checked.
Native generation took 15.894s/11.270s/4.824s for 3.92s/3.04s/1.28s audio;
peak reserved GPU memory was 2,346,713,088 bytes. MFA aligned these three WAVs
in 32.989s. Neither the prefix nor its timing establishes bilingual coverage.
No full candidate batch or public audio replacement was started.

Two complete **original** released readings (`zh-8-07`, `zh-9-06`) were also
aligned in 40.515s: 916/1,160 source units across 228.684s/289.730s WAVs.
The new converter verifies 12 actual native cases totaling 2,308 source units,
with exact WAV/raw-export hashes and valid word/phone intervals. This remains
structural evidence rather than a pronunciation certificate. Browser checks
pass for both full readings plus English at 320px and 375px (8 cases);
two extra checks capture `〇`. Tests seek specifically to transformed source
tokens, and screenshots showing the original `〇` and `75%` highlighted were
inspected. Typecheck passes. Public files remain unchanged.

Native Whisper on the three new short WAVs still has omissions and
substitutions (`学员` recognized as `血源`); the short prefix is recognized
correctly. Those uncertain transcripts cannot establish faithful full reading
or naturalness. The resampling diagnostic runs in the existing Qwen environment
with SciPy 1.18.1, invoking the unchanged pinned audio runtime for Whisper;
no dependencies were added to fix the initial wrong-runtime import failure.
The C/D listening choice, full catalog mapping, improved voice and final
publication/build/review remain open gates.

## Playback contract

Optional `AudioAsset.alignment` identifies `native-duration-v1` (same TTS pass)
or `acoustic-forced-v1` (independent acoustic alignment), the SHA-256 of the
exact NFC/trimmed UTF-8 source, the exact WAV SHA-256, and ordered source offsets
in JavaScript UTF-16 units with start/end times in media seconds. Validation
rejects changed hashes, partial lexical coverage, overlaps, nonfinite values,
negative offsets, zero intervals and times beyond the actual audio duration.
Malformed/missing alignment leaves readable text without invented highlighting.

Highlighting reads `HTMLAudioElement.currentTime`; it does not advance an
independent wall-clock timer. Animation frames update during playback, native
media events handle seek/pause/end, and replay resets media time. Playback speed
changes affect the media clock directly. Current units receive a visible yellow
background. Controls include play/pause, replay, playback speed and an accessible
seek slider in VI/EN/ZH.

Before playback, the browser fetches and verifies the actual WAV bytes. Download
has a 15-second budget and a streaming 20-MiB limit. A failed integrity check
never plays those bytes. Retry refreshes the catalog. Leaving the component
aborts the owned download, pauses audio and revokes the temporary object URL.
The original prepared samples remain playable while alignment work continues.

## Actual native probes

Pinned local versions: Python 3.12.8, sherpa-onnx 1.13.8, numpy 2.2.6,
onnx 1.20.1 and onnxruntime 1.24.4. ONNX inspection is preparation/testing only;
neither package nor a model is loaded in a learner's browser.

The existing Kokoro v1.1 Mandarin mapping is correct: sid 3 is `zf_001`, verified
both against the cached model metadata and
[the upstream release discussion](https://github.com/k2-fsa/sherpa-onnx/pull/1942).
The model has a second output containing integer phoneme durations. Native
probe WAV length equals the duration sum times 600 samples at 24 kHz.
The existing English Piper model has `/Ceil_output_0` internally. Exposing it
alongside its original waveform yields phoneme durations with 256 samples per
frame at 22.05 kHz. Each fixture's timing and WAV come from the **same forward
pass**, including Piper's stochastic duration prediction. A separate inference
on an existing random WAV cannot be assumed to describe that old WAV.

For preparation probes, a derived ONNX graph echoes the native frontend's input
IDs. Its outputs are token IDs, never public audio. This preserves sherpa's own
phonemization/FST/context logic rather than independently guessing its phones.
The real, original neural model then produces waveform and durations together.
The derived graphs stay in ignored `.data/task5-probes`; upstream weights are
unchanged. Two deliberately simple fixtures have auditable source boundaries:
English `Hello. World.` and Mandarin `你好，`. These prove browser/media behavior,
not alignment coverage for the complete curriculum.

Reproduce after preparing the existing audio models, in PowerShell:

```powershell
& '.data\tools\audio-python\python.exe' -m pip install onnx==1.20.1 onnxruntime==1.24.4
& '.data\tools\audio-python\python.exe' -X utf8 tests/native/audio-alignment-probe.py
$env:LEARNER_NATIVE_QA='1'
$env:E2E_BASE_URL='http://127.0.0.1:5196'
$env:E2E_BROWSER_PATH='C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe'
npx.cmd playwright test tests/e2e/audio-alignment-native.spec.ts --workers=1 --reporter=list
```

The native browser suite uses the existing owned QA Identity/Learning stack and
routes only the reading text/audio to the generated fixtures. It covers real
playback, seek, paused clock, speed, replay, visible background, narrow viewport,
leaving an in-flight download and recovery after a WAV hash mismatch. Real
curriculum coverage needs a separate final catalog run after preparation.

## Mandarin candidates

Four existing Kokoro voices were compared on beginner, advanced, polyphonic and
number samples: sid 3 `zf_001` at .9, sid 4 `zf_002`, sid 11 `zf_017` and sid 59
`zm_010` at 1.0. Samples are local; no source or recorded learner audio was sent
to an external provider. Whisper-base-int8 recognition has substantial errors
on these longer Chinese samples, so its transcription is only a diagnostic
proxy, not a listening-quality verdict or proof of missing synthesized words.

A single additional bounded candidate was prepared:
[MeloTTS Chinese](https://huggingface.co/myshell-ai/MeloTTS-Chinese), using the
[official sherpa ONNX export](https://github.com/k2-fsa/sherpa-onnx/tree/v1.13.8/scripts/melo-tts).
The release archive has 167,006,755 bytes and locally observed SHA-256
`e58351ed7149f290a54534538badd4077cdbe6fddc964b24d0bee870415d1514`.
The original older GitHub asset provides no independent digest; this is a
measured pin over its official HTTPS download, not an upstream signature claim.
Archive paths/links and expanded-size limit were checked before extraction.
Its bundled MIT license and model metadata were inspected. Probes used sid 0,
speed .95, silence scale .6 and native 44.1-kHz output; generation took roughly
1.8–2.1 seconds for 4.2–4.9 seconds of speech. It also exposes an internal Ceil
duration tensor. Full source mapping, silence-edit timing, polyphonic fixes and
actual listening quality remain unverified. Automated recognition did not
establish a clear improvement over the current voice.

An optional A/B listening question presents the original and Melo beginner WAVs
to the user. No production voice choice has been made, no full producer has
started, and previous published WAVs/configuration/input remain intact.

## Verified checkpoint

- Source suite: 146/146, 74.150 seconds; typecheck passed.
- Native aligned playback/recovery: 4/4, 17.1 seconds, after observed RED for
  missing highlights and then for missing integrity-error catalog retry.
- Existing isolated lesson/history/recording fixtures: 33/33, approximately
  1.1 minutes, including real prepared English/Mandarin WAV playback.
- The maintained native duration fixture generator exits successfully and
  checks actual waveform length against the duration tensors.

The first browser attempt incorrectly changed the API envelope rather than its
`data` field; correcting the fixture restored the intended source match. A
prototype also briefly used the previous Mandarin loop's IDs in a Piper probe;
that diagnostic result was discarded and the correctly scoped English probe
rerun. Neither mistake changed published audio. The remaining catalog/voice
gates, Task 6 integration and final review are still required before handoff.

## Native catalog pipeline checkpoint

`--aligned` is an opt-in preparation path; published samples and the default
preparation mode still use the existing voices. It runs a complete native
source-mapping preflight before creating any WAV, then obtains waveform and
phoneme duration tensors in the same ONNX invocation. Piper's stochastic
durations cannot be applied retrospectively to a previous WAV. Repeated Kokoro
generation also produced different sample values, so comparing two separate
generations is not evidence of identical PCM edits.

Source mapping covers ordinary words, grouped numbers/dates/percentages,
Chinese erhua spans and source units crossing a model's native chunk boundary.
English linking /r/ uses actual native separators or contextual native frontend
evidence. Ambiguous cross-word phoneme changes fail preparation. Long silent
intervals are shortened using the native pause policy; token offsets follow
the actual deleted PCM frames. English segments in Mandarin are resampled from
22.05 kHz to 24 kHz, with source boundaries transformed by the exact resampling
ratio and segment frame counts. No equal-duration timestamps are generated.

Each WAV has a `.timing.json` trace with the actual IDs, durations, PCM edits,
source spans and segment frame counts. Alignment binds source, WAV and trace
SHA-256 values. Verification recomputes boundaries and rejects altered or
missing evidence. A native OS file lock permits one producer for each output;
the published manifest is replaced only after all entries validate.

The maintained preflight audited all 3,267 entries, 133,692 source units and
14,399 native batches in 17.97 seconds. This is source-to-phoneme evidence, not
full catalog waveform generation or listening acceptance. Native same-pass
tests passed 2/2 (12.050 seconds); mixed preparation, offline reuse and corrupt
trace rejection passed 1/1 (15.333 seconds). Mapping tests passed 10/10; PCM
timing tests passed 5/5; preparation regression/locking passed 13/13. Source
146/146 and typecheck passed. Existing published assets independently passed
offline verification: 3,267 reused, zero generated, 146.06 seconds.

Preparation commands (PowerShell, from the repository root):

```powershell
npm run audio:prepare -- --offline --alignment-preflight-only .data/native-alignment-preflight.json
# Only after choosing and validating the publication voice:
npm run audio:prepare -- --offline --aligned
npm run audio:verify -- --aligned
```

The earlier A/B listening question is still pending. MeloTTS is being evaluated
as a replacement candidate; native feasibility or recognition alone does not
establish clearer or more natural speech. The first staged full-catalog run
subsequently started and stopped safely on a quiet single-character waveform;
see the current checkpoint below.

The pinned Melo candidate now has a native duration path as well. Its frontend
echo captures the actual phoneme IDs and tones separately from the audio model;
published PCM never comes from that echo. The single-speaker native model uses
speaker ID 1 from model metadata, as the pinned [Sherpa implementation](https://github.com/k2-fsa/sherpa-onnx/blob/v1.13.8/sherpa-onnx/csrc/offline-tts-vits-model.cc)
does, and returns 44.1 kHz PCM with a 512-frame duration hop. Chinese syllable
edges are validated against actual paired phone/tone inputs. Authored rereading
contexts change 重 to chong2 while stress-reading contexts retain zhong4;
normalizing unsupported quotation/pause punctuation preserves the source text.

The maintained candidate preflight passed all 3,267 entries / 133,692 source
units / 14,673 native batches in 41.36 seconds without dropped-phoneme warnings.
Native generation/context/integrity tests passed 3/3 (19.587 seconds), and both
Kokoro/Piper and Melo/Piper mixed pipelines passed 2/2 (27.956 seconds).
Preparation ownership/deadline regressions passed 14/14 (0.514 seconds);
timeouts terminate only the owned worker and publish no WAV. Source mapping
tests passed 11/11. The original 3,267 published entries remain unchanged.

```powershell
npm run audio:prepare -- --offline --mandarin-candidate melo --alignment-preflight-only .data/native-melo-preflight.json
```

Ruling: candidate generation may run in an isolated, ignored staging directory
after its license, pinned archive, native pronunciation, alignment and resource
probes pass. Publication remains gated on full asset validation and actual
listening evidence. This keeps useful technical work moving while the optional
A/B response is pending; if another voice is preferred, the staged candidate
may need to be regenerated. At most one producer may own an output. Freeze its
input, configuration and preparation code before a long catalog run.

### Quiet native speech and mobile integration checkpoint (2026-10-11)

The first frozen candidate producer stopped at `zh-1-09-vocabulary-7` (`走`)
after 1,598 validated entries. No candidate manifest was published. Repeated
native probes reproduced low-amplitude speech: peak 0.00347 and RMS 0.00066 in
one actual forward pass. The amplitude-based native pause rule treated the
whole syllable as silence and removed 7,168 frames, including speech. Lowering
the WAV validation threshold or retrying until a stochastic waveform passed
would conceal that defect.

Melo now preserves every native frame (`silenceScale=1`) and normalizes the
whole utterance peak to 0.9 before PCM16 conversion. Gain changes amplitude,
never duration, source spans or phone boundaries. Finite mono PCM is required;
peak below 0.001 or RMS below 0.0001 fails instead of amplifying near-silence.
The normalization policy and actual gain are recorded in single-engine timing
traces. Mixed-engine traces retain segment frame and duration evidence; their
merged trace does not retain the individual normalization gain fields.
Mandarin candidate fingerprint version 5 invalidates earlier candidate caches;
English stays on version 4. Old public assets remain unchanged. This repair
addresses clipping of quiet speech, not a human verdict on voice naturalness.

DSP tests observed missing normalization RED then passed 7/7. Native generation
passed 4/4, including 12 separate actual forwards of `走`, with every frame
retained, one correct source token, and an audible-range PCM peak. Both native
mixed pipelines passed 2/2; preparation regressions passed 14/14. A model cannot
hear the A/B clips in this session: the audio tool explicitly reported
unsupported audio input. Actual listening acceptance remains pending.

The native browser integration passed 38/38 across placement, curriculum,
assistant, microphone feedback and aligned audio. Two additional actual
curriculum readings bound verified staged WAVs to unchanged lesson responses.
Physical pointer checks reproduced a floating-assistant overlap at the seek
bar's right edge on mobile (2 failures). Reserving inline space fixed it; the
combined audio browser regressions passed 6/6 in 20.3 seconds. These previews
route only verified audio fixtures; Identity and lesson APIs remain real.

After the repair, normalized Melo/Piper previews passed 2/2 on original sources
and 4/4 on actual `en-c2-01` / `zh-1-01` readings at 320px and 375px. The preview
selector's `--normalized-melo` flag excludes the earlier cached unnormalized
candidate, so these results exercise the repaired waveform policy. The resumed
producer is frozen at `ca1d8bd` and reuses verified English fingerprint-4 assets;
Mandarin fingerprint-5 assets are still being generated. This remains ignored
staging, with no change to the published manifest.

### Hashed timing metadata and visible long readings (2026-10-11)

An actual partial-catalog budget probe found 6,713,781 bytes of compact manifest
data for 2,035 source records, including 5,015,981 bytes of token alignment.
These figures are a partial measurement, not complete catalog coverage. Loading
every token timeline for one lesson would unnecessarily enlarge the shared
catalog. Optional `--split-alignment` keeps schema version 1 and puts canonical
same-origin `alignmentSrc` / `alignmentSha256` references in the catalog instead.
The referenced JSON files are the preparation pipeline's actual per-WAV
metadata. Their bytes are hashed directly; waveform fingerprints and WAV bytes
do not change. Existing inline-alignment catalogs remain compatible.

The client fetches only the selected sample's metadata, limits it to 1 MiB and
10 seconds, verifies its SHA-256 and identity against the catalog, then validates
source/WAV binding, complete source coverage and timing bounds. Switching
lessons aborts that request. Corrupt metadata displays actionable retry and
cannot create estimated highlighting. WAV verification retains its independent
20 MiB / 15-second bound. Preparation's split conversion must wait until the
single producer releases the output lock; it must not mutate its live output.

The actual `en-c2-01` reading contains 3,907 source characters / 596 tokens.
Native browser checks exposed highlighted words outside the viewport in three
of four 320px/375px reading cases. A bounded keyboard-focusable text pane now
scrolls its current word into that pane without moving the outer page or focus.
Every source character remains accessible. Text rendering is memoized between
token changes; no performance improvement is claimed without a benchmark.

Source checks passed 149/149 in 68.349 seconds and typecheck passed after the
final reader changes. Native mixed-engine split preparation/reuse/tamper tests
passed 2/2 in 49.033 seconds; preparation regressions passed 14/14. Actual native
browser checks passed 10/10 in 37.7 seconds: corrupted sidecar/retry, abort on
lesson change, WAV-integrity recovery, source-bound first/middle/last seeking,
visible highlighting, pause/rate/replay and physical pointer access. Both
English and Mandarin readings were exercised at 320px and 375px; real Identity
and lesson APIs were preserved. Mobile screenshots were inspected. These are
verified staged previews, not full-catalog publication or listening acceptance.

### Remaining native signal failure (2026-10-11)

The resumed frozen producer terminated naturally after its 2,640-entry
checkpoint, with a signal-floor rejection. No completed candidate manifest
exists and public assets remain unchanged. Read-only verification of entries
2,641–2,650 identifies the first missing asset as entry 2,649,
`zh-6-10-vocabulary-1` (`阅览室`). No second producer or random retry was started.

A bounded native investigation repeated that exact source 12 times with the
same actual phone/tone IDs and 27,648 frames. Two forwards failed the existing
signal gate, including a peak of 0.0000193 / RMS 0.00000229; normalization would
amplify near-silence. Controlled diagnostic inference with `noise_scale=0`
produced a stable peak of 0.15878 / RMS 0.02859 in all 12 forwards, preserving
all native frames and source alignment; `意象`, `现行` and `走` also passed.
These ignored diagnostic WAVs establish the effect of latent inference noise
on this sample, not a production repair or voice-quality approval. The root
production policy and published catalog are unchanged. Next work must assess
the controlled policy on broader sources, add a failing maintained native
regression, and retain full source/WAV/trace, cache and listening gates before
any new full run.

### Controlled native inference repair (2026-10-11)

The production candidate now uses `noiseScale=0` for its native Melo latent
input. This disables the random latent perturbation observed to produce
near-silence; duration, tone IDs, frame preservation and amplitude signal floors
remain independently validated. The [upstream Melo inference](https://github.com/myshell-ai/MeloTTS/blob/main/melo/models.py)
applies this scale to the random latent component. That source establishes the
parameter's meaning; the native observations above establish its effect on
this pinned model. Human naturalness acceptance remains distinct.

A maintained native short-word regression observed different waveform hashes
before the repair, then passed 12 repeated actual forwards with identical
valid WAV hashes and complete three-character alignment. Invalid noise values
also reproduced unwanted inference before the fix; finite values in [0,1] are
now required before inference or any output change. Boolean/string/non-finite
or out-of-range values cannot overwrite an existing file. Actual noise scale,
duration noise scale and native speaker ID are stored in every Melo batch trace.

Mandarin candidate fingerprint version 6 includes the actual noise scale,
invalidating version-5 random candidate caches. English remains on version 4.
No old Mandarin candidate is relabeled as controlled output. An independent
ignored native probe passed 15/15 sources: beginner/intermediate/advanced real
readings, tones, numbers, percentage/zero transforms, polyphones and the quiet
vocabulary cases. The longest tested reading contains 1,141 source tokens;
timing is still from the actual same forward pass. Native maintained tests
passed 6/6 in 44.370 seconds, both native mixed pipelines passed 2/2 in 50.672
seconds, preparation regressions passed 14/14, and source tests passed 149/149
in 62.221 seconds. Full-catalog validation, actual listening and publication
remain open.

Ruling: use controlled latent inference for the staged Mandarin candidate after
the native repeated-word and broader-source probes pass. Stage version 6 in a
fresh ignored output, reuse only verified English version-4 caches, and retain
the incomplete random candidate for comparison. This eliminates stochastic
near-silence without relaxing acceptance or retrying until a waveform passes.
The cost is regenerating Mandarin assets; another preferred voice could still
require replacement. Freeze the exact source/configuration and retain one
producer. Full validated source/audio/timing and listening evidence still gate
publication.

The controlled repair is committed at `daf5bcc`. One fresh hidden producer
uses its seven frozen preparation/configuration/input files, two inference
threads, offline cached weights, and `--split-alignment` in
`.data/task5-controlled-melo-catalog`. Its owner is PID 20436 with UTC creation
`2026-10-11T06:17:05.4206915Z`; verify PID and creation together before any action.
Prior owner/freeze records remain archived as `*-second.json`. The old random
candidate directory remains intact. The new run independently validated and
reused all 1,420 copied English assets; Mandarin version-6 generation is ongoing.

Actual controlled `en-c2-01` / `zh-1-01` sidecar/WAV previews passed 4/4 native
browser cases in 20.6 seconds at 320px/375px. The released lesson response was
unchanged; first/middle/last visible highlighting, seeking, speed, replay and
pointer access used real native clocks. The Mandarin timing trace independently
confirms `noiseScale=0` in all 31 native batches. The 15-source native probe's
maximum WAV is 19,988,524 bytes; every complete-catalog WAV still needs a budget
audit against the client limit after the producer finishes. No completed
candidate catalog, listening verdict or public publication is claimed yet.
