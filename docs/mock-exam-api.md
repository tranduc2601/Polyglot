# Source-backed mock exams

All routes are authenticated under `/api/v1`; responses are `{data: ...}` and private/no-store. Identity, UI locale and course language remain independent. Practice attempts grant no course completion, placement access or ranking credit.

## Discovery and compilation

Run `node scripts/build-testbank-index.mjs` against read-only `../../TaiLieu`, then `node scripts/verify-testbank-output.mjs`. Output stays in ignored `data/testbank`: metadata-only `index.json`, checksum-bound immutable private form JSON. Reload Learning through the owned runtime's graceful control after compilation. Existing attempts retain their frozen source content even if the catalog changes.

The measured corpus has245source files/4881form boundaries, including C2, HSK7–9 and VSTEP6. These are AI-synthesized source claims, not externally calibrated official examinations. Outlines and ambiguous keys are never fabricated. Current source `testbank-adaptive-placement-suite-100q.md` declares100questions but authors35; its imported form remains explicitly partial. Missing keys become unassessed tasks; conflicting keys are quarantined. Source listening transcripts without matching audio are labelled reading practice, not measured Listening.

| Method/path | Input | Output |
|---|---|---|
| GET `/mock-exams` | `q`≤160, exact `sourcePath`≤240, `language=en\|zh\|vi\|trilingual`, `page`1–100000, `pageSize`1–50 | `{revision,items,total,page,pageSize,hasNextPage,sourceCount}`; summaries contain no questions or solutions |
| GET `/mock-exams/:id` | stable `testbank-<24hex>` ID | One summary, including current revision, objective/unassessed counts, provenance and warning codes |
| POST `/mock-exams/:id/attempts` | `{requestId:uuid,revision:sha256}` | 201 answer-free immutable attempt; active attempt for this owner/form resumes with its original deadline |
| GET `/mock-attempts` | `page`, `pageSize` as above | Owner's paginated recent summaries/results |
| GET `/mock-attempts/:id` | UUID | Owned snapshot, saved answers/revision, `serverTime`, `expiresAt`, `result:null` until finished |
| PUT `/mock-attempts/:id/answers` | `{answers:Record<itemId,string>,expectedRevision:number}` | Saved answers/revision/serverTime; stale changed draft409 |
| POST `/mock-attempts/:id/submit` | `{requestId:uuid,answers,expectedRevision}` | Frozen result with objective score, source keys/rationales and complete source solution |

Issuance commands persist `(userId,requestId,inputHash,attemptId)` and replay after acknowledgement loss. Submission idempotency is per attempt plus the normalized answer payload: same answers return the frozen result, changed answers409. The submit `requestId` is validated, but is not a global command identifier. UI must not describe it as such.

## Time, concurrency and limits

DB `clock_timestamp()` controls expiry after the owner row lock. Late save returns409 after persisting finalization. Expiry grades only the last server-saved answers; late client answers are discarded. Public browser time uses the returned server anchor and monotonic `performance.now`, never the client's wall-clock authority. Concurrent issuance is serialized per owner (PostgreSQL advisory transaction lock / embedded transaction queue); maximum8unexpired active forms per owner. Drafts use revision compare-and-swap. Maximum384answer properties,8000characters/value,256KiB request bodies; immutable source form reads are capped at2MiB/256objective/128subjective items.

Keys, rationale and full source Markdown appear only in an owner's finished result. An unanswered objective item is incorrect; subjective/writing/speaking tasks stay unassessed. A form with no auto-gradable items has `score:null`, never a fabricated0. Missing item-specific rationale is disclosed; full authored source notes remain available after submission.

## Web integration

`apps/web/src/mock-exam-api.ts` exports `listMockExams`, `issueMockExam`, `getMockAttempt`, `saveMockAnswers`, `submitMockExam`, and `listMockAttempts` using the existing authenticated transport. See that file for exact TypeScript signatures and AbortSignal parameters.

Routes: `#mock-exams[/encodedSourcePath]`, `#mock-attempt/:uuid`. Vault testbank drawers and Placement preparation expose Practice Test. The VI/EN/ZH workspace supports autosave, server acknowledgement, reload/resume, explicit local/server conflict recovery and post-submit review. No microphone starts automatically. Native browser and SQL fixtures are in `tests/native/mock-exam-live.mts`, `tests/mock-exam.test.ts`; corpus verification evidence is `docs/v3-evidence/testbank-corpus-check.json`.

Local PGlite concurrency checks do not certify production multi-node PostgreSQL behavior. Linguistic calibration, physical microphones/IME and public deployment remain separate acceptance gates.
