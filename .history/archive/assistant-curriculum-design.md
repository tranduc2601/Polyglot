# Assistant context across curriculum releases

Learning owns release selection and historical access. Tutor owns conversations,
request receipts and inference admission. A public draft edit cannot become the
reference for an enrolled learner's chat or recorded speaking feedback.

## Version selection and access

Production course context forwards the authenticated principal to Learning. New
course conversations use the actual pinned release UUID, including when another
release is publicly offered. A requested different release fails with409; an
enrollment upgrade changes the context for subsequent new conversations.

Authenticated GET `/lessons/:id/versions/:version` returns the public lesson shape
without question answer keys. Learning requires an enrollment in a published
course/language and proof of the exact revision through its current sealed release,
an immutable owned upgrade record, or an owned issued attempt. Merely knowing a
lesson version, or its existence in the editor revision table, grants no access.
Historical references use existing release/version keys; no passage or private
student work is copied into chat metadata. The endpoint and Gateway require login
and disable shared caching. Unknown, foreign and unpublished versions fail404.

Scoped lesson chat forwards both principal and requested version to this endpoint.
Recorded speaking feedback now does the same. A regression test reproduced the old
speaking adapter incorrectly returning SPEECH_VERSION after a new public head;
forwarding ownership/version fixed it. Legacy help and pronunciation requests also
forward their principal when selecting the current lesson. Recognition remains an
independent service boundary; the integration fixture substitutes ASR and certifies
context selection, not recognition or pronunciation quality.

## Existing conversations and replay

Older course threads used a JSON-derived `course:<hash>` identifier. Adding release
metadata to the Course DTO changes that hash even if lesson content is unchanged.
The adapter recognizes both the former DTO shape and the transitional full shape,
but only as aliases of threads already owned by the requester. New users and new
threads use formal release UUIDs.

Tutor migration005 adds one nullable `legacy_course_release_id` column. An atomic
conditional update binds a legacy thread to exactly one formal release. This is
needed even for two different releases containing identical pedagogical material:
an already-bound alias must not silently migrate to a later release. Competing
claims cannot reassign the binding. The migration changes neither old scope keys,
messages, request input hashes nor saved replies, so existing request UUIDs replay
their original receipts. Applied005 SQL is immutable after native rollout.

GET `/tutor/threads/:id` keeps an owner's saved course conversation readable after
an upgrade, checking course availability and the normal assessment policy. Sending
a new message still resolves the current pinned context and rejects a historical
thread from a different release. Resource ownership checks remain in their existing
path. Every history read remains bounded to100 messages, account scoped and hidden
during an assessment. Existing500-thread, server-day quota and inference limits
remain in force; resolving context does not run a model.

## Verification and rollout

Tests cover separate owners pinned to actual different Learning releases, explicit
foreign release rejection, historical read after an upgrade, unpublished draft
rejection, removed answer keys, history isolation, original replay receipts and an
identical-content later release refusing to reuse an earlier bound alias.

The native controller creates three new isolated PostgreSQL databases under the
verified local QA cluster, retains them for review and refuses existing names.
The latest native run passed2/2 in5277.0295ms, including the speaking reference fix.
Only the unrelated matchmaking-policy and ASR boundaries are substituted there;
Learning/Tutor HTTP and their databases are real.

Before main Tutor migration005, all nine old tables were fingerprinted and a full
private pg_dump backup was made. After rollout all nine fingerprints matched,
excluding only the new nullable column:53 threads and68 messages were preserved.
Later browser tests create additional synthetic accounts/messages; those additions
are separate from migration preservation evidence. The source005 checksum matches
the applied checksum. Existing PostgreSQL, four application databases and pinned
model were retained during a native PID-and-birth-checked service restart.

Build validation kept the published audio manifest hash
`c069bd3ab47024c88aff441357412f5e4cb33ba93ccdfb7395123c7707d7a546`
and all6535 referenced public/build/Git asset files,1912998125bytes, unchanged.
No P07 audio export or producer has started. This adapter is a P07 checkpoint;
the171 substantive lesson additions and their validated publication remain pending.

Final checkpoint verification: full source211/211, zero failures/skips,
186837.5295ms; main/web typechecks passed. Native PostgreSQL2/2, zero skips,
5277.0295ms. Native browser4/4 in47.2seconds covers release upgrade/history/privacy,
separate shell scopes, lesson history and exam locks, and interrupted-response
replay. Build succeeded in16.87seconds; its frontend and all published audio bytes
were verified before the final backend-only speaking reference adjustment.
Current main QA manager9464, birth2026-10-18T14:48:21.644695+00:00; six services and
pinned model were reverified after the final exact-owned restart.
