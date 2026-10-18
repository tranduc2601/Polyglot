# P07 explicit curriculum upgrade contract

Implementation decision for the authorized P07 work, not a completed feature.
The foundation release checkpoint does not yet expose these routes or create the
upgrade tables. Tests must demonstrate this contract before it is implemented.

An enrollment keeps its release ID and required-lesson denominator until its owner
accepts a preview. Publishing or rolling back a head never edits enrollments.
Expose an owned preview at GET /enrollments/:id/curriculum-upgrade and an owned
command at POST to the same path. Another account receives404. The preview names
the old/new releases, required counts, completed items eligible for carry-over,
changed completed items needing review, newly required items and retired items.
It must use the server's frozen versions, not a client-supplied credit list.

Command: requestId UUID, fromReleaseId UUID, targetReleaseId UUID and
expectedEnrollmentRevision integer. Add monotonic curriculum_revision to the
enrollment in a new learning-009 migration; release IDs alone cannot prevent
A-to-B-to-A stale writes. Matching owner/request/body retries return one saved
receipt. Changed replay bodies or stale revisions receive409. UI requests remain
bound to account/enrollment/epoch, ignore late replies after switching accounts,
and refetch both enrollment and course after success.

Credit mapping is conservative: same lesson ID in both snapshots and equal
pedagogical JSON after excluding id/courseId/title/position/minutes/version and
provenance metadata. Keep only qualifying completed IDs in the new current release.
The immutable upgrade record retains all previous completed IDs, both release IDs,
previous/new enrollment revisions, canonical request hash and receipt. Existing
results, work, grants, daily activity, streak credits, preferences and placement
remain unchanged. No credit may be invented from a newly added lesson or client
clock. A metadata-only provenance revision must retain credit. A changed objective,
question/answer or required task must appear as needing review.

Allow forward upgrades to the currently published newer head. An emergency rollback
to an older head does not force learners backwards. Lock the head while committing
the explicit target. Bound records and private history reads; no source passages or
private work text need to be duplicated into the upgrade event.

Active attempts must block an upgrade. Retire expired unsubmitted attempts safely
so they cannot later grant credit to the new release. Respect the existing lock
order: attempt rows before enrollment for submission; upgrade must not hold the
enrollment while waiting on an attempt locked by a submitting request. Re-read the
pending set after locking the enrollment to catch an attempt issued during lock
acquisition. Use stable row ordering and test simultaneous issue/submit/upgrade,
not only sequential requests. A successful upgrade must not produce activity.

The course page must distinguish required and optional lessons. Progress and the
next required lesson use required IDs from the pinned release. Optional advanced
work remains available and cannot inflate the required denominator. Show a clear
upgrade preview and explicit action; do not automatically alter a completed
learner's percentage after a refresh or publication.

Pending evidence: RED/GREEN owner/concurrency/replay/credit/active-attempt tests,
HTTP role and schema checks, native PostgreSQL locking checks, account-switching
and all-three-locale browser flows. These are not satisfied by this design file.
