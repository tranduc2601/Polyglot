# Main curriculum and checkpoint integration on a derivative — 2026-10-26

B48 used a new copy of the validated closed main Learning backup. It published all 17 existing commands through the real publication library, then enabled the existing checkpoint/observation migrations on that copy. The catalog exposed 17 courses with 20 required lessons each. Main databases, real accounts, role assignments and feature flags were not opened or changed.

For each course, one dummy learner completed placement through server grading. Completion was then seeded as a test fixture: 13 required lessons plus duplicate/foreign IDs remained ineligible and issued no checkpoint; 14 distinct required lessons enabled a real 20-question form. These seeded completions do not demonstrate learning.

Across 34 issued forms, including alternating retakes, actual public listening assets resolved. Exam question payloads omitted answer/feedback fields, and listening payloads omitted transcripts. Correct answers were read internally only for these dummy attempts and never exported to evidence. Each first score was 65 and granted no successor; each retake scored 70 and granted the configured same-language successor, with no grant at the two terminal courses. Issue/submit replay and lost-ack answer-save replay passed; each result and skill-evidence record existed once.

Every baseline row of all 31 post-migration tables remained present after dummy flows. All 18 pre-existing enrollment release pins remained readable on their old releases. This is post-migration preservation; original-column migration preservation was verified separately by B46. The audio manifest stayed unchanged. No physical fullscreen/IME, speaking/handwriting quality, external score equivalence, native multi-node behavior or permission/TURN acceptance is claimed.

The first two attempts failed in the harness before any receipt or DB open: Windows ESM import URL syntax, then PowerShell host-probe initialization after an overly early environment clear. The corrected bounded single-worker run exited 0 (archive 87294698058c0f47); failure archives 866bdb8b9c468372 and35dbcc71b3165234 remain retained. These are harness corrections, not product RED/GREEN bug fixes.

Fresh source hashes still match all 525 selected B43 inputs, so the unchanged whole suite/build was not repeated. Fresh main root/time/catalog HTTP checks pass at5174, but main still serves169published lessons with0checkpoint-capable courses while explicit publication authority is pending. Main activation remains separate.

Evidence: D:/Desktop/t-i-2/polyglot-workspace/backlog-20261025/checkpoint-B48-evidence.json and main-checkpoint-B48-integration.json. Recovery of private P09/P10 QA remains blocked as described in private-qa-recovery-2026-10-26.md.
