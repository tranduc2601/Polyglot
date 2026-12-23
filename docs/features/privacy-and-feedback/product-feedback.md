---
status: active
owner: trust-safety
last_verified: 2026-12-19
---

# Product feedback

Learners send product suggestions from Settings, see their own submission history and track its status. The administration feedback tab filters and pages the private queue. The feature uses Identity's database and current session/role validation; feedback is separate from grading feedback and Community safety reports.

| Route | Access | Result |
|---|---|---|
| `POST /feedback` | Signed-in account | New submission 201 or identical replay 200 |
| `GET /feedback` | Owner | Bounded history page |
| `GET /feedback/:id` | Owner | Owned record; foreign/missing 404 |
| `GET /admin/feedback`, `GET /admin/feedback/:id` | Admin | Private queue/record |
| `PATCH /admin/feedback/:id` | Admin | Revisioned status transition |

Gateway routes these paths to Identity. Its role check uses the current database role, so an editor or a demoted administrator receives 403. Public DTOs contain feedback fields and record IDs; they do not add account names, email addresses or account IDs. A cursor lookup is constrained to its owner before pagination. Lists sort by database creation time and UUID, default 20/max 50 records; `before` is the last returned record ID.

Messages are NFC-normalized, newline-normalized and trimmed, with 10–4000 Unicode code points and control-character rejection. Categories are bug, suggestion, learning content and other. `pageRef` accepts an application route allowlist, strips query/fragment and never causes a URL fetch. It is declared user context, not authorization. React renders message content as text; submitted HTML is visible literal text. No attachment or outbound message is generated.

Under an account advisory lock, submission first checks `(user_id,request_id)` and the SHA256 of canonical category/message/page. An identical retry returns the existing record before quota counting; different content returns 409. The same transaction checks the last 60 seconds and server UTC day, then inserts. Limits are 3 new submissions/minute and 20/day/account. Indexed recent-row counting avoids a second mutable quota ledger and rolls back with the insert. Retention never removes the current-day rows used for these quotas. Concurrent retries produce one record; a simulated commit failure proves that an unpersisted submission cannot receive success.

The administrator progresses `new → triaged → closed`. Each PATCH supplies the displayed `expectedRevision`; a row lock checks it before changing status, incrementing revision and writing actor/target/status metadata to the existing account audit. A stale revision or invalid transition returns 409. The UI reloads the current queue on conflict so a reviewer can decide again. Learners see the persisted state after reloading their history.

The form retains an unacknowledged request UUID and payload in account-scoped browser storage, validated on read and expired after seven days when accessed. Retry after a lost acknowledgement, including reload, uses that same UUID. Successful acknowledgement removes the pending draft. An account change unmounts/aborts the previous form and ignores its late result. If browser storage is unavailable, in-view retries still retain their UUID; cross-reload draft restoration depends on storage. Server history remains authoritative.

`PRODUCT_FEEDBACK_RETENTION_DAYS` defaults to 365 and accepts integers 30–3650. The indexed purge runs at Identity startup and feedback operations; a stopped/inactive service purges on its next operation. Deployments needing deletion at an exact wall-clock deadline must schedule maintenance independently. The feedback owner FK cascades account deletion; audit metadata follows the existing account-audit policy. Migration `identity-005` is additive and its SQL checksum is immutable once applied.

Database indexes support owner/time history, status/time administration and expiry. At most 40 accepted records can fall into a24-hour quota scan spanning two UTC days. An individual message is at most roughly 16KB UTF8; a max 50-record page can approach 800KB of message text. Those are bounds, not measured production capacity. Existing HTTP metrics record route/outcome/latency, and error logs omit message text. No AI/provider call is involved.

Verification includes owned access, editor denial, concurrent dedupe, revision conflicts, quotas, expired-content purge, malformed route rejection with zero fetches, Unicode trimming and transaction rollback. Native PostgreSQL/browser tests cover three UI languages, lost acknowledgements, reload and account isolation, literal HTML, administrator triage and learner-visible status. Final counts and inspected frame hashes are recorded in `follow-up-feedback-evidence.json` after the acceptance checks finish.
