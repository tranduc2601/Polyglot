# Learning Core Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for root-owned integration; use dispatching-parallel-agents for the already dispatched independent handwriting, input and audio domains. User has authorized autonomous implementation without intermediate approval. Steps use checkbox syntax.

**Goal:** Deliver usable English and Mandarin learning from basic through advanced, dependable sample audio, authentic animated handwriting and browser Pinyin input.

**Architecture:** Keep the existing service and database ownership. Add versioned curriculum JSON and productive work to Learning; serve prebuilt local teaching assets from Web. Integrate independent input/handwriting/audio components without replacing accounts or history.

**Tech Stack:** Existing Node/TypeScript/React/PostgreSQL, Hanzi Writer 3.7.3 + data 2.0.1, CC-CEDICT/jieba, sherpa-onnx/Kokoro CPU preparation.

**Spec:** `docs/superpowers/specs/2026-10-03-learning-core.md`.

## Global constraints

- Existing lesson IDs, immutable attempt snapshots and learner data are preserved.
- UI locale, explanation locale and target language remain independent.
- Input dictionaries are general; no exam keys/hints in issued assessment payloads.
- Synthetic audio and unreviewed productive work have honest provenance/status.
- No paid API, publication or shutdown of a user's running development server.

## Review focus

1. Native IME, caret and candidate operations must not duplicate characters or swallow English spaces.
2. Strokes must animate in the correct glyph coordinates on scaled/touch canvases and clean up event listeners.
3. Audio manifests must match generated files and avoid remote/browser-voice dependencies for covered Mandarin text.
4. New curriculum must be additive, assess the stated objectives and not lock advanced units behind the legacy two-level diagnostic.
5. Productive drafts and private history must check account ownership, preserve version and recover on reload.

## Task 1 — Input and handwriting

Files: `apps/web/src/chinese-input.tsx`, `packages/contracts/pinyin.ts`, dictionary assets/generator/licenses; `apps/web/src/handwriting.tsx`, `scripts/prepare-strokes.mjs`, public shards/licenses; root integrates `workshop.tsx`, `lesson.tsx`, `community.tsx`, shared styles.

- [x] Domain tests RED: general dictionary conversions/caret/native composition, ordered glyph data/animation/coordinate mapping.
- [x] Implement the two independently owned components and assets.
- [x] Integrate `ChineseInput` only for Chinese target fields and `Handwriting` into Workshop; preserve modes and account scoping.
- [x] Run targeted tests, typecheck and actual browser scenarios; record evidence and commit verified changes.

## Task 2 — Sample audio

Files: `scripts/prepare-audio.py`, `scripts/prepare-audio.mjs`, `scripts/audio-models.json`, `scripts/export-audio.ts`, `apps/web/public/audio/manifest.json`, `apps/web/src/audio-sample.tsx`, `docs/local-audio.md`.

- [x] Generate input `{id,language,text}` from published passages and vocabulary, deduplicated by language+text.
- [x] Verify checksums/licensing and produce valid local WAV files using the pinned persistent CPU model process.
- [x] Test missing/mismatched file and resume handling, then integrate manifest-first playback with clear unavailable state.
- [x] Verify Chinese audio playback without installed Chinese browser voice and commit verified changes.

## Task 3 — Curriculum and diagnostic

Files: `apps/learning/curriculum/{index,en-a1,en-a2,en-b1,en-b2,en-c1,en-c2,zh-1,...,zh-9}.ts`, `content.ts`, contracts and schemas, `repository.ts`, `apps/web/src/learning-unit.tsx`, `study.tsx`, lesson integration and curriculum tests.

- [x] Add failing coverage and learning/placement tests for real multi-band units, version preservation, advanced recommendations and no leaked keys.
- [x] Author original graded units against the spec, with explicit objectives, models and rubrics; independently audit pedagogical coverage.
- [x] Add optional rich unit contract/schema and renderer without changing legacy JSON.
- [x] Sample the diagnostic across difficulty bands and record assessed versus unassessed skills accurately.
- [x] Generate all new lesson audio, run source/asset audits and end-to-end placement-to-learning flows; commit verified changes.

## Task 4 — Productive work and completion audit

Files: Learning additive migration/repository/endpoints, contracts, unit UI, work/history tests and `docs/learning-core-report.md`.

- [x] Write failing ownership, version, concurrent save/retry and reload tests for writing/speaking practice records.
- [x] Persist private work and explicit draft/submitted/self-reviewed/provider-reviewed state; never imply a reliable speaking score from speech-to-text alone.
- [x] Exercise integrated beginner/intermediate/advanced learning on supported native runtime; preserve existing accounts/volume. Rebuilt Docker remains unavailable under the explicitly recorded binding-spec ruling.
- [x] Audit each spec requirement and curriculum band; update state/ledger/report with remaining gaps. Mark the goal complete only after all required work is achieved.

05 October reconciliation: checked source/domain steps above have their RED→GREEN evidence in the [current core report](../../learning-core-report.md), [input audit](../../pinyin-input.md), [stroke audit](../../handwriting-practice.md), [native runtime audit](../../learning-runtime-check.md) and [coverage audit](../../curriculum/core-coverage.md). They are implemented steps, not completed/committed whole tasks. Source authoring is complete; independent pedagogical review remains unchecked. Native full-stack six flows pass; rebuilt Docker verification remains unavailable due its recorded runtime failure. Do not skip the remaining asset/review/build/commit/completion gates because source tests pass.

10 October ruling against the binding spec: supported local runtime is verified using native PostgreSQL and real Identity/gateway/Web (latest9/9). The additional rebuilt-Docker plan check stays unavailable and honestly reported; fixing the external Docker Desktop installation is not a prerequisite for this learning-core goal when the required supported-runtime flows pass. No Docker success or release readiness is inferred. [Requirement reconciliation](../../learning-core-completion-audit.md) records the rationale, cost and still-open audio/review/build/commit gates.


10 October final reconciliation: implementation commit `55e01349bbd097c070b9b611ec5b3eec9b5b8eeb` delivers all scoped steps. Full118/type/native release3/native duplicate-ID1/input10/stroke4+4/audio native7/tooling12/complete3267verify/native23WAVplayback/build/all-built-asset checks pass. Fresh whole-branch review and same-review inspection resolve all findings. [Final delivery](../../learning-core-delivery.md) and [review](../../learning-core-review.md) state sampling/expert/device/Docker/cloud/production limits; no whole-platform public-launch claim. Task may stop after final records and goal status are saved.
