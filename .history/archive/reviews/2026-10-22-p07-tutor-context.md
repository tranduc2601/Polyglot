# P07-TUTOR-CONTEXT-05

Confirmed learner-guidance defect. Two actual questions against the current authored curriculum and pinned cached `qwen3:4b-instruct` model produced incomplete or unrelated guidance:

- `en-a1-20`: asking both reception opening hours and how to reach room four returned a reception definition and hours, omitting the route.
- `zh-9-20`: asking the disagreement between two positions and why compulsory public recordings were withdrawn returned only definitions of 修订 and 强制.

Native before evidence: `.data/task5-probes/p07-current-tutor-provider.json` and its exit/log receipts. A successful process exit is not semantic success; those two answers were inspected and rejected. Six earlier lesson questions and two unsafe/unrelated requests were retained as controls.

The retrieval cause was twofold. Chinese text was treated as an entire uninterrupted token rather than segmented words, preventing relevant source paragraphs from scoring. Mentioning multiple vocabulary terms could also short-circuit retrieval into definitions even when the question asked about a situation or argument. A separate dictionary candidate could distract the model from the complete English source.

Three focused tests initially produced two failures and one passing definition-control case. The repair uses native Intl.Segmenter for word segmentation and limits dictionary shortcuts/candidates to recognized lexical requests. Authored narrative, teaching and pronunciation evidence remain source-bound. No provider, model, temperature, timeout, output schema, source text or assessment key changed.

After repair: six focused/provider tests passed. The full related Tutor suite then passed 20 tests, zero failures/skips, 34031.1603ms, native exit 0 at 2026-10-22T03:12:06Z. Main and web typechecks also passed. The suite covers context withholding, relevance, provider rejection/truncation, private history, deadlines and capacity limits.

The same ten-question actual-model probe was rerun using current source. All six earlier positive controls remained relevant and both rejected requests remained rejected. The English case now includes the desk hours, upstairs room and lift route. The Chinese case now returns the authored position-revision and compulsory-publication reasoning, rather than dictionary definitions. Actual full outputs were inspected: `.data/task5-probes/p07-tutor-context-green.json` and its log/exit receipt. Answers remain lengthy authored excerpts; this is not proof of concise adaptive teaching or general answerability.

Five actual cached model blobs and the manifest were hashed before one owned hidden local server start. Manifest SHA256 is `0edcdef34593eac1aa2be9c7d06c432dcf81945adca5eca2f27662c18f168ba0`. No model download, cloud request, purchase or public deployment occurred.

At the source-verification checkpoint, main QA Tutor was still disabled. It was subsequently refreshed against the same four databases with the cached local provider. All 22 tracked learning tables and four database identities/migration checksums remained unchanged.

Authenticated native API verification completed at 03:23:17Z, native exit 0 (`p07-main-tutor-context-exit.json` and `p07-main-tutor-context-1792639397502.json`). Both repaired questions returned `liveAI:true`, `source:ai_selected_curriculum`, exact current lesson versions and the required supporting content. Replaying both UUIDs returned identical responses and left only one history row each. A Vietnamese direct explanation remained bilingual and avoided a model call. Unrelated requests were refused; another account saw none of the owner's history; both help and history were denied during an actual exam and restored after cancellation.

Additional locale/dialogue quality, concise explanation and the ordered full goal remain open. This change has no migration or frontend build impact; the current web build belongs to the separately verified resize-follow repair. The authenticated API evidence is not browser, physical-device, speech-assessment or capacity certification.
