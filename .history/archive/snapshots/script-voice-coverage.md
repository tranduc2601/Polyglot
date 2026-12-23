---
status: historical-snapshot
superseded_by: docs/features/audio/audio-attribution.md
owner: audio-speech
last_verified: 2026-12-19
---

# Script and voice coverage — 2026-10-26

Requirements R14/R15 request Simplified and Traditional Chinese, prioritizing Simplified, and pronunciation variants. Initial Traditional-course coverage and the required accent set have not been selected. UI locale remains independent.

## Observed coverage

Read-only main API inventory at 04:40 UTC used 204 anonymous requests, with 0 errors and stable 17 head release IDs. It exposed 169 lessons:76 with audioLocale en-US and 93 with zh-CN. All 10 Chinese course heads declare Simplified. A later derivative of the validated existing main backup contains 340 matching canonical drafts but still 169 lessons referenced by public heads; source presence does not mean release integration.

The current recorded manifest has 5753 assets:2132 labelled piper-en_US-ljspeech-medium and 3621 labelled qwen-serena. No normalized language/text identity has more than one voice label. All manifest reviewStatus values are pending; this field is not a fresh human listening result. No accent authenticity or linguistic quality is inferred from engine/voice/locale labels. Manifest SHA256:2c383a297463a28830472f9c7fd70e4a0fd6226b8c69e918420365d4b53111cd.

Local stroke data contains 9574 characters. Named Traditional examples 龍/學/體 appear in its manifest and have stroke arrays. That verifies those glyph resources, not a Traditional curriculum, script selector or handwriting scoring calibration.

## Implementation limits

- Course.script is one free-text property; LearningUnit has one original text/task/rubric set. Enrollment has no script/voice preference. Current lesson/audio components have no learner voice/Traditional rendition selector.
- AudioAsset carries a voice label and manifests also carry locale metadata. findAudioSample currently matches normalized source text and base language only; it does not select an accent/region/voice. Duplicate alternatives would select the first matching asset. Do not add variants to this format and claim deterministic learner selection.
- Reviewed Traditional content needs explicit versioned text, question keys, phonetic spans, examples/models and rubric coverage. Character conversion alone cannot certify these or preserve source/alignment offsets.
- A voice choice needs versioned metadata, deliberate fallback policy, exact WAV/timing binding and locale-independent learner preference. Existing sealed assessment audio must remain pinned; learner preferences cannot change an issued exam.

## Next work and gates

The immediate verified integration gap is 17 main heads still referencing 169 lessons despite 340 matching drafts and the recorded assets. The separate native QA 340 publication must not be restored over main learner data. Follow outputs/plans/2026-10-26-main-curriculum-integration.md: test publication on a derivative first, preserve all old enrollment pins/history and use existing explicit owner upgrade.

R14/R15 remain partial. Selecting initial variants and obtaining linguistic/listening approval are separate from the independent integration repair. No generator, protected voice configuration, provider call, account reset, automatic learner upgrade or public deployment was performed for this inventory.

Evidence outside product source: <workspace-root>/polyglot-workspace/backlog-20261025/script-voice-inventory.json and main-curriculum-copy-inspection.json. Counts are observations of those artifacts, not ongoing runtime availability.
