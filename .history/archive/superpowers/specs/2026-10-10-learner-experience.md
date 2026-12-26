# Learner experience, assessment and assistance

The user has started a new improvement goal after the learning-core delivery.
That delivery's tests establish working primitives, not satisfactory usability.
The current milestone stays active until every requirement below has concrete
evidence. The user's 2026-10-16 sequencing instruction supersedes the earlier
stop-after-current-task instruction: after full publication, integration and
whole-branch review, record this milestone and continue P00 in the
[authorized follow-up queue](../../../../pending-task-queue.json). Future
features remain pending until that gate passes. No public deployment or purchase.

## Intended experience

A learner chooses English or Mandarin, sees progress and a useful next step,
completes an understandable timed placement, and studies a navigable lesson.
Audio visibly follows the spoken words. Speaking has an obvious recording
action and meaningful feedback; writing has feedback beyond self-assessment.
Lesson help answers the actual question in the requested language with target
language quotations. A compact assistant remains accessible at bottom-right.

## Binding requirements and acceptance

| ID | Required result | Evidence before completion |
| --- | --- | --- |
| U1 | Remove developer notes/provenance/status commentary from product screens. Preserve curriculum explanations, actionable validation and explicit media consent. | Student/admin/settings/library/community screen audit in VI/EN/ZH; no implementation notices in ordinary use. |
| U2 | Placement has a conspicuous countdown based on authoritative server time, with an explicit expiry outcome, refresh recovery and no clock-reset extension. | HTTP deadline/replay/ownership tests plus real browser expiry, refresh, client clock manipulation and network failure. |
| U3 | Placement shows the relevant passage on the left and an active question on the right, numbered navigation, answer state and lettered choices. On mobile passage and question stay usable without horizontal overflow. | Real English/Mandarin placement navigation, answer preservation, keyboard/IME, narrow viewport; no answer key or AI hints. |
| U4 | Sample audio highlights the text currently spoken, synchronized to real audio time including seeking, pause, speed changes and replay. | Audited word/character boundaries aligned to WAV, English and Mandarin real playback; no invented proportional timestamps. |
| U5 | Lessons have a visible clickable contents list for reading, objectives, teaching, pronunciation, writing, speaking, review and questions. | Browser clicks reach each real section, desktop/mobile keyboard focus, no lost drafts. |
| U6 | Speaking exposes an obvious microphone/record action, consent, recording state, playback, save/retry and useful feedback. | Real MediaRecorder flow, denial, leaving, saved clip reload, owner isolation; actual assessment distinguished from self-review. |
| U7 | Assessment shows what needs improvement and what to do next, beyond self-rating. Preserve skill-specific evidence and uncertainty. | Real submitted writing/speaking examples receive relevant guidance; persistence/history/ownership/version/retry tests. No fabricated proficiency or pronunciation scores. |
| U8 | Mandarin sample voice is materially clearer and more natural. Retain English quality, all prepared sample coverage and offline availability. | Compare candidate native TTS voices on beginner/advanced/tone/number/polyphonic/mixed-language texts before publication; listening evidence and full source/asset audit. |
| U9 | Catalog separates English and Mandarin with clear selection and level order. Course screens show completed/total and the next lesson. | Catalog/course/dashboard real enrollment flows; locale/course separation, filtering and reload do not erase progress. |
| U10 | Bottom-right assistant opens/closes accessibly, preserves account/lesson context, and cannot supply hints during placement/exams/ranked. | Browser accessibility, mobile layout and stale-response/account/route transitions; server exam policy. |
| U11 | Lesson help uses question-specific relevant evidence rather than repeating the lesson explanation. AI load is bounded and failures recover usefully. | Real question/answer probes in VI/EN/ZH, same lesson/different questions, out-of-scope and unsafe prompt cases, timeouts/concurrency and cross-account isolation. |
| U12 | Dashboard/course/lesson show measured progress and what remains, with actionable next/weak-area work. | Real completions, assessment and review update correct course/language; no credit from opening a page or client clock. |

## Module contracts and invariants

Learning owns enrollments, immutable attempts, deadline, grading, productive-work
revisions and improvement evidence. Issued snapshots keep existing IDs and
grading answers; any placement choice transformation must happen before issue
and remain reproducible from its stored snapshot. Browser drafts are scoped by
account/attempt and do not become server progress. Deadline transitions are
serialized with submission/cancellation; repeated requests do not double credit.

Tutor owns question-specific assistance history and provider work. It receives
only the necessary current lesson context, never exam keys. It checks active
assessment before and after provider work. Bound queued work, request deadlines,
body sizes and per-user usage; distinguish actual model output from authored
retrieval. Unrelated questions must not receive a misleading lesson summary.
Do not invent credentials or expose API keys in web payloads.

Audio assets preserve source text, model/license provenance and content hashes.
Alignment belongs to the exact audio asset, not a lesson ID that may be edited.
Publish complete validated assets atomically after a single producer finishes.
Missing alignment/audio is a recoverable validation state, not fake highlighting.
Voice choice must pass native samples before a long batch. CPU/GPU and download
budgets are recorded; no model weights or personal recordings committed to Git.

UI uses existing React/Vite architecture and separated UI/explanation/course
locale. Use reusable navigation and assessment components rather than making
lesson.tsx absorb all state. Every long operation has loading/error/retry states;
late account/route responses cannot overwrite another scope. Microphone access
requires consent; no recording begins on page load. Privacy consent is functional
information, not developer commentary, and remains.

## Execution decisions

User's autonomous authorization supersedes repeated brainstorming approval gates.
Use the existing feat/platform workspace, preserve learner/admin data and all
prior core assets; do not create a second copy on the old relocated path.
An installed local model can be evaluated without adding paid-provider costs.
Provider/voice/alignment selection remains an engineering investigation until
actual probes establish acceptable quality. The whole goal is not complete just
because the UI tasks pass or provider adapters are present.
