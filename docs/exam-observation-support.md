# Examination observations: measured support and limits

The verification matrix below includes isolated checks from 2026-10-20. As of
2026-10-23, P07 publication and P08 canonical acceptance are complete under their
own evidence; they do not accept P09. Separate owned QA backend revalidation,
guarded migrations and canonical HTTP integration have passed. Current Basic
frontend source635e70cb also passed the original headless application assertions
for English/Chinese, after repairing the test witness. Physical/device/Cinematic
acceptance and final review remain open. See
`exam-observation-current-native-evidence.json` for those bounded results.
The user owns the current frontend at http://localhost:5173; preserve its work.
See backend-frontend-handoff.md for the connection and current API contract.
Browser statistics are estimates; the server does not attest which other
applications or devices a learner used.

## Verified environments

| Environment                                                                              | Measured behavior                                                                                                                                                                                        | Evidence and limits                                                                                                                                                         |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Windows, installed Google Chrome 155.0.8059.85, headless, one worker, software rendering | Native root fullscreen request before issue; unsupported capability blocks formal issuance; explicit fullscreen return retains answers and server deadline                                               | `exam-fullscreen-evidence.json`; programmatic exit, not a physical Escape key or graphical permission dialog                                                                |
| Same Chrome, placement component with mocked HTTP                                        | Native visibility/fullscreen listeners, monotonic elapsed despite client Date2099, private event payload, bounded submit flush                                                                           | `exam-observer-evidence.json`; actual browser listeners and DOM, controlled server responses                                                                                |
| Same Chrome, review components with mocked HTTP                                          | Lost acknowledgement and reload; original UUID retry; account separation; VI/EN/ZH UI; 320px viewport; admin revision conflict; domain switch resets maintenance cursor                                  | `exam-observation-review-evidence.json`, browser 3/3 in 17.1s                                                                                                               |
| Same Chrome, placement component with mocked HTTP                                        | Reload replays the original event identities plus legitimate unload events; two pages contend for one writer without blocking answer saves                                                               | `.data/task5-probes/p09-browser-observer-reload-two-pages-corrected-exit.json`, 2/2 in 17.4s; controlled lease responses, actual PostgreSQL lease races verified separately |
| Native PostgreSQL18, new isolated fixture databases                                      | One writer lease, event replay/deduplication/quota, owner/admin authorization, saved answers and grade independence, immutable review history, pending review retention hold and delayed-write tombstone | Store, adapter, review and retention evidence JSON files; fresh databases, not historical canonical QA data                                                                 |
| Gateway handler and real loopback HTTP Identity/Community, native PostgreSQL 18          | Real registration, sessions, identity validation, ranked observations/review routing, learner explanation/admin decision/replay, revoked-session 401; grade/ranking/restrictions unchanged               | Review evidence network run 1/1; separate service schemas in a new database, not deployed browser end-to-end                                                                |

Every bounded application browser run checks at least 4GiB available physical memory and 6GiB
available commit before launching, uses the installed browser and a unique
validated task-owned output directory, and verifies the sole audio producer's
identity before and after. A refused resource check is not a passing test.

## Capability behavior

Formal placement, lesson exams, formal checkpoints and ranked readiness request
the DOM Fullscreen API from the user's start click before issuing the timed
resource. A missing, refused or interrupted request produces localized validation.
Practice does not require this preflight. Fullscreen exit offers an explicit
return action while the server deadline continues and accepted answers remain.
Neither F11 detection nor viewport dimensions establish fullscreen support.

The service's database clock controls issued time, expiry, lease windows and raw
retention eligibility. Client monotonic values describe observed intervals only;
they are clamped to the server window and qualified when events are missing,
dropped or taken over. Unknown timing remains null. Visible active time, elapsed
observed time and the mean for server-accepted answered questions are separate.
Changing the device clock does not extend the assessment deadline or grant a day
credit. Observation failures do not change grades or automatically ban learners.

