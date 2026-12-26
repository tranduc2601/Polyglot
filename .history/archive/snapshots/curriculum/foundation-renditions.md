---
status: historical-snapshot
superseded_by: docs/curriculum/README.md
owner: curriculum
last_verified: 2026-12-19
---

# Full foundation reading renditions

10 October 2026. Chinese 1–3 now have thirty complete Vietnamese/English reading translations and Chinese renditions identical to their target passages. The previous fields contained summaries: Chinese1unit02 lost the this/that component contrast; unit07 Vietnamese changed completed nonattendance to “not yet”; unit10 English invented truancy with “skips school”. Chinese 2/3 omitted speaker turns, the final “do not arrive too early”, the map responsibility, actual 河边/河旁 filename distinction and many other clauses. All thirty passages were reviewed against the new complete renditions. Target dialogues, questions, keys, vocabulary, example/audio text, models, tasks and IDs remain unchanged. Localization presence in the structural audit does not prove semantic completeness.

Chinese 1–3 are now source version 2. Each `zh-1.ts`/`zh-2.ts`/`zh-3.ts` retains its exact original version 1 release as `initialLessons`; each matching renditions module applies full translations. `seed-revisions.ts` declares all thirty release pairs. Existing startup upgrades a lesson only if its current JSON and the immutable actor-null version 1 revision both exactly match that original source. It locks the current row, inserts version 2 additively and updates the current record in the existing transaction. New databases seed version 2 directly. Admin editions, higher versions and unknown prior contents are preserved. Old version 1 work, progress, revisions and pending examination snapshots remain intact; grading those snapshots continues to use their original content. Repeat/concurrent startup does not create duplicate revisions.

The guard also skips a lesson if any higher revision already exists, even when
the current record still points at the original version 1. A real database RED
reproduced SQL 23505 on an existing administrator version 2; startup would abort
the whole seed transaction. The new guard preserves both that history and its
current version 1 rather than overwriting or colliding. Focused 3/3 passed3.800s,
native PostgreSQL 3/3 passed1.665s, and the latest full 117/117 passed 54.511s,
terminal 0; typecheck passed after this source change.

Meaningful source and existing-database RED→GREEN are retained in ignored QA logs. Focused source/integration 8/8 passed 7.906s; enhanced concurrent-release/private-work/pending-exam checks2/2 passed4.283s on PGlite, and 2/2 passed2.110s against native PostgreSQL 18.3 in a disposable owned schema. Full npm suite 116/116 passed 61.198s; typecheck passed. These are 05 October results. Fixture mistakes (save status/column/options) were corrected before claiming native proof and are recorded separately.

A fresh 10 October Chinese 2/3 source/release regression observed two meaningful RED failures, then focused 7/7 passed4.268s and native PostgreSQL 3/3 passed1.956s. The native test restores old versions for one lesson per band and verifies all three upgrades, retained exact version 1 revisions, preserved private work/progress/pending exam grading and skipped admin/unknown editions under repeated/concurrent seeding. Full npm 117/117 passed 54.882s, exit 0; typecheck passed. One intermediate test fixture incorrectly required a translation to mention the two filenames in source order; it was corrected to assert the actual faithful English “wrote 河旁 instead of 河边”, retaining the full filename distinction.

Both scratch audio exports are byte-identical to the frozen/default 3267 catalog, SHA256 `6DAAA5FF60EFF83A180AEC61D0B90A01DE844461C27F69B043F415AC13814FAB`; no target audio was changed by this release. The first Chinese 1 live test failed on old version 1 before restarting owned QA, then one incorrect exact-label locator timed out; the accessible combobox selector corrected that test fixture without a product change. Native full-stack 7/7 then passed 47.4s. Adding Chinese 2/3 live tests reproduced their old version 1 RED. Replaying the normal repository startup seed against the same guarded owned Learning database upgraded both without replacing databases, resetting data or stopping learner processes. Latest full-stack 9/9 passed 50.5s: all three foundation reading renditions switch through EN/VI/ZH with unchanged target language and UI English, plus six original actual Identity/session/gateway/PostgreSQL learning flows. No route mocking.

A complete-source rendition-shape inspection finds exact source-language renditions in all 162 units. Intermediate English B1/B2 translations merge paragraphs; direct source/rendition anchors show complete text, so paragraph-count inequality alone is not treated as semantic failure. Previous source-specific author audits remain the evidence for other bands; this inspection is not an independent expert review of every sentence.

This is authored translation review and tested data preservation, not independent expert linguistic accreditation. Related: [source coverage](core-coverage.md), [correction plan](../../.history/archive/superpowers/plans/2026-10-05-foundation-renditions.md), [core evidence ledger](../../.history/archive/learning-core-report.md).
