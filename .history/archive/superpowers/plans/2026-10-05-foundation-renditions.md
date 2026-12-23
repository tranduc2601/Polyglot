# Foundation reading rendition correction

The semantic review found Chinese1–3 readingTranslation fields containing summaries rather than complete renditions. Concrete Chinese1 defects: unit02 loses this/that component reference, unit07 Vietnamese changes completed nonattendance into "not yet", and unit10 English implies truancy through "skips school". Same-language Chinese renditions also replace the original with summaries. Start with all ten Chinese1 units; Chinese2/3 remain explicit review/correction work. Do not label these complete translations before correcting them.

The existing seed does ON CONFLICT DO NOTHING. Correcting source alone cannot fix a database already seeded. Release Chinese1 version2 additively: retain the original version1 lessons as the exact release base, provide full VI/EN renditions and source-exact ZH, and upgrade only when the current lesson and immutable actor-null revision both exactly equal that base. Lock the lesson row, retain version1, insert version2 and replace the current record in the existing seed transaction. New databases seed the current version2 directly. Unknown content/admin editions/advanced revisions remain unchanged. Repeated startup does not create more revisions. No global overwrite by ID or version-only guess.

Only reading renditions/version change. Target passages, questions/keys, vocabulary, pronunciation text, teaching examples, tasks/models and IDs remain unchanged. The running3267audio job reads its frozen JSON input/Python/model configuration; these fields/hashes stay pinned. A scratch export comparison may verify identical audio targets without writing default input or public assets. No second audio producer or source generator edit.

- [x] Read all15band outlines and actual Chinese1 dialogues/renditions; locate concrete semantic loss.
- [x] Observe source-rendition RED and existing-database release RED. Initial invalid save-fixture payload is kept separately, not counted as the release defect.
- [x] Author full Chinese1 VI/EN translations and source-exact ZH, with declared version2 release.
- [x] Apply guarded transactional source-release upgrade; verify preserved old work/progress/revisions/admin edits and replay.
- [x] Run appropriate foundation/integration/full-source/type/native checks; update audits and core ledger.
- [ ] Continue Chinese2/3 and intermediate/advanced semantic review, corrected audio publication/playback and final whole-branch/core audit.

This is a correction inside the existing learning-core goal, not a new platform module or expert framework certification. No destructive migration, user-data reset, external deployment or final completion claim.

10 October reconciliation: source/guarded release/tests/type/native/full116 and durable audit completed. Live browser remains pending after its observed old-runtime version1 RED. Chinese2/3 and final goal gates remain open; scratch audio catalog is unchanged.

10 October follow-up: all20Chinese2/3 full renditions and additive version2 releases implemented; focused7/native3/full117/type passed, real nine-flow browser passed50.5s after existing QA startup-seed replay. Source audio3267 unchanged. Intermediate/advanced anchor inspection and prior author audits are separate from expert review; full audio and final core gates remain pending.
