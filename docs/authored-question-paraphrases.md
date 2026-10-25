# F01: complete authored questions without unnecessary model calls

Current status: this scoped F01 repair is verified on the final reviewed
source. The coherent source suite ran 633 tests: 631 passed, none failed, and
two unchanged real PostgreSQL clock cases were skipped (538592.2445 ms).
Actual-main browser checks passed 3/3 in VI/EN/ZH (38.964 seconds), including
whole naming definitions, an unspaced example suffix and refusal to invent a
missing example. Reviewed source hashes and all 89 protected user paths remain
unchanged; the external manual checklist is untouched. Final typecheck/build
passed before the scope clarification on this same unchanged source.

The user explicitly selected A, permitting this project's reviewed local
functional regression and browser checks; strict sandboxing still applies to
security validation and unfamiliar code. This exception authorizes no paid AI
activation, public deployment or destructive data changes. These functional
checks are not a security audit or security acceptance, and the full learner
goal and physical/provider/release gates remain open.

The current audit reproduced natural questions receiving 422 with AI off even
though the relevant explanation was already authored. With a configured remote
adapter, the same miss could unnecessarily reserve allowance and call it.

The shared `curriculumAnswer` recognizer now understands additional complete
English, Vietnamese and Chinese lexical forms, for example:

- `What does the word "hello" mean?`
- `What is the meaning of "student"?`
- `Từ "hello" nghĩa là gì?`
- `Câu "I am a student" có nghĩa là gì?`
- `“老师”是什么意思？` and `请解释“老师”的意思。`

It also recognizes defined surname/full-name questions in three question
languages, including the previously failing `Why do I use 我叫林月 for a full
name?` and `Why is 我姓李 used for a surname?`. The existing authored naming
explanation now covers the Vietnamese/Chinese phrasing about 叫 followed by a
full name, rather than returning only a bare vocabulary definition.

This reuses existing authored explanations and localized dictionary entries.
It adds no generated teaching text, model, schema, dependency or frontend change.
Vocabulary must actually belong to the current lesson; naming intent is gated
to the Chinese course. Whole-request matching still rejects unknown terms,
appended instructions and compound requests the authored answer cannot cover.
General natural-language help remains an optional provider capability, not a
claim that this grammar replaces an AI model.

Bounded review found three additional completeness problems, all reproduced
before their fixes: a full-name sentence definition could collapse to the one
word 我; a request for an example could return only the definition; and an
unspaced suffix or quote wrapper could hide the example request from the answer
selector. Full-name definitions now use the existing complete explanation.
Example requests include a real structured teaching example and its localized
translation, or decline deterministic completion when none exists. Unsupported
part-by-part work likewise cannot silently become a bare dictionary answer.
Recognition and completion share question normalization; punctuation/quote
regressions cover the accepted forms. None of this generates new teaching text.

Contract tests check requested locale/relevance, wrong-course isolation, zero
transport calls and zero paid-allowance reservations, owned idempotent history
and exam denial. Browser checks keep the original assistant assertions,
including the formerly failing natural-question and lost-reply cases.

The first test draft incorrectly treated 你好 as a vocabulary entry in the
current first Mandarin lesson; its actual entries split 你 and 好. That fixture
was corrected to the actual entry 老师, keeping every relevance assertion. A
clean RED run against original product source was then repeated before the fix.
This does not declare every phrase in a passage a supported dictionary term.

## Actual main-runtime activation

A frontend refresh does not replace an already loaded Tutor backend. The
updated code was first verified on a disposable native Tutor database, then
activated on the original `http://localhost:5173` stack using its existing data.

The old hidden supervisor had no filesystem control channel. On Windows, Node's
debug activation mechanism can reach an already-running owned Node process;
the mechanism is documented in the
[Node permission-model reference](https://nodejs.org/download/release/v24.21.0/docs/api/permissions.html#process_debugprocess-and-cross-process-inspector-activation).
A disposable child first proved graceful callback invocation on the installed
Node version. Before accessing the real supervisor, native PID/birth, cwd and
argv were checked. A guard initially found three SIGTERM listeners rather than
one and aborted without shutting down the app. Inspection identified the exact
owner callback; only that existing callback was invoked, avoiding a forced OS
termination. Its runtime state reached `stopped` and the native process exited.
The temporary inspector was disconnected; no debugger is part of the new
runtime's normal operation.

All four cleanly closed existing embedded databases were backed up and all
4,135 files checked byte-for-byte. The replacement supervisor reopens the same
directories; all 54 tables retain exact rows across app construction. No reset,
checkpoint repair, original-account replacement or private `.env` edit. The new
supervisor has an individual filesystem stop-request path. That graceful path
was actually exercised for both subsequent reviewed-code updates: app shutdown
completed and the native process exited, without OS termination or a debugger.

User launchers, runtime receipts and backups remain outside product source in
`D:/Desktop/t-i-2/polyglot-workspace`. The current supervisor is described by
`Polyglot-5173-runtime-20261025-v2.json`. Existing private P09/P10 backends were
not restarted and still contain their prior loaded Tutor source. P09/P10,
physical devices, real provider quality, calibration and P11/E gates remain open.

See [the machine-readable evidence](authored-question-paraphrases-evidence.json)
for exact RED/GREEN/full/type/build/browser results and current runtime proof.
