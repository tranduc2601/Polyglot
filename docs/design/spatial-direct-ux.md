---
status: active
owner: design-ui
last_verified: 2026-12-19
---

# Direct spatial learning

`SpatialWorld` mounts the open learning deck immediately. `SpatialLearningDeck` loads the owned `/study-plan`, chooses the first ready enrollment with a next lesson for the selected course language, and shows its real course/lesson titles. “Học tiếp ngay” navigates directly to `lesson/:id`. An incomplete entry assessment opens its existing course admission flow; an unenrolled learner chooses a published course; a guest opens sign-in. No fabricated course progress or enrollment is created.

The ready lesson supplies a daily rotating vocabulary item and its own meaning/Pinyin. The existing AudioSample resolves the exact local manifest text/locale, checks SHA-256 WAV bytes and plays only on user action. Missing audio stays unavailable. Account/language keyed remounts and AbortSignal cleanup prevent late responses or audio from crossing selections. Server-authoritative admission still applies when opening a lesson.

The bottom Dynamic Control Pill provides Home and Courses directly; Menu reveals secondary destinations with Escape/focus restoration. Language buttons select the globe country directly and preserve independent UI locale. Studio is optional; the legacy landing opens it directly. World sign-in and Studio trap/restore focus, preserve scroll state, and close with Escape. The globe canvas is fixed at z0 and noninteractive; a separate circular input region supports drag, zoom and country raycasting. Decorative subpage canvases have no pointer capture. Existing bounded DPR2, reduced-motion/visibility scheduling and resource disposal remain in place.

The narrow main 3D mount also remains visible in exam-focus. It uses static rendering and disables parallax while the assessment is active, retaining the globe/nebula without an idle animation loop. Actual Learning/browser integration verifies both a denied microphone and Chrome's synthetic capture through the real recorder/PCM backend path. Speaking navigation is independent of objective question IDs; consent starts unchecked and evidence never becomes a typed-answer marker.

`cinematic.css` owns the user-specified navy/cyan/amber presentation,0.18 base alpha,135-degree reflective overlay,28px blur/190% saturation and 0.22 white border. Browser backdrop filtering approximates liquid glass. Cards and deck use the same parameters. Reduced-transparency/forced-colors users get opaque surfaces; Basic remains directly available. No Group A CSS file was edited by Codex.

Verification: `node --import tsx tests/native/spatial-direct-deck.mts` (1366/390/320px, real local WAV playback via verified blob, actual resume hash, country/UI-locale independence, globe dragging, exact computed deck/course-card glass, subpage canvas layers, Studio focus/Escape, Basic and reduced transparency); `node --import tsx tests/native/spatial-guest-access.mts`; `node tests/native/spatial-lifecycle.mjs` (nine actual-render/unmount cycles with DPR3→2, idle reduced-motion draw count and explicit context loss). Isolated API fixtures and Chrome/SwiftShader are clearly distinguished from live backend/device acceptance. Evidence: docs/v2-evidence/spatial-direct/.
