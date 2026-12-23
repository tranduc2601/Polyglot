# U1–U12 final independent review and fix ledger

Reviewer: `/root/u1_u12_final_whole_branch_review`, the single final reviewer
(gpt-6-astra/high). Candidate: `c3501d40149413102b71205f6293336e856e0187`;
base: `4640fb76c480c82ad8fb25c917ea7d8526ed0f2c`.
Final report received 2026-10-17. Verdict: **With fixes**. No Critical findings;
five Important findings. This document records the authorized single fix pass,
not a second review. All five are resolved by the implementation and regressions
below. The U1–U12 milestone can close; the authorized follow-up queue remains.

| Finding | Ruling | Required verification |
| --- | --- | --- |
| Completed placement refresh creates an empty replacement and can downgrade the result | Important, accepted | Recover identical attempt/result and placement level after normal refresh or lost finish response; explicit retake, replay-safe issuance |
| Trailing 500ms autosave loses final-second choice/continuous input | Important, accepted | Actual browser hook, low latency, final-second choice and non-starving typing; preserve unaccepted drafts and report them; strict server deadline |
| Lexical overlap becomes irrelevant successful tutor fallback | Important, accepted | Actual handler with unavailable/failing/rejecting providers; unrelated scholarship/salary/visa questions containing lesson words never saved as successful help; structured empty evidence selection |
| First feedback hides long recording segment controls/history | Important, accepted | 65-second clip: assess 0–30 and 30–60, reload, retain both results and access to 60–65; offset-bound replay/history |
| Delayed time response adds expired time to countdown | Important, accepted | Preserve original server timestamp, delay response 2 seconds, assert conservative displayed deadline; monotonic clock, no device wall-time authority |

Minor: speaking educational feedback ignores independent explanation locale.
Accepted as a small adjacent correction while threading the segment-result props;
test English UI with Vietnamese educational messages and guides.

## Scope rulings for every declined-to-judge item

- Pending theme/global chat/rankings/curriculum/media work: valid deferral to the
  authorized P00–P11 queue. Does not satisfy those future features. Continue P00
  automatically after this milestone gate; do not stop at the old handoff.
- Every utterance's naturalness/phonetic accuracy: human accepted samples plus
  native source/WAV/alignment proofs support publication, not exhaustive auditory
  certification. Preserve that boundary; no new feedback blocker inferred.
- Physical microphones/all devices: controlled actual MediaRecorder/browser tests
  verify the exercised behavior only. No hardware-wide certification claimed.
- Grammar/proficiency/psychometric validity: current observations are bounded;
  no certification or invented pronunciation scores. Ordinary response relevance
  remains in scope and is fixed above.
- Production/multi-replica capacity: current limits are per process. No production
  capacity claim; further load/admission work belongs to the authorized queue.
- Paid providers: static adapter review only; no credential use, paid requests,
  purchase or public deployment authorized.
- Rejected historical voices, failed intermediate harnesses and old PIDs: retain
  as historical evidence. They neither invalidate newer successful checks nor
  prove a service is live now. Revalidate native ownership before runtime use.

Reviewer probes used ephemeral in-memory databases and made no source, index,
HEAD, runtime, learner-data or QA-database mutations. Recorded previous passing
suites remain genuine historical results; they did not cover these five cases.

## Verified single fix pass

1. `issuePlacement` recovers the latest completed owned result unless an explicit
   `retakeOf` identifies that result. Enrollment row locking and active-attempt
   recovery make retake replay safe. The page restores grades and exposes the
   explicit retake action. HTTP regression failed on a new attempt ID, then
   passed; native browser loses the committed finish response, refreshes twice,
   checks unchanged result/enrollment/attempt count, then explicitly retakes.
2. Save scheduling sends the first change immediately; subsequent edits coalesce
   through one in-flight write and a fixed 100ms minimum interval rather than a
   trailing debounce. Timer callbacks read the latest answer snapshot. Finish
   waits for in-flight saves; strict server deadlines remain. Unaccepted local
   drafts are retained, and the result reports unaccepted changes even if browser
   storage fails. Browser final-second/continuous-entry/rejected-save cases pass.
3. Offline curriculum replies require complete recognized teaching requests;
   retrieval alone supplies provider candidates. Provider selection accepts an
   empty evidence list as explicit rejection, which cannot fall back to the
   same unrelated candidate. Actual handler tests cover no provider, throwing
   provider and rejecting provider. The actual pinned local model rejects
   scholarship, salary and stock-advice requests containing lesson terms (422,
   no history); the dictionary question succeeds and creates one history entry.
4. Speaking command/result identifies the clip segment's start offset and sample
   index. Offset participates in replay identity; legacy offset-zero hashes and
   records remain compatible. Long clips retain controls and every result after
   feedback/reload. The 65-second PCM fixture exercises real decoding/slicing,
   0–30 then 30–60, both restored results and access to 60–65. Separate actual
   MediaRecorder tests cover capture/ownership/permission; no hardware claim.
   Educational messages and coaching now use independent explanation locale.
5. The timer anchors the server sample conservatively using measured request
   transit and the monotonic clock; resync cannot add expired display time.
   A controlled restoration of the original receive-time anchor fails the actual
   browser test: it displays 6 seconds when at most 4 remain after a 2-second
   response delay. Current code was restored byte-for-byte, then passes.

Fresh broad verification: source **156/156**, zero skip/failure, concurrency1,
117.437s; typecheck0; PostgreSQL deadline/real-lock, calendar and quota **3/3**;
actual-service learner/browser **25/25 + 13/13**; focused component/browser
**8/8** including segment history and retained drafts; actual local-provider
probe **3 unrelated rejected + 1 relevant answer**, only one history entry.
Build0 in21.00s; **6,535** canonical audio files independently match source,
new build and raw Git index blobs (1,912,998,125bytes), plus **108** other public
build files. Audio manifest remains
`c069bd3ab47024c88aff441357412f5e4cb33ba93ccdfb7395123c7707d7a546`.
No private data tracked. Exact logs are retained under ignored
`.data/task5-probes/review-*`; public acceptance summary is
[`learner-experience-evidence.json`](../learner-experience-evidence.json).

No second review or reviewer was requested. No deployment, push, purchase,
external communication, model download or database reset occurred.
