# POLYGLOT FULLSTACK V5A implementation plan

> Execution: native inline, following executing-plans. The user explicitly authorized full autonomy; intermediate design/plan approval gates are superseded. Apply brainstorming, writing-plans, ponytail, TDD, security-audit guidance and self-audit. No dependency installation or shared-service probes.

**Goal:** implement and verify the four tasks in attachment dadbdefb-fff0-447d-92f8-b5f358ea76cc, SHA256 `6cc075d63cd08cbc36155e20ab4c085b67e3451810d205c8dcdfdbfaa01c7c03`.

**Architecture:** reuse the existing Fastify Gateway, PostgreSQL/PGlite transactions, signed session assertions, Community safety/media store and Learning activity records. Add narrow policy modules and additive migrations. Preserve existing learner data and concurrent frontend edits. Do not publish, deploy, buy services or contact others.

**Baseline:** current checkout feat/platform at 26fbd19b; V4 results are historical, not V5A verification. Product child has no CodeGraph index; parent index gave incomplete matches and backup copies, so read exact product paths after the attempted indexed exploration.

## Design decisions and review focus

- Gateway uses bounded token buckets by socket IP before body parsing and verified user ID after session verification; never trust browser forwarding/user headers. Separate auth, heavy reads and media from ordinary navigation/polling. Concurrency admission returns 429 and releases slots on completion/abort/error. Bound registry size without evicting active attackers into fresh quotas. This protects one Gateway process; no claim of volumetric/network DDoS protection or distributed quotas.
- Keep default JSON at 256 KiB, only explicit WAV/evidence routes may use 1.4 MB. Check declared length early and actual streamed bytes even without Content-Length; reject unsupported encodings. Guard encoded audio length before Buffer decoding. Retry-After uses integral seconds and the actual earliest admission time.
- Share HTTP security header constants between Gateway and Vite development/preview. CSP allows self resources, local audio/blob media and required WebGL workers; no wildcard script sources or unsafe-eval. Permissions policy restricts camera/mic to self; application gesture and consent remain necessary because HTTP cannot encode user intent.
- Community keeps transactional churn state, three effective cancellations/early departures per five minutes, with 60/300/900-second penalties. Replays and safety reports do not count as voluntary abuse. Account is authoritative; server-derived HMAC device/IP context is a supplementary risk signal, never a permanent shared-IP ban. Cooldown error details cross Gateway unchanged.
- Camera denial/report must use existing two-way revoke paths, freeze bounded event evidence and prevent future pairing. Explicitly separate server signaling revocation from physical peer-track cessation; a browser/provider acceptance gate cannot be replaced by a synthetic assertion.
- Identity owns validated IANA timezone and an atomic 30-day change window. Signed, freshly validated identity context supplies timezone to Learning. Learning records immutable server UTC activity and local credit date transactionally; changing zone must not duplicate credits or resurrect history. Due SRS and completed mock exams join actual submitted lessons; opening pages, client timestamps, stale/replayed reviews and empty attempts grant no credit.

## T1 Gateway shielding

Files: apps/gateway/app.ts; new apps/gateway/shield.ts; packages/runtime/http.ts; new packages/runtime/security-headers.ts; apps/web/vite.config.ts; focused tests/gateway-shield.test.ts.

- [x] Write behavior tests for early auth denial, IP spoof resistance, verified-user quotas across IPs, safe bursts, payload limits/chunked size, headers and concurrency release.
- [x] Execute RED inside the isolated container; record exact assertion failures before implementation.
- [x] Implement the smallest shared controls without new packages; run focused tests GREEN.
- [x] Update bridge B/C with implemented contracts and actual validation limits.

## T2 Community churn and safety

Files: apps/community/repository.ts, app.ts, media.ts and existing media-safety helpers; additive migration; focused tests/community-v5a.test.ts and media regression tests. Read actual current lifecycle before selecting exact helper placement.

- [x] Reproduce missing progressive cooldown and safety/evidence invariants with real SQL fixtures.
- [x] Implement atomic durable counters, trusted fingerprint context, exact structured error and two-way safety freeze/re-pair lock.
- [x] Verify replay, repository reconstruction, concurrent cancellation, shared IP, wrong owner and report exemption. Physical peer-track timing remains outside these fixtures.

## T3 Streak timezone

Files: apps/identity/{app,repository}.ts; packages/runtime/security.ts; contracts; Learning repository/checkpoint/SRS/mock submission owners; narrow timezone/day-credit helper and additive migrations; focused tests/streak-timezone.test.ts.

- [x] Test server-time boundaries, DST, invalid zone, concurrent timezone edits, 30-day window, duplicate credit and real lesson/due SRS/exam activity; client clock has no authority.
- [x] Implement identity-owned timezone and transactional immutable activity dates across all qualifying paths; keep historic dates and independent languages intact.
- [x] Verify rollback/replay/restart and cross-service authority, then publish exact contracts to bridge C.

## T4 PostgreSQL and final acceptance

- [x] Build a sandbox from already installed Docker images and existing Linux dependencies: no external network, empty allowlisted environment, read-only source/toolchain, disposable scratch, CPU/RAM/process/disk/file/wall limits. Docker initially unavailable; `docker desktop start` timed out but later daemon29.7.2 and cached node24/postgres18 images were verified available.
- [x] Locate the two existing native-PG skips and run them on disposable PostgreSQL18 in an isolated loopback namespace. Never connect tests to the learner databases. Ruling: choose the objective's available-native-PostgreSQL branch, rather than its alternative proof across36tables; actual native row-lock/deadline execution is decisive evidence. Fresh separate-database native run15/15,0fail/0skip at115427Z.
- [x] Run complete unit/security tests, typecheck and build against stable final source. Preserve failures and disclose any skip; no false zero-skip claim.
- [x] Review final diff and real flows for bypasses, resource bounds and compatibility; repair only actual actionable findings and rerun affected acceptance. One fresh source reviewer, two Important findings reproduced4RED and22focusedGREEN; whole-suite recertification remains below.
- [x] Preserve bridge A byte-for-byte; update B/C, project-state and work-log. Issue V5A-CHECKPOINT and complete the goal only when every applicable requested gate is actually met. Keep physical/provider/production multi-node limits explicit.

## Evidence policy

Detailed receipts live under docs/v5a-evidence and external polyglot-workspace/v5a-20261028. No secrets, ambient environment, learner DB snapshots or credentials in Git. A is restricted to outputs/polyglot-platform/polyglot-workspace/a-staging-v5; existing A web/TaiLieu edits are preserved. Target execution is forbidden until sandbox controls are enforced. Final local acceptance756/756,0fail/0skip/typecheck0/build0/live preview passed. See completion-audit.md for actual receipts, unchanged product/build hashes and external limits. Runtime/harness failures and their corrections remain in review-remediation.md; no failure is counted as acceptance.
