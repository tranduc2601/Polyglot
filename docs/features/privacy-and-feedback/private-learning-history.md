---
status: active
owner: trust-safety
last_verified: 2026-12-19
---

# Private writing and speaking history

The History page separates graded attempts from account-saved writing and speaking notes. Both lists can be filtered by learning language; changing UI locale does not change that filter or the course language. Graded percentages remain in the assessment list. Productive work shows draft/submitted/self-reviewed state, content version, save revision and server update time, without a proficiency score.

## API and data boundaries

`/v1/work/history` returns the latest 50 account-owned metadata rows, omitting text and checks. The page opens the lesson, where saved text and previous lesson versions remain available. Filtering applies to these recent rows, so empty copy does not claim no older matching records exist. This is a recent portfolio view, not complete paginated history or a log of every edit. Speaking notes are separate from browser-local audio recordings.

The data-owning view is keyed by account ID. Switching accounts unmounts it and aborts requests; a late prior-account response cannot replace the new account's view. Graded and productive lists load independently. Failure of one list keeps the other usable and exposes retry. Existing Learning ownership, immutable task snapshots and conflict/idempotency rules remain authoritative (see physical table definitions in [Learning Physical Schema](../../architecture/data/schema/learning.md) for `learning_attempts`, `learning_work_entries`, and `learning_work_commands`).

## Verification scope

Automated browser and PostgreSQL 18 service checks verify portfolio ownership, metadata privacy, concurrent saves, idempotent replay, submission/self-review, late prior-account response cancellation, and partial outage retry. Historical verification logs are archived in [Native runtime evidence](../../../.history/archive/learning-runtime-check.md) and [Implementation plan](../../../.history/archive/superpowers/plans/2026-10-05-private-history.md).
