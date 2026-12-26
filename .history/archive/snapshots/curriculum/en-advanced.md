---
status: historical-snapshot
superseded_by: docs/curriculum/README.md
owner: curriculum
last_verified: 2026-12-19
---

# English advanced authoring audit

04 October 2026. C1 is authored and verified in this scope. Following the C2 author's terminal handoff, root completed and additively integrated all twelve planned C2 units. Its authoring, assessment corrections, actual service integration and remaining quality work are in [the C2 authoring audit](en-c2.md). This is not accredited C2 equivalence or independent linguistic certification. Both modules retain type-only imports of the contract and content types. The C1 module does not import foundation helpers or modify shared content.

`en-c1` contains 12 original units, tier 5, positions 1–12, version 1 and `en-US` audio locale. Units normally allow 40 minutes; the capstone allows 50. The readings contain 5,428 whitespace-separated English words in total, ranging from 430–477 words per unit. Each of the 73 reading paragraphs has a corresponding Vietnamese and Chinese rendition. There are 144 vocabulary slots, 84 questions, 24 productive tasks, 24 pronunciation/prosody tips, 24 teaching points with 48 translated examples, and 24 recall prompts. Revisited words are intentional; the vocabulary total is not a distinct-word count.

| Unit | Sustained task and coverage                                                                               | Reading words |
| ---- | --------------------------------------------------------------------------------------------------------- | ------------: |
| 01   | Library pilot: observed use, representation, alternative explanations and conditional recommendation      |           472 |
| 02   | Office attendance: accurate concession, aim versus mechanism and fair comparison criteria                 |           430 |
| 03   | Museum attendance: totals, denominators, visitor identity, causal restraint and negative-fronted emphasis |           451 |
| 04   | Riverside explanation: audience adaptation, consequential assumptions and bounded analogy                 |           434 |
| 05   | Festival apology: agency, responsibility, counterfactual restraint and verifiable next steps              |           448 |
| 06   | Transport proposal: opportunity cost, parallel comparison, priority and review                            |           453 |
| 07   | Building debate: rhetorical frames, implicit values, omissions and constructive critique                  |           446 |
| 08   | Learning research: unlike outcomes, method-sensitive synthesis, reporting verbs and nominalization        |           435 |
| 09   | Garden consultation: attributed stances, genuine overlap, unresolved questions and mediation              |           459 |
| 10   | Archive correspondence: conditional offers, dependencies, courteous requests and reliable records         |           465 |
| 11   | Documentary critique: intention versus effect, formal evidence, evaluative criteria and bounded judgment  |           458 |
| 12   | Pavilion capstone: source synthesis, resources, authorization, review criteria and public register        |           477 |

Each reading attributes two contrasting documents to named scenario participants as Source A and Source B. The sources are original fictional simulations, explicitly disclosed in the reading. They are not fabricated citations to real studies, institutions or policies. This format lets learners examine exactly what each source says, reconcile compatible claims, identify omissions and preserve uncertainty without depending on unseen external articles. The academic-style studies in unit 08 are likewise fictional; their outcomes are not presented as scientific findings about actual learners.

Every unit has six content-dependent choice questions and one precise typing/revision question. Questions address inference, attribution, rhetorical effect, commitment strength, unstated assumptions and decision scope. Productive tasks separately ask for extended writing and oral explanation. Writing models contain 143–170 words within a declared 120–240 range; speaking models contain 114–137 within a declared 100–210 range. Each model is specific to the case and has three localized review criteria. These are worked practice models and self-review criteria, not automatic proficiency or pronunciation scores.

The reference for the course band is the Council of Europe's [CEFR descriptor overview](https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors) and [2020 Companion Volume](https://rm.coe.int/common-european-framework-of-reference-for-languages-learning-teaching/16809ea0d4), covering reception, sustained production, interaction, mediation, linguistic/pragmatic competence and phonological control. The unit sequence and grammar choices are authored here; the reference is not a prescribed syllabus, external accreditation or a validated equivalence claim. No CEFR descriptor tables or source passages are reproduced.

Verification:

- The initial advanced coverage tests were observed RED, with all three failing because C1 authoring did not yet exist. They were later separated into three tests per band so C1 could be checked independently during C2 authoring.
- `npx tsx --test --test-name-pattern=C1 tests/en-advanced-curriculum.test.ts` passes all three C1 tests. Assertions cover real arrays and counts, stable metadata, 400–550 word readings, distinct readings, explicit source attribution/disclosure, localized fields and paragraph alignment, unique question keys/options, feasible productive models and source URLs. They do not prove translation quality, rhetorical quality or pedagogical equivalence.
- A scoped strict TypeScript check of the C1 module and advanced test passes with the installed compiler and Node types.
- The source audit made the museum denominator explicit, replaced several implausible distractors with case-related misreadings, and checked that all answer keys remain within their source claims. The capstone explicitly retains staffing dependency and displaced daytime service rather than presenting an unconditional benefit.

New audio preparation and UI integration are separate work. No audio-quality certification, blind listening benchmark, independent teacher/translation review, learner pilot, full-suite result or advanced-goal completion is inferred from these checks. No database, user runner, shared content, package, foundation module or commit was changed in this scope.
