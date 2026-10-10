# Private writing and speaking history

05 October2026. The History page now separates graded attempts from account-saved writing and speaking notes. Both lists can be filtered by learning language; changing UI locale does not change that filter or the course language. Graded percentages remain in the assessment list. Productive work shows draft/submitted/self-reviewed state, content version, save revision and server update time, without a proficiency score.

`/v1/work/history` returns the latest50account-owned metadata rows, omitting text and checks. The page opens the lesson, where saved text and previous lesson versions remain available. Filtering applies to these recent rows, so empty copy does not claim no older matching records exist. This is a recent portfolio view, not complete paginated history or a log of every edit. Speaking notes are separate from browser-local audio recordings.

The data-owning view is keyed by account ID. Switching accounts unmounts it and aborts requests; a late prior-account response cannot replace the new account's view. Graded and productive lists load independently. Failure of one list keeps the other usable and exposes retry. Existing Learning ownership, immutable task snapshots and conflict/idempotency rules remain authoritative; no migration or new scoring model was added.

Observed browser RED: the portfolio region was absent. GREEN3/3in10.3seconds covers mixed-language records, honest self-review state, filtering/reopening and locale independence; late old-account response; and partial outage/retry. Actual browser/React with HTTP fixtures. Logs `.data/private-history-red.log`, `private-history-browser.log`; latest typecheck `.data/core-latest-typecheck.log` passes. The subsequent empty-copy correction is text-only.

Separate real PostgreSQL18.3 service checks cover portfolio ownership, metadata privacy, concurrent saves, replay, submission/self-review and text reload across six bands. [Native runtime evidence](learning-runtime-check.md). They do not establish current gateway/Identity/full-browser integration. [Implementation plan](superpowers/plans/2026-10-05-private-history.md).
