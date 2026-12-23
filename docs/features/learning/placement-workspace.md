---
status: active
owner: backend-learning
last_verified: 2026-12-19
---

# Placement workspace

Placement now shows one question beside its original passage. Numbered navigation
and remaining time stay reachable while scrolling, including a 320px viewport.
Mobile stacks the reading and question panes. Chinese typing remains a typing
item, with composition protected when moving between questions.

## Deadline and answer recovery

The issued attempt owns its deadline and immutable questions. The display clock
starts from `/time` and advances with the browser's monotonic clock, resynchronising
on focus and periodically. Changing the device wall clock cannot extend the
server deadline. If initial time retrieval fails, answering stays disabled and
the learner can retry.

Answers save serially with an expected revision. A local draft belongs to both
the account and attempt; it is retained through connection failure. A lost
acknowledgement replays the same save without another revision. Conflicting
edits show both copies and require an explicit choice before overwriting.

At expiry, `/finish` grades only answers accepted by the server. It accepts no
new client answers. A database row lock and a post-lock `clock_timestamp()` check
prevent a request waiting across the deadline from saving a late answer.
Finalisation is idempotent, including a lost result response. An expired pending
attempt resumes with its original deadline rather than creating a new attempt.
Placement does not award lesson completion or streak credit.

## Four choices

`apps/learning/placement-options.json` contains 176 individually revised extra
options and rationales: one first reading item in each of the 162 rich lessons,
plus 14 legacy items. A source hash binds each option to the lesson ID, question
ID, prompt, original choices, correct answer and passage. Administrator changes
that alter this evidence keep their own choices. Existing issued snapshots and
published lesson content remain unchanged.

The C1 festival clarification retains the original source hash and explicitly
lists the reviewed successor hash. Both exact passages retain the same fourth
choice and answer. Further passage, question, answer or option changes still
invalidate that binding; no source-hash check is bypassed for editorial content.

Ordering varies by learner and question, so the added option is not always D.
The original correct answer stays unchanged and never appears as a key in the
issued DTO. Tests check all 176 source bindings, normalised uniqueness, the four
possible answer positions, deterministic snapshots and administrator preservation.
These structural checks do not constitute native-teacher or psychometric approval.

The installed local model generated a draft, but 117 of 176 proposals repeated an
existing option exactly; further proposals were ambiguous or unsuitable. No draft
was published automatically. Every final record was individually revised with a
reason tied to the question and source. The local model was unloaded after its
serial authoring job completed; inference and browser validation are separated
on this 16GB/4GB-GPU development machine.

## Verification

Task2 source suite: 122/122, 53.416s; typecheck passed. Native PostgreSQL deadline
and real lock-wait regression: 1/1, 3.398s. Actual Identity/gateway/PostgreSQL browser
run: 22/22, covering new placement and nine existing learning/rendition paths.
After the additional mobile sticky-navigation fix, all 15 learner tests passed,
including expired reload, lost save/result acknowledgement, account isolation,
two-tab resolution and 320px reading/question layout. Existing lesson/recording/draft/exam/audio
fixture suite: 26/26, approximately 1.2 minutes. These fixtures remain separate
from native-stack evidence.

An initial browser run failed with Identity 500 and renderer crashes while the
local inference runner occupied 5.5GB and free RAM was about 675MB. After the
completed job was unloaded, registration and browser checks recovered. This is
resource-pressure evidence, not a claim that all Identity failures were proven
to be memory errors. A later concurrent fixture/native run shared Playwright's
default artifact directory and failed with missing trace files; the final native
run uses its own artifact directory. Two new test expectations also required the
existing translated retry label and privacy-preserving 404 ownership response.

This is Task2 of the active learner-experience goal. Relevant assistant answers,
productive feedback, improved Mandarin voice, exact audio alignment and the final
whole-goal audit/review/build remain required before the goal can finish.
