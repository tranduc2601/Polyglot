---
status: historical-snapshot
superseded_by: docs/curriculum/README.md
owner: curriculum
last_verified: 2026-12-19
---

# English C2 authoring — twelve-unit checkpoint

04 October 2026. All twelve authored units are now integrated additively in the curriculum index. This is a functional authoring/integration checkpoint, not an accredited C2-equivalence claim or independent pedagogical certification. The catalog now contains 112 new units plus the preserved seven legacy lessons: English A1–C2 has 72 new units, Mandarin 1–4 has 40.

Root continued from the five existing units after the previous author ended. The first five additions develop denominator-sensitive source evaluation, mediation without imposed motives, negotiated dissent, narrative closure and principled counterargument. Each uses two explicitly fictional source documents, a sustained original reading and seven aligned paragraphs in English, Vietnamese and Chinese.

| Unit | Specific practice                                                                                           | Reading words | Writing model words | Speaking model words |
| ---- | ----------------------------------------------------------------------------------------------------------- | ------------: | ------------------: | -------------------: |
| 06   | Separate respondent rates, documented proportions, unknown outcomes and causal claims                       |           648 |                 224 |                  179 |
| 07   | Preserve conditional willingness; distinguish textual interpretation from a new mediation proposal          |           665 |                 229 |                  171 |
| 08   | Retain dissent while negotiating a bounded trial, observable safeguards and a fresh continuation decision   |           676 |                 238 |                  178 |
| 09   | Distinguish a character's certainty from reader evidence; compare closure and grounded ambiguity            |           681 |                 237 |                  175 |
| 10   | Reconstruct the strongest opposing argument, challenge its access assumption and revise a conditional claim |           683 |                 244 |                  176 |
| 11   | Preserve the scope, substantive conditions and attribution of a commissioned recommendation                 |           683 |                 241 |                  176 |
| 12   | Reconcile access aims with staffing limits, acknowledge displaced provision and specify review              |           687 |                 244 |                  190 |

Across all twelve units: 7,749 English reading words, 84 paragraphs per rendition, 144 vocabulary slots, 84 questions and 24 productive tasks. These are slots, not a distinct vocabulary total. Readings range from 590–687 words. All models fit their declared writing range of 210–300 words and speaking range of 150–250 words. Units 06–12 each have twelve distinct vocabulary entries, six three-option interpretation questions, one phrase-level typing item, two teaching points with two translated examples, two prosody guides, two productive tasks with three localized criteria each and two retrieval prompts.

## Current checks and corrections

- The full-course tests were observed failing at five rather than twelve units before these additions. They remained required and were not weakened. They pass after units 11/12 and the assessment corrections below were completed.
- Separate authoring checks exercise the existing drafts before the full-count gate can pass. Observed failures caught Chinese prose inside a Vietnamese reading/explanation and an assessment prompt dependent on a vocabulary list hidden during exams. Those defects were corrected at source and their regressions pass.
- A prompt-word-count regression caught a four-word answer described as five words. The item now asks for the four-word phrase `can reduce discretionary allocation` using the issued passage.
- C1/C2 and dedicated C2 checks pass 12/12. Completing the count gate exposed two earlier two-word answers; they now construct four/three-word phrases. A new regression caught complete answer phrases already written in the five older typing prompts. Those items now reconstruct grammatically constrained phrases from unordered words rather than copy a provided answer. The source audit found no Chinese prose contaminating Vietnamese localized fields in these English units. This language check is scoped to this English module; Mandarin teaching notes may legitimately quote target-language terms.
- All twelve units retain paragraph alignment and feasible productive models. Source A/B questions were checked against the authored passages. These are author/structural checks, not an independent native-speaker translation review, a learner pilot or a framework-equivalence validation.
- TypeScript and the web production build pass at this checkpoint. The current full-suite result and outstanding failures are recorded in [learning-core-report.md](../../.history/archive/learning-core-report.md).

## Remaining work

C2 is integrated after observedRED→GREEN catalog/placement checks. The real Learning service on PGlite now tests placement using authoredA 1–C2 passages, capstone access and exam grading/history, hidden teaching in exam payloads, and reloading a private versioned capstone draft. This replaces the earlier synthetic level 6 diagnostic fixture. It is not calibrated CEFR scoring or real-PostgreSQL/full-stack evidence. The 2284-text batch has now finished:1846 reused and 438 new, including220C2/218Mandarin4 texts. Independent native verify-only passes 2284/2284 in 66.52 seconds. ActualC 2 passage playback with empty browser voices, speed change and stop also passes. The 2,478-text Mandarin 5 batch has since completed and independently verifies in 70.61s; actual new Mandarin 5 playback passes. The next 2,663-text export adds 185 Mandarin 6 targets and is preparing in the single hidden background worker documented in [local audio](../../.history/archive/snapshots/local-audio.md). Independent pedagogical/listening review and the goal's other Mandarin/runtime/history requirements remain outstanding.

The new production LessonPage browser fixture loads the actual C2 capstone with its full reading and Vietnamese rendition, verifies UI-language independence, saves/reloads its writing model as a test draft and checks that exams remove teaching/model/translation controls. Its HTTP responses remain fixtures; it does not claim native full-stack or human microphone evidence.
