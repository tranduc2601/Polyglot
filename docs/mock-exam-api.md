# Source-backed mock exams

All routes are authenticated under `/api/v1`; responses are `{data: ...}` and private/no-store. Identity, UI locale and course language remain independent. Practice attempts grant no course completion, placement access or ranking credit.

## Discovery and compilation

Run `node scripts/build-testbank-index.mjs` against read-only `../../TaiLieu`, then `node scripts/verify-testbank-output.mjs`. Output stays in ignored `data/testbank`: metadata-only `index.json`, checksum-bound immutable private form JSON. Reload Learning through the owned runtime's graceful control after compilation. Existing attempts retain their frozen source content even if the catalog changes.

The measured corpus has248source files/4941form boundaries, including C2, HSK7–9 and VSTEP6. After Antigravity QUEUE26–28 source completion and QUEUE32–33 additions, all4941forms are playable:3134ready/1807partial,43668auto-gradable questions/25156unassessed tasks/0unavailable. Every source hash and immutable form checksum passed verification; partial forms retain their disclosed limitations. These are AI-synthesized source claims, not externally calibrated official examinations. Outlines and ambiguous keys are never fabricated. The original adaptive source had35authored questions; Antigravity QUEUE19/20 subsequently completed100actual numbered four-choice questions with rationales (current source SHA4aeffb4b6f851c4b18dccddc4c533994e7a8aac412a5e8a6b37097d1ebcbe8fd). Its original partial snapshot stays a regression fixture; new complete revisions enable server-gated adaptive practice. Missing keys in other source forms become unassessed tasks; conflicting keys are quarantined. Source listening transcripts without matching audio are labelled reading practice, not measured Listening.

| Method/path | Input | Output |
|---|---|---|
| GET `/mock-exams` | `q`≤160, exact `sourcePath`≤240, `language=en\|zh\|vi\|trilingual`, `page`1–100000, `pageSize`1–50 | `{revision,items,total,page,pageSize,hasNextPage,sourceCount}`; summaries contain no questions or solutions |
| GET `/mock-exams/:id` | stable `testbank-<24hex>` ID | One summary, including current revision, objective/unassessed counts, provenance and warning codes |
| POST `/mock-exams/:id/attempts` | `{requestId:uuid,revision:sha256}` | 201 answer-free immutable attempt; active attempt for this owner/form resumes with its original deadline |
| GET `/mock-attempts` | `page`, `pageSize` as above | Owner's paginated recent summaries/results |
| GET `/mock-attempts/:id` | UUID | Owned snapshot, saved answers/revision, `serverTime`, `expiresAt`, `result:null` until finished |
| PUT `/mock-attempts/:id/answers` | `{answers:Record<itemId,string>,expectedRevision:number}` | Saved answers/revision/serverTime; stale changed draft409 |
| POST `/mock-attempts/:id/submit` | `{requestId:uuid,answers,expectedRevision}` | Frozen result with objective score, source keys/rationales and complete source solution |
| POST `/mock-attempts/:id/advance` | `{requestId:uuid,expectedStage:1\|2\|3,expectedRevision}` | Adaptive attempt with the next stage or its frozen final result; uses server-saved answers only |

Issuance commands persist `(userId,requestId,inputHash,attemptId)` and replay after acknowledgement loss. Submission idempotency is per attempt plus the normalized answer payload: same answers return the frozen result, changed answers409. The submit `requestId` is validated, but is not a global command identifier. UI must not describe it as such.

Adaptive source100 runs30/40/30items. The first two source thresholds are18/30and32/40; below threshold ends the practice early. No CEFR/HSK/IRT certification is inferred. Only the active stage's questions/passages/answers are projected; future/earlier stage writes are rejected. Advance locks the owned attempt, compares the stage and saved revision, and persists its `(attemptId,requestId,inputHash)` receipt transactionally with progression or finalization. Reload/replay preserves the absolute deadline and frozen prior-stage answers. Expiry grades visited stages using the server-saved draft; unvisited questions do not become fabricated wrong answers. Adaptive clients use `/advance`; ordinary `/submit` remains unchanged for ordinary exams. Additive tables are migrated separately under `learning-mock-adaptive-001`, without editing applied migration001 or original attempts.

## Time, concurrency and limits

DB `clock_timestamp()` controls expiry after the owner row lock. Late save returns409 after persisting finalization. Expiry grades only the last server-saved answers; late client answers are discarded. Public browser time uses the returned server anchor and monotonic `performance.now`, never the client's wall-clock authority. Concurrent issuance is serialized per owner (PostgreSQL advisory transaction lock / embedded transaction queue); maximum8unexpired active forms per owner. Drafts use revision compare-and-swap. Maximum384answer properties,8000characters/value,256KiB request bodies; immutable source form reads are capped at2MiB/256objective/128subjective items.

Keys, rationale and full source Markdown appear only in an owner's finished result. An unanswered objective item is incorrect; subjective/writing/speaking tasks stay unassessed. A form with no auto-gradable items has `score:null`, never a fabricated0. Missing item-specific rationale is disclosed; full authored source notes remain available after submission.

## Web integration

`apps/web/src/mock-exam-api.ts` exports `listMockExams`, `issueMockExam`, `getMockAttempt`, `saveMockAnswers`, `submitMockExam`, `advanceMockStage`, and `listMockAttempts` using the existing authenticated transport. See that file for exact TypeScript signatures and AbortSignal parameters.

Routes: `#mock-exams[/encodedSourcePath]`, `#mock-attempt/:uuid`. Vault testbank drawers and Placement preparation expose Practice Test. The VI/EN/ZH workspace supports autosave, server acknowledgement, reload/resume, explicit local/server conflict recovery and post-submit review. No microphone starts automatically. Native browser and SQL fixtures are in `tests/native/mock-exam-live.mts`, `tests/mock-exam.test.ts`; corpus verification evidence is `docs/v3-evidence/testbank-corpus-check.json`.

Local PGlite concurrency checks do not certify production multi-node PostgreSQL behavior. Linguistic calibration, physical microphones/IME and public deployment remain separate acceptance gates.
