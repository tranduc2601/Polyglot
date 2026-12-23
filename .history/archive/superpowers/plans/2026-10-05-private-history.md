# Private productive history

Continuation of task4 in the authorized learning-core plan. Learning already owns `/work/history`, returning up to50recent account-owned metadata rows without text/checks; lesson-specific retrieval retains prior content versions. This change exposes that existing portfolio beside graded attempts in the History page.

The learner can see language/course, writing versus speaking notes, honest draft/submitted/self-reviewed state, content version, save revision and server update time, then reopen the lesson. Self-review remains separate from grades; speaking notes are separate from browser-local recordings. A shared language filter never merges EN/ZH rankings or learning records. Show that both lists are recent50items, with saved text accessible within its lesson.

Account changes remount the data-owning view and abort old requests. One unavailable list leaves the other usable and exposes retry. No new database migration, scoring model, audio upload or deletion.

- [x] Browser RED for mixed-language assessment/portfolio display, filtering and reopening.
- [x] Render using existing metadata endpoint and independent locale.
- [x] Browser account-change with late response and partial-outage/retry evidence.
- [x] Typecheck, appropriate checks and project ledger. Whole-branch review stays at final goal audit.

Evidence: `.data/private-history-red.log` records the missing portfolio region before implementation. `.data/private-history-browser.log` passes3/3in10.3seconds; `.data/private-history-typecheck.log` passes. Actual browser/React with HTTP fixtures, not native PostgreSQL. Learning ownership and immutable version storage are unchanged. Language filtering applies to each recent50-item list; empty copy does not claim older matching records never existed.
