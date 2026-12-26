# P07 explicit curriculum upgrade contract

Backend contract implemented in learning-009 and the owned preview/command/history
APIs. The main and web type checks pass; source suite208/208 and two native
PostgreSQL checks pass. The student/admin UI and main six-service QA rollout are
still pending. This document does not claim the full P07 curriculum is complete.

An enrollment keeps its release ID and required-lesson denominator until its owner
accepts a preview. Publishing or rolling back a head never edits enrollments.
Expose an owned preview at GET /enrollments/:id/curriculum-upgrade and an owned
command at POST to the same path. Another account receives404. The preview names
the old/new releases, required counts, completed items eligible for carry-over,
changed completed items needing review, newly required items and retired items.
It must use the server's frozen versions, not a client-supplied credit list.

Command: requestId UUID, fromReleaseId UUID, targetReleaseId UUID and
expectedEnrollmentRevision integer. Monotonic curriculum_revision is stored on the
enrollment by learning-009; release IDs alone cannot prevent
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

Verified backend evidence: owner/foreign404, body schema refusing submitted credit
lists, version/replay guards, real successful grade/result/streak preservation,
expired-attempt retirement, immutable old progress, no automatic enrollment rollback,
and private required-only history pagination. A direct event edit/delete is blocked;
parent erasure can cascade as a database lifecycle rule, without adding an erasure
or unenrollment product endpoint.

Native PostgreSQL uses actual database transactions and barrier-controlled query
hooks to prove three orders: issue-first prevents upgrade while the new attempt is
active; submit-first preserves the just-committed credit exactly once; upgrade-first
makes a waiting issuer use the new pinned lesson version. It exposed a joined-row
lock recheck failure that embedded serial transactions did not reproduce. The shared
ownedEnrollment helper now locks the enrollment alone, then hydrates its release
in a new statement. Do not combine that read back into a locking release join.

Main native backfill preserved all 16 legacy table fingerprints and pinned all 718
existing enrollments. Browser evidence now covers explicit consent/cancellation,
all three UI locales, required/optional progress, preserved prior history, a lost
acknowledgement retried with the same command, and delayed responses across account
switches. The native browser regression passed 5/5 in 53.8 seconds; source and web
typechecks passed. Screenshots at 375 pixels retain readable controls and counts.

Admin publishing/check/rollback UI now passes the native browser regression5/5,
including interrupted publication replay and unchanged learner pins after rollback.
Editors can inspect and validate; administrators alone publish or restore.

Remaining work includes assistant release context, substantive
course expansion and its audio publication. This checkpoint does not certify
distributed capacity or complete P07. Applied008/009 SQL checksums are frozen;
later DDL needs010+.
