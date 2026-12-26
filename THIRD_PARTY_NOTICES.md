# Third-Party Notices

This document lists verified third-party open-source runtime dependencies, bundled datasets, speech models, and self-hosted font software used by **Polyglot Platform**.

## Scope & Internal Corpus Exclusion

- Internal reference corpus materials (`TaiLieu/`) are strictly **disabled in public production** (`POLYGLOT_INTERNAL_CORPUS_ENABLED=false`) and are excluded from public builds and third-party redistribution.
- Web typography (`Be Vietnam Pro` and `Lora`) is **self-hosted** from `apps/web/public/fonts/` with zero pre-consent third-party font CDN requests.

---

## 1. Runtime Dependencies (`package.json`)

Versions and licenses verified from `package.json` and installed `node_modules/*/package.json`.

### MIT License

| Package | Version | License | Upstream / Author |
| --- | --- | --- | --- |
| `@phosphor-icons/react` | `2.1.10` | MIT | Tobias Fried (`https://phosphoricons.com`) |
| `fastify` | `5.12.9` | MIT | Matteo Collina (`https://fastify.dev/`) |
| `hanzi-writer` | `3.7.3` | MIT | David Chanin (`https://github.com/chanind/hanzi-writer`) |
| `lenis` | `1.3.32` | MIT | darkroom.engineering (`https://github.com/darkroomengineering/lenis`) |
| `pg` | `8.23.1` | MIT | Brian Carlson (`https://github.com/brianc/node-postgres`) |
| `react` | `19.3.1` | MIT | Meta Platforms, Inc. (`https://react.dev/`) |
| `react-dom` | `19.3.1` | MIT | Meta Platforms, Inc. (`https://react.dev/`) |
| `three` | `0.186.1` | MIT | mrdoob (`https://threejs.org/`) |

### Apache License 2.0 (`Apache-2.0`)

| Package | Version | License | Upstream / Author |
| --- | --- | --- | --- |
| `@electric-sql/pglite` | `0.5.8` | Apache-2.0 | Electric DB Limited (`https://pglite.dev`) |

---

## 2. Self-Hosted Fonts (`SIL OFL 1.1`)

| Font Family | Subsets & Weights | License | Copyright & Local License Notice |
| --- | --- | --- | --- |
| `Be Vietnam Pro` | `vietnamese`, `latin-ext`, `latin`; weights `400`, `500`, `600`, `700` (`.woff2`) | SIL OFL 1.1 | Copyright 2021 The Be Vietnam Pro Project Authors (`https://github.com/bettergui/BeVietnamPro`) — [OFL.txt](apps/web/public/fonts/OFL.txt) |
| `Lora` | `vietnamese`, `latin-ext`, `latin`; variable weight `400..700` (`.woff2`) | SIL OFL 1.1 | Copyright 2011 The Lora Project Authors (`https://github.com/cyrealtype/Lora-Cyrillic`), Reserved Font Name "Lora" — [OFL.txt](apps/web/public/fonts/OFL.txt) |

---

## 3. Bundled Dictionaries & Handwriting Assets

### Creative Commons Attribution-ShareAlike 4.0 International (`CC BY-SA 4.0`)

- **CC-CEDICT** (adapted browser Pinyin/Hanzi lexicon in `apps/web/public/pinyin/lexicon.tsv`):
  - Copyright: CC-CEDICT contributors / MDBG (`https://cc-cedict.org/`, `https://www.mdbg.net/chinese/dictionary?page=cedict`).
  - Local notice & license text: [NOTICE.txt](apps/web/public/pinyin/NOTICE.txt), [LICENSE-CC-BY-SA-4.0.html](apps/web/public/pinyin/LICENSE-CC-BY-SA-4.0.html).
  - Adaptations: removed English definitions and non-Hanzi/unsupported entries, selected simplified Hanzi, normalized `u:` to `v`, deduplicated readings, and added jieba word frequencies.

### Arphic Public License (`ARPHICPL.TXT`)

- **Arphic / Make Me a Hanzi / `hanzi-writer-data` `2.0.1`** (Unicode-sharded Chinese stroke outlines and ordered medians in `apps/web/public/strokes/`):
  - Derived from `hanzi-writer-data` `2.0.1` by David Chanin, Make Me a Hanzi (`https://github.com/skishore/makemeahanzi`), and Arphic Technology fonts (`Copyright (C) 1999 Arphic Technology Co., Ltd.`).
  - Local attribution & license text: [ATTRIBUTION.md](apps/web/public/strokes/ATTRIBUTION.md), [ARPHICPL.TXT](apps/web/public/strokes/ARPHICPL.TXT).

### MIT License (Bundled Dictionary & Stroke Runtime Assets)

- **jieba `v0.42.1`** word-frequency data by Sun Junyi (`Copyright (c) 2013`, `https://github.com/fxsjy/jieba/tree/v0.42.1`) — [LICENSE-jieba-MIT.txt](apps/web/public/pinyin/LICENSE-jieba-MIT.txt).
- **Hanzi Writer** animation and practice engine by David Chanin — [HANZI-WRITER-MIT.txt](apps/web/public/strokes/HANZI-WRITER-MIT.txt).

---

## 4. Speech, Audio Synthesis & Alignment Components

Full pinned model identities and SHA-256 verification records live in [audio-attribution.md](docs/features/audio/audio-attribution.md).

### Apache License 2.0 (`Apache-2.0`)

- **OpenCC (Open Chinese Convert)**: Simplified/Traditional Chinese conversion — [opencc-Apache-2.0.txt](docs/licenses/speech/opencc-Apache-2.0.txt).
- **Qwen3-TTS-12Hz-1.7B-CustomVoice** (Qwen team, revision `0c0e3051f131929182e2c023b9537f8b1c68adfe`): Mandarin TTS synthesis — see [audio-attribution.md](docs/features/audio/audio-attribution.md).

### Creative Commons Attribution 4.0 International (`CC BY 4.0`)

- **Mandarin MFA acoustic model `v3.0.0`** (Michael McAuliffe and Morgan Sonderegger, 2024) & **Mandarin (China) MFA dictionary `v3.0.0`** (Montreal Forced Aligner contributors): CPU forced phoneme/character alignment — see [audio-attribution.md](docs/features/audio/audio-attribution.md).

### MIT License (Speech & Audio Tooling)

- **Whisper** (Copyright (c) 2022 OpenAI): Speech recognition — [whisper-MIT.txt](docs/licenses/speech/whisper-MIT.txt).
- **Silero VAD** (Copyright (c) 2020-present Silero Team): Voice Activity Detection — [silero-vad-MIT.txt](docs/licenses/speech/silero-vad-MIT.txt).
- **Piper `en_US-ljspeech-medium`** (Rhasspy/Piper contributors, MIT repository; LJ Speech dataset in public domain): English speech synthesis — see [audio-attribution.md](docs/features/audio/audio-attribution.md).
