---
status: active
owner: backend-learning
last_verified: 2026-12-19
---

# Daily study suggestions

Learning's authenticated `GET /v1/study-plan` supplies the dashboard card. It reads the latest twenty published, enrolled courses and returns the database server timestamp/day in Asia/Saigon, matching the current streak policy. Changing the browser clock does not choose the date or award activity. The response is advisory and read-only; it creates no attempt, enrollment, completion or daily credit.

Reading placement selects the starting band. A weak aggregate typing result does not lower that band. A course below placement leads to a published course at or above placement; an unfinished appropriate course offers its first unfinished lesson by authored position/ID. Completing a course suggests the nearest higher published course when available. If a fitting course is unpublished/missing, the response says unavailable rather than falsely declaring the learner finished. Opening a suggestion never transfers or deletes existing progress. Learners may revisit any course/lesson manually.

Due questions are grouped by owned course/lesson, with recorded mistakes summed and the oldest due time retained. At most three review lessons per enrollment are returned, ordered by mistake count, oldest due time and lesson ID. Future reviews are excluded. Earlier mistakes below reading placement remain optional review, distinct from new beginner recommendations. Only explicitly assessed reading/typing scores below the proposed 70% practice threshold appear as weak skills. Aggregate placement scores are labeled as such; no listening/speaking/handwriting proficiency is inferred. Existing selected goals remain stored and returned. Suggestions do not change them or claim a personalized AI assessment.

One Learning transaction uses parameterized owner queries and published course/language checks. It returns bounded enrollment/next/review rows plus aggregated metadata for published courses in the enrolled languages. It never transfers all reading passages, questions, answer keys, models or private drafts. The course metadata scan grows with the published catalog; no production load benchmark is claimed. Additive `learning-005` indexes cover course lessons, review owner/course/due time and enrollment owner/creation. No new database owner, provider, scheduler or queue is necessary. READ COMMITTED suggestions may refresh as edits or submissions occur; they are not transactional reservations or rewards.

The React card is keyed by account, aborts prior requests on remount, has independent loading/error/retry, and lets users choose review, the next lesson or another course. VI/EN/ZH interface copy does not alter course language. Missing content and completed content have different states. Existing dashboard stats and course/manual navigation remain available.

Evidence: HTTP missing-route RED (404), then full HTTP checks pass on PGlite and PostgreSQL 18 in an isolated disposable schema. They cover placement gating, B1 placement from an A1 enrollment, assessed/unassessed skills, next unfinished lesson, optional review deduplication/order/future exclusion, completion/next course, unpublished content, account isolation, server day, no side effects, final Chinese 9 completion and latest 20 bounds. Browser checks cover review/new/course choices, client-clock independence, locale switch, late old-account response and outage/retry.

Separate full-stack QA has been started on ports 4200–4204/Web 5196 with four newly created native PostgreSQL databases/roles. Its real Identity/gateway/browser result is still pending here; this module's HTTP principal validator is explicitly stubbed. Complete-source audio generation remains independent and unfinished. The overall learning-core goal is not marked complete by this module.

## Fresh full-stack verification, 05/10

Actual Identity/session/gateway/native PostgreSQL plus React browser flows pass 6/6in45.3s for A1/B1/C2 and Chinese 1/5/9. These use the isolated new coreqa domain DBs and six independent processes on 4200–4204/Web 5196; no request-route mock/principal validator stub in this suite. They exercise real UI placement, band-appropriate next lesson, original reading, private writing save/reload/submit/self-review, independent UI locale, key-free exam, server grade/history and metadata-only private portfolio. Fresh typecheck passes. The initial numbered-question accessible-name fixture error is retained separately and fixed in the test only. Current Docker failure, audio/listening/final audit and production/expert-review limitations remain as above.