At most 20 events/16KiB per batch, 256 unique events over the entire resource and
16 epochs are retained under the implemented policy. Exact stored events are
deduplicated before quota checks. Event payloads contain identifiers, sequence,
kind and elapsed values, plus a known question identifier when required. They do
not include answers, individual keystrokes, clipboard, screenshots or visited
external URLs. A blur event alone is not a hidden-page episode.

Account-scoped outboxes preserve pending identities after lost acknowledgements.
An old epoch is replayed sealed rather than appended using a reset monotonic
clock. A second writer may receive a lease conflict; it cannot manufacture an
additional accepted timing epoch while the first lease remains valid. This is a
statistics safeguard, not cross-tab answer locking or device supervision.

Review is a manual staff/owner exchange on a closed owned resource, with immutable
history and revision checks. A case has at most 16 actions and 2,000 characters per
note; the final action slot is reserved for staff resolution. The bounded queue
returns metadata; the selected case loads its detailed frozen summary separately.
Raw retention defaults to 90 days and requires explicit bounded maintenance. An
open/appealed case holds raw events. Archiving preserves a summary/tombstone and
does not delete grades, grants, accepted answers or review history. No automatic
daily purge or exact deletion at day 90 guarantee has been implemented.

## Load budget

Observation routes use a per-process admission budget of four active operations
and two per account, without a waiting queue. Excess traffic receives temporary
`429 OBSERVATIONS_BUSY` and a one-second retry hint through Gateway; pending event
identities remain available for the observer's existing next tick. This leaves
capacity in the ten-connection PostgreSQL pool for other work under pressure from
this route family. This is not a production throughput result, distributed rate
limit or guarantee against unrelated workloads saturating the pool. See
`exam-observation-load-evidence.json` for measured checks and boundaries.

## Remaining verification

A separate about:blank capability probe on installed headless Chrome156.0.8078.47
observed no visibility events across five CDP paths: second-tab foreground,
disabled focus emulation, minimize/restore requests and freeze/resume. It waited
250ms before each snapshot; visibility stayed visible even when focus became
false. See `exam-observation-headless-capability-evidence.json`. This probe did
not load the application or audio assets and does not certify publication,
physical desktop actions or other engines. A subsequent loopback HTTP-reload
fixture did produce a trusted native hidden event: synchronous storage retained
it while console and exposed async bindings lost it during document destruction.
The corrected independent witness enabled both application cases to pass all20
original assertions and16original expect statements, with an extra initial-witness
precondition. See `p09-current-frontend-evidence.json`. Old failed proofs remain
historical failures; no visibility property or event was faked and no assertion
was weakened. This certifies the tested headless application paths only.

| Scenario                                                                                    | Current status        | Required acceptance evidence                                                                                   |
| ------------------------------------------------------------------------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------- |
| Physical Escape, minimize/restore and graphical browser permissions                         | Unverified            | Supported graphical browser/device run; synthetic blur is insufficient                                         |
| Actual OS Chinese/Vietnamese IME composition during an exam                                 | Unverified            | Native IME input without early save, lost draft or timer reset                                                 |
| Android and iOS hardware                                                                    | Unverified            | Actual capability/preflight and practice behavior on supported devices                                         |
| Safari, Firefox and other desktop engines                                                   | Unverified            | Engine-specific runs; user-agent emulation is insufficient                                                     |
| P09 on canonical 20 unit courses, live Gateway/Identity flow, historical preservation | Canonical HTTP and source635e70cb Basic headless application paths passed; physical gate open | HTTP covers17courses and4other scopes; new UI runs cover EN1280px/ZH320px. Accepted-answer recovery, server clock, writer conflict and actual native observations are verified. Durable data retention was rechecked with the existing quota/rate qualifications. No physical mobile, latest concurrent FE or Cinematic acceptance follows. |

Do not present unverified engines as supported or unsupported from their name
alone. Runtime preflight determines whether a formal start is currently possible;
it does not replace the device acceptance matrix above. No claim is made that
observations prove cheating or prevent a second physical device.
