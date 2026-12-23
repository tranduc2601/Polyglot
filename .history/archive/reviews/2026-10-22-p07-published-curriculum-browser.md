# Current published curriculum browser verification

The owned native stack exposes 17 canonical courses, each with 20 published required lessons. Current tests use installed Chrome 155.0.8059.85, software rendering and one worker, real Gateway/Identity/Learning/PostgreSQL services and newly registered QA learners. No lesson/API routes are mocked.

`curriculum-published-native.spec.ts`: 17 passed, 0 failed, native exit 0, 1.8 minutes, finished 2026-10-22T02:41:03Z. Each course verifies all 20 published references, then opens its actual first and last lessons in English, Vietnamese and Chinese UI/explanation locales: 34 distinct lessons and 102 language combinations. Checks include authored version/text, translated page heading/navigation/objectives, full reading translation and explanation, unchanged course-language reading, and locale persistence after reload. This does not represent all nine independent UI/explanation locale pairings per lesson.

`curriculum-admin-published-native.spec.ts`: 1 passed, 0 failed, native exit 0, 5.7 seconds, finished 02:41:49Z. The existing owned QA administrator sees all 17 current head-revision-2 releases, 20 required selections each, exact framework/blueprint metadata and current release history. Before/after release API responses remain identical. Anonymous access returns 401 and a fresh authenticated learner returns 403 for release administration. No publish, restore, lesson import or role mutation occurs. Administrator credential values remain private and trace recording is disabled for this test.

Private receipts/logs: `.data/task5-probes/p07-published-all-course-locales-exit.json` and `p07-published-admin-access-exit.json`, with their recorded output directories. These runs precede the narrowly scoped audio resize-follow fix, which has its own current 42-case audio regression and build/typecheck evidence.

Canonical whole-course completion and current Tutor/model integration remain separate P07 gates. These controlled results do not certify human pedagogy, external exam scores, physical mobile devices, browser-engine coverage or production capacity.
