# Remote Tutor response integrity

Execute inline under existing autonomous authorization; no new agents or early P11 review. Goal: never publish/store truncated, intermediary, refused or malformed remote lesson output as an accepted answer; preserve valid legacy multi-message text and owned-document semantics. No provider activation/model/credential/grade/schema/runtime change.

Official source fetched24/10/2026: [Response reference](https://developers.openai.com/api/reference/resources/responses/methods/retrieve) (public Markdown variant cached in ignored `.data/tutor-response-integrity-20261024`). Returned assistant messages have completed/incomplete status and optional commentary/final-answer phase; reasoning/refusal are separate output types. Fetch used public documentation only, not model endpoints.

## Boundaries

- Add a small shared `provider-response.ts` reader/parser for the existing remote lesson/document adapters. Limit accepted response bodies to64KiB, reject invalid UTF8/JSON without echoing raw content, cancel unsuccessful reads, respect the existing provider AbortSignal. No automatic retries or new dependency.
- Require completed parent/message state, assistant role, no parent error/incomplete details; accept only requested text output and ignored reasoning metadata. Strip commentary; when explicit final-answer messages exist, use those, otherwise preserve completed unphased legacy messages. Never render reasoning/private metadata. Refusal yields no owned-document answer and an unavailable lesson response. Do not promise semantic accuracy from envelope validation.
- Preserve existing12000lesson/14000document text limits and document citation/fullySupported validation. Make old positive mocks match the documented returned envelope; do not loosen tests, hints or authorization.
- Remote provider faults/invalid response must be unavailable validation, not a claim that a relevant learner question is outside the lesson. Keep correct curriculum fallback, quota429, exam403 and provider circuit/backpressure. An open circuit also remains unavailable. Do not refund already reserved remote attempts.
- Protect unrelated FE and user files; QA remains AIoff. Hardware/provider quality, N05/P11/E, billing/distributed concerns stay open.

## Execution

- [x] RED: incomplete parent/message accepted, commentary mixed into answer, refusal mixed with text, oversized response and late cancellation; actual API must not persist partial answers.
- [x] Implement reader/parser and wire both adapters; propagate sanitized localized503without breaking fallback or quotas. Fix only realistic positive transport fixtures as required.
- [x] GREEN: complete final/unphased multi-message/document answers, no reasoning/commentary leakage; invalid output/no history, conservative admission, circuit and exam behavior; bounded streams/cancellation and generic errors.
- [x] Run meaningful affected/full checks, final types/build, native Tutor/caption admission regressions if their fixtures change; retain failed receipts and protected hashes. Commit only owned paths and update root/product evidence, not release acceptance.

## Execution notes

Initial RED fixture had an unfinished synthetic stream that the old unbounded JSON reader never finished. The exact owned test worker was identified by command and creation timestamp, then stopped; no QA/user process was stopped. The corrected fixture closes after100ms unless cancelled, preserving the meaningful late-response rejection assertion. Complete RED:8tests/2pass/6fail, including actual200instead of503for incomplete output.

First implementation8/8; expanded affected set23/23, including shared admission, saved-document scope and remote curriculum bypass. Positive transport fixtures only gained the documented completed parent/message and assistant role; assertions were not loosened. Native policy8/8and both observed row-lock cancellation cases passed with zero external calls and conservative reservations; disposable database dropped, original database OIDs retained.

Self-audit found the initial invalid-UTF8 fixture was also malformed JSON, so it could pass without proving strict decoding. Replaced it with an otherwise valid envelope containing an invalid byte inside the answer string. An isolated legacy Response.json() reproduction accepted it with a replacement character, proving the distinction. Retain this strengthened fixture and final green evidence. No semantic/provider-quality claim follows from these transport tests.

The first full suite (587tests/583pass/2fail/2existing skips) exposed an actual regression in the initial service catch: it mapped optional local-provider failures on unrelated questions to503instead of the existing422context miss. The unspecified injected-provider load case also detected this mapping error. Kept both old assertions and limited the new503/circuit handling to remote providers, matching this task scope. Re-run the unchanged relevance tests, affected suite and full suite after that correction.

Final verification: affected29/29plus unchanged load2/2; full source587tests/585pass/0fail/2existing native-clock skips,436028.3403ms. Native Tutor8/8plus both observed lock/cancel cases rerun after the final service correction; original database OIDs retained and only generated DB dropped. Types0/build0/23.00s,1624.81kBchunk and existing chunk/callback notices. All89protected user paths and the external manual checklist retain exact hashes. No provider activation, real model call, QA restart, original account/grade reset or new schema; release gates remain open.
