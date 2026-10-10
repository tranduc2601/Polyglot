# Audio synchronization investigation

Task 5 is in progress. The playback component and integrity checks work with
native timing fixtures. The 3,267 published lesson WAVs have not yet been replaced
or given alignment metadata; full catalog alignment and a materially better
Mandarin voice remain acceptance gates. This document is technical evidence,
not a claim that U4/U8 are complete.

## Playback contract

Optional `AudioAsset.alignment` uses `native-duration-v1`, the SHA-256 of the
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
