# F01 — complete authored questions rejected by phrasing

The previous goal turn made verified progress: current U1–U12 reconciliation and
safe availability restoration, commit b1fc6d3e. It did not complete the full goal.

Medium finding from current audit: an ordinary complete naming question such as
“Why do I use 我叫林月 for a full name?” returns 422 with AI intentionally off,
although foundationEvidence already contains the complete explanation. English,
Vietnamese and Chinese lexical paraphrases similarly miss the strict recognition
grammar. U11 requires relevant help; the user's latest direction favors authored
content over unnecessary model calls. This bounded repair uses the existing
curriculumAnswer path and adds no provider, interface, dependency or frontend.
Autonomous implementation is already authorized by project instructions.

1. Capture protected paths and original source baseline before product edits.
   Reproduce current complete-question rejection with focused tests. Record
   incomplete/unsafe/unknown questions as negative controls, not new AI answers.
2. Extend only full-request recognition for supported lexical paraphrases and
   the existing Chinese surname/full-name explanation. Preserve known-term and
   target-language requirements and reject appended/compound work.
3. Test authored relevance, requested response locale, cross-course safety,
   no provider call/paid quota reservation, idempotent history, exam and ownership
   policy. Retain existing remote handling for unrecognized/compound questions.
4. Run related and final source/type/build checks with bounded RAM. No live-data
   down migrations: no schema change. No separate lint command is configured;
   do not format or repair protected user FE.
5. Verify real browser integration on an owned isolated environment if possible;
   record exactly which long-lived runtimes contain the new backend. A Vite
   frontend refresh does not reload an already-running Tutor backend. Never
   double-open embedded learner data or terminate a foreign process.
6. Record RED/GREEN, regressions, limitations and current runtime state. Preserve
   P09/P10/N05/P11/E gates, accepted sample voices and original main user data.
