# P07 native learning contract verification

The first current run of `learning-core-native.spec.ts` ended with nine failures, native exit 1, at 2026-10-22T02:33:12Z. Three rendition cases expected the historical revision 2 while actual published source revision was 5. Six learner flows saved, reloaded and submitted writing successfully, then timed out trying to activate self-review inside collapsed short-writing criteria.

P07-RENDITION-VERSION-02 now compares the actual released version, reading text and full translation record with the current authored source. No version or translation assertion was removed. The three focused cases passed in 9.5 seconds, native exit 0, at 02:33:56Z; committed as `cf217bb0`.

P07-WRITING-CONTRACT-03 covers the remaining outdated expectations after beginner writing progression:

- Open the existing Self-review criteria disclosure before saving self-review. Actual follow-up execution passed self-review and reached history in all six courses.
- Assert that the writing portfolio has no Result column and its API exposes neither score nor result, while separately requiring the explicitly labelled typed-text match to be exactly 100%, exact=true, metric=`nfc-grapheme-edit-v1`. The intermediate run failed all six blanket bans on `100%` because legitimate match feedback was present. The assertions still require private text/checks to be omitted from history.
- Verify assessment payloads contain no answer, feedback or unit, and that productive practice, feedback and phonetic hint surfaces are absent. The intermediate full run was 8 passed/1 failed: the beginner writing model `你` also occurred as a legitimate exam choice button. The test now checks prohibited hint surfaces instead of forbidding that character in every possible exam element. Actual failed-page snapshot identifies the choice button and its question group.

Final current full nine-case run: `9 passed (50.6s)`, native exit 0, finished 2026-10-22T02:39:01Z. It exercised real owned Identity/Gateway/Learning/PostgreSQL placement, unassessed-skill status, study recommendations, private writing save/reload/submit/self-review, UI locale changes, exam answer-key withholding, grading and private history. No routes were mocked. Each run used newly registered scoped QA learners; earlier learner data was not edited by test setup.

Private receipts and logs in `.data/task5-probes`: `p07-current-native-learning`, `p07-learning-rendition-source-version`, `p07-learning-collapsed-review`, `p07-learning-current-contract-green`, `p07-learning-final-contract`. Original failure traces are retained under the output directories recorded in their receipts.

Only test contracts changed. No product code, migration, provider, timeout or quality threshold changed. Formatting and the scoped diff check pass. This is controlled installed Chrome/native QA evidence, not physical media, all-browser, capacity, AI-model or whole-goal acceptance. The three-locale/all-course browser and real model gates remain separate.
