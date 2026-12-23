# POLYGLOT-FULLSTACK-V2

User specification: four tasks in the 27/10/2026 Goal. Execute inline with autonomous design authority; do not request intermediate approval. Preserve the full acceptance scope and keep external acceptance distinct from implementation.

## Design and invariants

- TaiLieu is an immutable input. Recursively enumerate Markdown without following links; stable IDs and SHA-256 provenance allow reproducible rebuilds. Write generated artifacts only under this implementation repository. Treat Markdown as text, never executable HTML or filesystem links.
- A server-owned catalog exposes bounded, paginated discovery by language, level, six topic pillars and skills. Return summaries in list responses and content on demand. Do not transfer the entire corpus to the web bundle.
- Selected packaged teaching units become complete lesson data with provenance, not counts masquerading as published lessons. Integrate through the existing course/version/access model; preserve historical attempts and authored revisions. Keep the lesson listing bounded.
- Placement has ordered listening, reading, writing and speaking sections. Existing local WAV files must be verified. Server owns answers, scores, attempt identity, deadlines and duplicate handling. Skipped/unavailable speaking has no invented score. Typing and handwriting stay separate; recommendations prioritize measured weaknesses without treating missing evidence as weakness.
- Every public lesson exposes word/character writing drills derived from its own vocabulary; individual Han characters carry trustworthy pinyin/meaning/stroke metadata, separately from paragraph tasks.
- Spatial design: retain the globe as the focal point, one open learning deck with a direct resume action, quick vocabulary audio and language controls, one compact control pill. Use existing fonts/icons/lifecycle helpers. Navy #070B14, cyan #38BDF8, amber #F59E0B; glass uses the user's exact alpha/gradient/blur/border. Browser glass is a web approximation. Preserve reduced-motion, Basic escape, keyboard focus and mobile containment. Product controls take precedence over generic marketing AIDA, randomized layouts or GSAP prescriptions in the requested design skills.
- No changes to Group A style.css, layout-repairs.css or learning-tools.css; preserve all existing dirty files. No paid calls/public deployment/foreign process termination.

## Task 1 — vault and lesson expansion

Files: scripts/build-tailieu-vault-index.mjs; packages/contracts/vault.ts; apps/learning/vault.ts; apps/learning/app.ts; apps/web/src/api.ts; generated data/vault artifacts; focused tests.

- [x] Write and run failing tests for recursive indexing, stable IDs, multilingual classification, exact taxonomy, provenance, symlink handling, query/filter intersection, bounds and disjoint pages.
- [x] Implement compiler and learning-service routes GET /v1/vault, /v1/vault/:id, /v1/courses/:id/supplemental-lessons; typed API functions/hooks with AbortSignal.
- [x] Compile selected complete units, integrate actual lesson retrieval/learning and bounded course discovery without rewriting history.
- [x] Build actual corpus, inspect counts and classification/lesson coverage; run focused tests and npm run typecheck (exit 0).
- [x] Write synchronized B/C bridge checkpoint before Task 2.

Task1 evidence: docs/v2-evidence/task1.json. Rulings: supplements are explicitly optional, with separate completion storage; install only into published courses/languages and refresh on published-course membership change. Existing release pointers and mandatory lesson requirements are not rewritten. The user's autonomous authority governs this additive local implementation; provider/editorial certification and main runtime activation are not inferred.

## Task 2 — four skills

Files: contracts and learning placement/diagnostic modules, existing audio integration, api.ts; focused placement integration tests. Inspect and reuse existing placement persistence/access/timing before edits.

- [x] Pin failed tests for both EN/ZH section order, four-option reading, real WAV listening, separate typing/handwriting, optional speaking, result breakdown, owner isolation/replay and no answer leakage.
- [x] Implement sections and scoring/recommendation data; wire backend and typed frontend contract for Antigravity.
- [x] Run focused tests and npm run typecheck (exit 0); update bridge B/C.

## Task 3 — character and word drills

Files: packages/contracts/index.ts; learning publicLesson mapping and a focused writing-drill helper; tests.

- [x] Test all lesson outputs, single-character expansion/pinyin/stroke metadata and paragraph-task separation.
- [x] Implement shared public lesson enrichment including historical lesson versions; verify no guessed character pronunciation/meaning.
- [x] Run relevant tests and npm run typecheck (exit 0); update bridge B/C.

Tasks2/3 evidence: docs/v2-evidence/task2.json and task3.json. Temporary Group A compiler failures were logged and independent Task3 continued under the user's fallback rule; final global typecheck0 after Group A correction. Ruling: commit these coupled DTO/projection changes together; retain and adopt the concurrent type re-export facade required by Group A, while leaving all Group A TSX/CSS unstaged. New placement defaults v2; v1 fixtures explicitly preserve historical behavior. Paid pronunciation remains off, ASR is not a phoneme score, and handwriting recognition/calibration is not fabricated.

## Task 4 — direct spatial UX

Files: existing cinematic-landing, spatial-language-hub, spatial-portal, spatial-dock, spatial-world/scene and cinematic.css only as needed.

- [x] Audit current controls and data flow before changing them; inspect screenshots and preserve existing code.
- [x] Implement direct deck/pill/quick actions and exact glass/backdrop layers. Keep meaningful selection controls interactive and decorative canvas noninteractive.
- [x] Verify desktop/mobile, anonymous/enrolled, direct resume, vocabulary playback, language selection, subpage background, focus/escape and reduced motion. Run npm run typecheck (exit 0), build and affected lifecycle checks.
- [x] Synchronize bridge and state/work journal; requirement-by-requirement final audit. Mark Goal complete only when all four tasks have authoritative evidence.

Task4 evidence: docs/v2-evidence/task4.json. Final fresh-context review and one repair pass: docs/v2-evidence/final-review.md. Acceptance matrix: docs/v2-evidence/completion-audit.md. Ruling: retain and locally commit the existing Group B spatial prerequisites alongside the new Task4 delta so the feature's helpers/assets remain available; pre-task tracked diff is retained for attribution. Keep Group A source/CSS edits separate. Keep feat/platform without merge/push/deployment under the user's autonomous no-confirmation authority.

## Review focus

Mixed-language metadata must not classify every resource as English; broad levels need transparent inference. Unsupported Markdown unit shapes must be reported instead of silently counted as runnable lessons. Missing generated data must produce a controlled service response. Learner-controlled input must not reveal host paths or answer keys. Late fetch/recording results must not cross account/route boundaries.
