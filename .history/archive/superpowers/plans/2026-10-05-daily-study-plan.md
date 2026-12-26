# Daily study suggestions

Continue the authorized learning-core goal. Learning supplies read-only suggestions from the account's latest twenty enrollments, published course levels, completed lessons and due mistakes. Reading placement controls the starting band; low aggregate typing scores never demote reading placement. Scores for unassessed listening/speaking/handwriting are not invented. Existing goals remain learner-selected preferences.

For a course below/above placement, suggest opening an appropriate published course without enrolling, deleting progress or changing placement. For the right band, offer the next unfinished lesson in authored order, then the nearest higher course after completion. Previously missed material may appear as optional review even below placement. Deduplicate review by lesson and show at most three per enrollment, ordered by mistake count, oldest due time and lesson ID. No answer keys, questions, models or private drafts in the response. GET never awards activity or advances progress.

Use one Learning transaction and server database time (Asia/Saigon matches existing streak policy), with bounded enrollment/review/next-lesson results and aggregate course metadata. Add indexes supporting owner/due and course queries; no external AI/provider dependency. Account-keyed React component aborts outstanding requests on account change, labels assessed weak skills honestly, lets users choose review/new lesson/course, and provides retry independently of dashboard stats. UI locale is independent of course language.

- [x] Failing HTTP tests: placement gate, advanced placement, due deduplication/ordering, completion, account isolation, hidden unpublished material, server day and read-only behavior.
- [x] Add shared response contract, repository selection and gateway route.
- [x] Add multilingual dashboard card and browser tests for choices, delayed account response and failure/retry.
- [x] Run focused tests, typecheck, native PostgreSQL verification and record limitations. Complete-source audio remains one independent running producer; do not build or change its inputs during generation.
