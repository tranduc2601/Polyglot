---
status: active
owner: audio-speech
last_verified: 2026-12-19
---

# Audio models and alignment attribution

Checked on 2026-10-16 for the 3,267-source catalog. Model weights, dictionaries,
temporary recordings and raw alignment caches remain local under ignored
`.data/`; they are not included in the Git audio delivery.

| Resource | Use and pinned identity | Upstream declaration |
| --- | --- | --- |
| Qwen 3-TTS-12Hz-1.7B-CustomVoice, Qwen team | Serena Mandarin synthesis; revision `0c0e3051f131929182e2c023b9537f8b1c68adfe`; file inventory in `scripts/audio/qwen-model-inventory.json` | [Apache-2.0 model card](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice/tree/0c0e3051f131929182e2c023b9537f8b1c68adfe). The downloaded model card's SHA-256 matches the pinned inventory. |
| Piper en_US-ljspeech-medium, Rhasspy/Piper contributors | Retained English samples and English spans in Mandarin; archive SHA-256 `3dfb4b759d8be032a4903a9538d128b0fda2a06ab1de6cbc2d93a97e2dd83dba` | The [voice repository/model card](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/ljspeech/medium/MODEL_CARD) declares MIT for the repository and identifies the [LJ Speech dataset](https://keithito.com/LJ-Speech-Dataset/) as public domain. The local archive's model card was inspected. |
| Mandarin MFA acoustic model v3.0.0, Michael McAuliffe and Morgan Sonderegger (2024) | CPU forced alignment; archive SHA-256 `c4c91c499ada0de35346481d4af69c7328075ddb0ce16a8cfb19fc74d0401199`; archived metadata identifies v3.0.0, trained 2024-02-24 | [Model attribution and CC BY 4.0 declaration](https://mfa-models.readthedocs.io/en/latest/acoustic/Mandarin/Mandarin%20MFA%20acoustic%20model%20v3_0_0.html). |
| Mandarin (China) MFA dictionary v3.0.0, Montreal Forced Aligner contributors | Base pronunciations for source-character alignment | [Dictionary attribution and CC BY 4.0 declaration](https://mfa-models.readthedocs.io/en/latest/dictionary/Mandarin/Mandarin%20%28China%29%20MFA%20dictionary%20v3_0_0.html). |

The local dictionary is adapted for the exact curriculum source units and
normalized number readings. Its expanded-character SHA-256 is
`decc806248c1ff59f87ad103c84794a68f5621ce2c8d4197010e3733c71b864e`.
A separate source-scoped `反诘` pronunciation dictionary has SHA-256
`4257a869e6f9021dfb5ea4af392f64ccb9310431219b9e13b865d8e0bfbeab77`.
These adaptations are recorded as changes to the upstream dictionary; the
original local dictionary and native evidence remain preserved.

The declarations above describe the upstream resources. They do not assign a
model's license to every generated output or certify pronunciation quality.
The user accepted the heard Serena/Vivian samples. Forced alignment and PCM
checks establish source/asset/timing integrity, rather than expert listening
approval of every generated passage. See [audio evidence](../../../.history/archive/snapshots/audio-alignment.md).
