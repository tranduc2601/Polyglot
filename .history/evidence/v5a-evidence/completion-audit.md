# V5A completion audit

VERIFIED_LOCAL at 2026-10-28T13:00:53.725673+00:00. This certifies the requested local V5A implementation and automated acceptance, with the external limits below.

- Complete unit/security suite: **756tests/756pass/0fail/0skip**. Both formerly skipped PostgreSQL row-lock/deadline cases actually executed. Three native test files used separate disposable PostgreSQL18 databases.
- Root and web typecheck: exit0 with all checks enabled, supported single-threaded TypeScript7 mode.
- Actual Vite production build: exit0, including the actual public asset package. Live isolated preview verified security headers, exact theme-bootstrap CSP hashes, built entry and favicon200. No GPU/audio/device execution is implied.
- Current source and all 19175 public/TaiLieu snapshot inputs match; bridge A prefix is byte-identical across this resume. The final recorded changes cover the Gateway/mock review fixes and a stronger historical-timezone test; concurrent frontend input stayed identical.
- One fresh final source review found two Important issues. Parent reproduced four failing assertions and fixed both (22/22 focused regressions). An existing full-suite test also caught the lost Vietnamese cooldown message; restoring it passed14/14 related regressions, followed by756/756 in the complete final suite. See [review-remediation.md](review-remediation.md).

## Implemented contracts

Gateway bounds socket-IP and verified-account token budgets plus concurrency. Auth, Vault/mock reads and media use separate policies. Default JSON262144bytes; explicit media1400000bytes; declared and actual streamed bytes are checked before JSON/base64 processing. Known quota deficits return integral Retry-After; successful Auth also consumes the account budget and denied newly issued sessions are revoked. Device/IP context is server-HMAC bound. Shared HTTP headers apply to Gateway and actual Vite preview.

Community counts three effective cancellations/early departures in five minutes, with durable60/300/900second account/device penalties. MATCHMAKING_COOLDOWN exposes cooldownUntil/reason/retryAfterSeconds. A shared IP alone never penalizes another device. Report/camera withdrawal atomically freezes immutable bounded event evidence, closes both signaling sessions, stops recording grants and locks only that pair. Reports do not automatically ban accounts. Safety-off remains available after the normal preference update budget is exhausted.

Identity owns canonical IANA timezone and revision, one semantic change per720hours. Same-zone writes are idempotent. Fresh Identity validation supplies Learning context. Server UTC plus the trusted zone determines frozen credit dates. Actually completed lessons, due existing SRS reviews and fully completed mock exams create idempotent activity; opening pages, new-card self-ratings, partial mock exams, client clocks and replays do not. Late checkpoint settlement retains actual accepted work time and its saved timezone.

## Evidence

External receipt root: `D:/Desktop/t-i-2/polyglot-workspace/v5a-20261028/`.

| Gate | Receipt | Result |
|---|---|---|
| Whole unit/security/nativePG | check-20261028T124404Z-1793191444014133100.json | 756/756,0fail,0skip |
| Root+web typecheck | check-20261028T124342Z-1793191422796079800.json | exit0/sourceStable |
| Production build+live preview | check-20261028T122311Z-1793190191589635500.json | exit0/sourceStable |

Source manifest SHA256: `484e49627e5f5ce7f5473a15f977993417a783c86d0f3c6349c984a380a81899`. Unit/build public-fixture manifests match the complete current public package, including pinyin vocabulary, licenses and map data. Browser/configuration/live-preview input hashes are identical. The only post-build implementation delta is the restored Vietnamese server cooldown message; its exact single-string replacement is checked against the built source hash. It is covered by the fresh backend typecheck and complete suite. Detailed counts, guard hashes, limits and reviewer status are in [completion-audit.json](completion-audit.json). Raw failures remain in the external receipts; no assertions or skip conditions were weakened to accommodate harness failures. Package scripts define no standalone lint or down-migration command; migrations are additive/checksummed and exercised through the SQL suites, not reversed against learner data.

## External limits

- Physical camera/peer-track cessation timing and real GPU/audio devices were not certified.
- Per-process Gateway quotas do not certify distributed or volumetric network protection.
- Tests use --no-wasm-code-gc to avoid the observed upstream Linux Node24 WebAssembly code-GC crash; the runtime bug itself is not fixed.
- No learner database/runtime update, public deployment, provider activation, merge or push was performed.
- Existing external linguistic/calibration/publication gates remain open.
