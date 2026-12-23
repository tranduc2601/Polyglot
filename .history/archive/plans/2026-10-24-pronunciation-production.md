# Production pronunciation admission and response repair

Inline execution under the existing autonomous authorization. Previous turn made verified progress (0312e195); full goal stays active. No new agent, provider activation, credentials, purchase, model or QA restart. Protect the89pre-existing user paths and their deletion state. Source architecture/implementation ledger and production AI boundaries remain authoritative.

Confirmed scope: the existing paid pronunciation route activates from credentials alone, has no shared daily audio allowance, and trusts browser-only consent. Its raw WAV parser accepts header-only/missing-data recordings and rejects an exact30second canonical clip. It reads SDK-shaped nested scores although the REST endpoint documents flat NBest.PronScore. These are actual existing defects, not a new scoring feature.

Microsoft REST documentation inspected24/10/2026: https://learn.microsoft.com/en-us/azure/ai-services/speech-service/rest-speech-to-text-short . Use only the documented final REST result, PCM16/mono/16k and maximum30seconds. Human calibration/real provider quality remain open.

## Design

Explicit PRONUNCIATION_PROVIDER=azure plus positive PRONUNCIATION_MAX_SECONDS_PER_DAY and existing server key/region are required; default off/zero ignores leftover credentials. Conditional Tutor008stores only UTC day and whole audio seconds. Atomic admission reserves ceil(duration) before fetch; failures/cancellation after reservation are not refunded. Configured limits must agree across replicas; this is not a monetary cap or exactly-once billing. The small factory follows the established Tutor/caption assembly, without new dependencies.

Extract the already-used strict canonical WAV validation from room captions to a shared PCM helper; retain caption0.5–6s behavior, use0.5–30s for pronunciation. Validate before daily reservation; malformed, unsupported-locale and pre-aborted work make no paid call. Reuse the bounded JSON reader, retain3.5second provider deadline and no retries, fail closed on invalid scores/status. REST PronScore must be finite0–100; preserve the existing response fields and calibration flag.

The existing route requires consent:true; add only that field to the clean legacy client request, preserving its existing checkbox and markup. All authorization/exam/context/rate/provider work runs within existing per-account scheduler with request-disconnect signal; no new score/progress/history persistence. Share the existing server-owned help rate bucket. Capabilities reflect the actual constructed provider rather than key presence. Per-process circuit suppresses repeated provider faults; quotas do not poison it. Main saved-speaking recognition remains separate and unchanged.

## Verification

- [x] RED credential-only activation, consent omission, invalid WAV/canonical30s, documented flat REST score, shared admission and cancellation.
- [x] Implement bounded raw adapter, explicit selector, conditional daily admission, consent/rate/disconnect integration and example/Compose defaults.
- [x] GREEN positive/negative transports, input-free admission, atomic independent pools/restart/lowered cap, UTC pruning, exact conservative charges, no invalid score/history, exam/ownership and default-off capabilities.
- [x] Guarded disposable native DB admission/lock/cancel, affected/full source, types/build, Compose parse; retain all failed receipts. Preserve protected files/checklist; selective commit and root state/log/queue evidence. Do not close P09/P10/N05/P11/E or claim live quality.

## Execution notes

Original RED9/0pass/9fail confirmed credential-only capability, header-only acceptance, wrong REST score shape and missing policy. First scripted edit stopped before app/client/config writes because an exact source marker was absent; the partial implementation7/9correctly retained the two service failures. Replaced that edit with a verified source span, preserving both assertions.

Self-audit found initial upsert admission checked the cap only on conflicts. Added a first-clip-larger-than-allowance test, observed its failure, then guarded the INSERT SELECT as well. The existing caption admission already has this guard and was not changed. Expanded focused14/14and native14/14passed; native cancellation observed a real blocked row lock,0external calls and2reserved seconds retained. Caption native13/13and its actual lock cancellation passed after the pure shared-WAV extraction.

Initial typecheck detected two implicit-any test-mock parameters, then passed after explicit types. Updating the new native harness for unique receipt folders initially missed its mkdirSync import; execution failed before DB access, the import was fixed and the full native run passed. Retain the failed receipts rather than claim an uninterrupted first pass. No assertions loosened or new skips.

The first full suite passed601/599pass/0fail/2existing checkpoint-clock skips448559.1014ms and first build/typecheck passed. Final audit then reproduced object-shaped NBest acceptance (a JSON object with key0 instead of an array) with a failing assertion. Added a one-line array guard; final focused14/14, native14/14plus actual admission-lock cancellation and final types passed again. A final full/build recheck is still required after that guard, rather than presenting the earlier broad run as final.

Resource admission then measured3.468GiB and3.387GiB free (4GiB floor) with more than17GiB free commit; no owned test/build workers remained. The final full run was not launched. Asked the user to free RAM via one pending async question; did not stop user/QA processes, lower the floor, treat elapsed time as approval, or claim final verification. Continue static records/protection work while waiting and recheck actual resources before heavy work.

Resources recovered on a fresh read to9.379GiB/9.228GiB free; resumed under the same4GiB physical/6GiB commit floor without requiring approval or attributing a user action. Final full run is a new real owned session, not an assumed restart. Native coverage was strengthened to prove two actual separate pools/backend PIDs, not just two factories on one pool:8competing one-second attempts admit exactly3/cap3and only3mocked calls; original DB OIDs retained, generated DB dropped. The source-suite product/test files are unchanged by this native-only evidence improvement.

Final verification after the last parser guard:601tests/599pass/0fail/2existing checkpoint native-clock skips,497155.383ms; focused14/14, native pronunciation14/14plus actual row-lock cancellation and two independent backend pools (8competing/3admitted/cap3), caption native13/13plus its lock cancellation. Types0/build0/26.50s, 1625.38kBmain chunk and existing chunk/callback notices. Compose config0without starting Docker/building an image. All89protected paths and external checklist retain hashes; original DB OIDs retained/generated DBs dropped. No live provider/hardware quality acceptance, new paid activation or release completion.
