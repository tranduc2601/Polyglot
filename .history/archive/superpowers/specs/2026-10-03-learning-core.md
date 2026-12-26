# Learning core: basic through advanced

User objective: usable English and Mandarin study from basic to advanced, with dependable Mandarin audio, genuine stroke demonstrations and Latin-keyboard Pinyin input. This is an active implementation goal, not completed by a small demonstration or by course labels.

## Curriculum and evidence

English follows the six CEFR bands A1–C2. Mandarin follows progressive beginner, intermediate and advanced communication informed by GF0025-2021 (three bands, nine levels). These are authoring references, not claims of accredited equivalence or exam certification. Framework references: [Council of Europe](https://www.coe.int/en/web/common-european-framework-reference-languages/level-descriptions), [Chinese Ministry of Education](https://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202103/t20210329_523304.html).

Proposed authoring scope: twelve English units per band and ten Mandarin units per level, plus the preserved seven legacy lessons. Counts are planning targets; coverage and quality determine completion. Each new unit needs a specific communicative objective, original graded reading/dialogue, tri-locale teaching notes, examples, vocabulary, comprehension and form questions, audio, productive writing/speaking prompts, worked model and self-review rubric. Advanced units must include sustained argument, inference, register and source evaluation rather than replacing easy vocabulary with longer words. Independent tasks and feedback must actually exercise the objective. Titles alone are not coverage.

Published legacy IDs, versions, enrollments, revisions and attempts remain unchanged. New content is additive. Unit assessments retain server grading and immutable snapshots. Productive tasks are portfolios with explicit review state; neither browser recognition nor a self-review checklist is a certified proficiency score. Diagnostic questions sample increasing difficulty and have no teaching hints in their issued payload. Recommendations use the diagnosed skills and completed work without blocking voluntary revision.

## Audio

Static, locally generated Mandarin/English audio is prepared before runtime; no paid provider or browser Mandarin voice is required for covered content. Prefer the Apache-2.0 Kokoro v1.1 Chinese model with official sherpa-onnx distribution and pinned checksums. Piper huayan is excluded because its published dataset license is unknown. Synthetic provenance and pending listening review must remain visible in tooling/records. Output manifest records source text, language, voice, model, content hash, WAV hash and duration; resumed generation verifies existing files and cannot silently reuse mismatched audio. An unavailable clip must not be advertised as playable.

## Writing and input

Hanzi Writer 3.7.3 and its Arphic-licensed data 2.0.1 provide local ordered strokes, animation and practice. Bundle data by Unicode shard and expose missing-character errors. Demonstration must visibly animate strokes, support replay, and use the glyph coordinate system for pointer/touch input. Assisted practice and from-memory practice have separate labels. Preserve user drafts, retry and switching behavior; do not retain the fabricated three-glyph template as the active interface.

Browser Pinyin input uses a complete local CC-CEDICT simplified lexicon ranked with MIT jieba frequencies. It must handle nihao / ni hao, tones, ü/v, apostrophes, caret insertion, candidate choice, punctuation and native IME composition without relying on OS configuration. Enable it only where the target language is Chinese. The dictionary must be general and must never receive an exam answer as a candidate shortcut. Show/hide teaching help independently from necessary input controls.

## Architecture and verification

Learning owns curriculum, diagnostic and productive-history data. Audio/stroke/dictionary files are public teaching assets; exam keys and private work are not public assets. React uses the existing gateway; every saved work item checks ownership and pins content version. DB changes are additive, restart safe and transactionally idempotent. Existing accounts and PostgreSQL volume are preserved; no native or Docker runner belonging to the user is terminated.

Completion requires a documented coverage audit, real audio playback, animated stroke and scaled/touch practice tests, Pinyin composition/caret tests, enrollment/placement-to-learning flows and grade/history/reload tests on the supported local runtime. Run native database tests separately from heavy browser tests due to the unresolved Windows Vite/PGlite resource crash. Load capacity and expert linguistic review remain distinct evidence; do not manufacture them from functional tests.
