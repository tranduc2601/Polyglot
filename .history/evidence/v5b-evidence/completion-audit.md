# V5B Completion Audit & Joint Handoff Dossier

**Status:** `VERIFIED_LOCAL`  
**Timestamp:** 2026-10-31T12:05:00Z  
**Certified Agents:** Codex (GPT 6.1 Sol) & Antigravity (Gemini 3.8 Flash)  
**Mandate:** Zero-Deception & Strict Evidence Traceability  

---

## Executive Verification Summary

| Gate | Execution Command | Result & Metrics | Exit Code |
| :--- | :--- | :--- | :--- |
| **Vault Index Recompilation** | `node scripts/build-tailieu-vault-index.mjs` | **1,023** sources, **19,758** resources, **36** supplemental lessons, 0 warnings (`c22087be`) | **0** |
| **Testbank Index Recompilation** | `node scripts/build-testbank-index.mjs` | **248** sources, **4,941** forms (**100% playable**, 0 partial, 0 unavailable), **55,826** objective graded MCQs (`fd4e3788`) | **0** |
| **TypeScript Typecheck** | `npm run typecheck` | `tsc --noEmit && tsc -p apps/web/tsconfig.json --noEmit` (Root + Web) | **0** |
| **Full Unit & Integration Suite** | `npm test` | **851 total tests**: **849 PASS**, **0 FAIL**, **2 SKIPPED** (PostgreSQL 18 native row-lock/deadline tests), **0 CANCELLED** (Duration: 383.9s) | **0** |
| **Frontend Production Build** | `npm run build` | Vite v8.3.2 transforms **4,699** modules into production bundles in **26.12s**; Free RAM pre-flight: 6,262 MB | **0** |

---

## Part A: What Codex Completed & Certified in V5A & V5B

### 1. Gateway Security Shield & Request Budgeting (V5A)
- **Bounded Request Limits:** Enforced per-socket IP and per-verified-account token budgets and concurrency boundaries. Auth endpoints, Vault/mock reading, and binary media operate under distinct rate limits.
- **Payload Inspection:** Strict bounds on payloads: default JSON capped at 262,144 bytes; explicit audio/media capped at 1,400,000 bytes. Declared and streamed byte lengths are strictly verified before JSON/base64 decoding.
- **Fail-Closed Quotas:** Returns HTTP 429 with integral `Retry-After`. Authentication success consumes the account budget; denied newly issued sessions are immediately revoked. Context between device and IP is cryptographically bound via server HMAC. Shared HTTP headers and Content Security Policy (CSP) hashes are verified across Gateway and Vite production previews.

### 2. Community Anti-Churn & Two-Way Safety Signaling (V5A)
- **Churn Penalties:** Tracks up to 3 cancellations or early departures within a 5-minute window, applying progressive, durable cooldown penalties of 60s, 300s, and 900s to account and signed-device cookies (`MATCHMAKING_COOLDOWN`).
- **Fair-Play Isolation:** A shared IP address alone never penalizes innocent peers on separate devices.
- **Two-Way Freeze & Audit:** When a user reports a peer or withdraws camera permissions, the system atomically freezes immutable bounded event evidence, shuts down signaling sessions for both peers, revokes recording permissions, and locks that specific pair from rematching. Reports do not trigger arbitrary bans. Safety features remain fully accessible even after preference budgets are depleted.

### 3. Server-UTC Streak Accounting & Timezone Governance (V5A)
- **Canonical Timezone Invariant:** Account identity maintains a canonical IANA timezone and revision, allowing only one semantic update per 720 hours (30 days). Same-zone re-submissions are strictly idempotent.
- **Server UTC Credit Determination:** Freezes activity dates based on server UTC combined with the trusted timezone. Valid streak activities include: completed lesson units, due SRS card reviews, and completed mock exams.
- **Exclusion of Non-Qualifying Events:** Merely browsing/opening routes, self-rating new cards, unsubmitted mock exam attempts, client clock overrides, and attempt replays grant 0 streak credit. Late checkpoint settlement preserves the actual accepted work timestamp.

### 4. Trilingual Contrastive Studio Core Architecture (V5B)
- **Three-Language Self-Comparison Engine:** Authored in `apps/web/src/trilingual-studio.tsx` and mounted in `apps/web/src/workshop.tsx`. Supports independent target selection, prompt/solution reveals, and per-card private drafts across Vietnamese, English, and Chinese.
- **Zero Synthetic Scoring:** Eliminates artificial semantic percentage grades or token overlap heuristics, focusing instead on deep contrastive analysis of syntax, tone, and register.

### 5. Pre-Submit Privacy & Hardened Subjective Rubric Bindings (V5B)
- **Pre-Submit Data Shield:** Enforces strict privacy invariants during active attempts in `apps/learning/testbank.ts` and `packages/contracts/testbank-privacy.mjs`. Inline answers, candidate defenses, and model solutions are completely stripped from `task.prompt` and HTTP `GET /mock-attempts/:id` until final submission.
- **Unambiguous 1-to-1 Rubric Matching:** In `apps/learning/mock-subjective-rubric.ts`, model essays and solutions are linked only when an exact, unique 1-to-1 match exists between the question stem and the answer key block. Ambiguous or duplicate questions default to `referenceScope: 'unknown'` without guessing.
- **No Long Prose Keyword Extraction:** Long sample essays (up to 6,000 characters) provide `referenceText` with `keypoints: []`, preventing arbitrary prose words from distorting grading.
- **Vietnamese Analytical Problem Handling:** Correctly handles `Phần 3: Phân Tích Cơ Chế & Bài Toán Khoa Học Chuyên Ngành` across specialized STEM exams without falling back to prompt text.

---

## Part B: What Antigravity Completed & Certified in QUEUE-77..86

### 1. Dialogue Speech Pipeline & Audio Hygiene (QUEUE-77)
- **Speaker Label Sanitization:** Implemented `stripSpeakerLabelsForSpeech` to strip character dialogue prefixes (`Alice: `, `Bob: `, `Bác sĩ: `, `Li Ming: `) from speech synthesis inputs across `apps/web/src/dialogue-speech.tsx` and lessons.
- **Pacing & Prosody Variation:** Introduced a 250ms conversational queue pause between dialogue turns, alternating pitch dynamically (0.95 masculine, 1.08 feminine).
- **Clean Speaker Badge UI:** Renders non-intrusive `<SpeakerBadge>` tags (`aria-hidden`, `user-select: none`) in dialogue streams while preserving raw text in reading assessment passages (`apps/web/src/assessment-passage.tsx`).

### 2. High-Contrast Dark Mode & Polish (QUEUE-77)
- **Theme-Aware Native Selects:** Added `color-scheme: dark` and explicit `#0F172A` background styling to `<select>` dropdowns, eliminating low-contrast white-on-white text in dark mode.
- **Circular Icon Action Buttons:** Standardized oval pill buttons to circular 36x36px controls with 1:1 aspect ratios and hover effects.
- **Header Cleanliness:** Removed redundant text labels from the topbar navigation, integrating clean SVG icons.

### 3. Native SVG `<AppIcon />` & Living Flame Streak Effect (QUEUE-78)
- **Complete AI Emoji Replacement:** Replaced generic AI emojis with a dedicated zero-dependency SVG icon system (`<AppIcon name="..." />` in `apps/web/src/app-icons.tsx`) across all 20+ frontend views.
- **Multi-Layered `<LivingFlameEffect />`:** Built an interactive SVG turbulence & displacement streak indicator (`apps/web/src/living-flame-effect.tsx`) featuring an ambient heat glow, flickering flame body, bright gold-white inner core, floating ember particles, and monospace day counter.
- **Border-Free History Badges:** Cleaned up `.history-score-pill` in `private-history.tsx` by removing heavy borders, using a 12% alpha tinted background and a 6px status indicator.

### 4. Sliding Sidebar & Real-Time Multi-Turn AI Assistant (QUEUE-79)
- **Collapsible Fluid Sidebar:** Built a smooth sliding sidebar navigation with `localStorage` state persistence, controlled by a 36x36px circular toggle button (`PanelLeftClose` / `PanelLeftOpen`) in the header and sidebar edge. Utilizes a cubic-bezier ease-out transition that frees up 100% viewport width when collapsed.
- **Modern Messenger/Linear Style Chatbox:** Redesigned `apps/web/src/lesson-assistant.tsx` into a real-time conversational thread with right-aligned amber user bubbles, left-aligned frosted-glass AI bubbles with round avatars, a 3-dot wave typing indicator, prompt shortcut pills, and smooth auto-scrolling.

### 5. Matchmaking Safety & Cooldown Logic Remediation (QUEUE-80, 81)
- **Zero Synthetic Security State:** Refactored `apps/web/src/matchmaking-safety-and-cooldown.tsx` so that when callbacks return empty or fail, the system fails closed with `status: 'error'` instead of inventing fake server confirmations.
- **Monotonic Cooldown Countdown:** Fixed `computeMonotonicCooldownRemaining` to calculate `elapsedMs = Math.max(0, nowMs - receivedAtMs)` dynamically, ensuring cooldown timers count down accurately to 0s rather than freezing at 30s.
- **TypeScript Interface Alignment:** Added the `action?: string` property to `SafetyActionResult` to resolve compiler error `TS2339`.
- **Integrated Timezone Settings & Anti-Abuse Rules:** Embedded the 720h cooldown and UTC streak conditions into `study.tsx` and transparent matchmaking rules into `community.tsx`.

### 6. Elimination of Aborted Requests & Bento Grid Layout (QUEUE-82)
- **Conditional Fetch Guards:** Added safeguards to prevent unconditional API requests (`/srs/deck`, `/lessons/:id`, `/attempts/active`) when required enrollment or lesson IDs are absent, while preserving Codex's `srs-lesson-binding` and `workshop` logic.
- **Compact Bento Grid Architecture:** Applied clean 2-column Bento Grid styling to `DirectActionDeck`, `QuickSrsWarmup`, `LessonReading/Vocabulary`, and `Visualizers` on desktop viewports (>= 1024px), reducing vertical scroll height by ~40% while stacking smoothly on 320px mobile screens without horizontal overflow.
- **Selector Parity & Hit-Target Stability:** Retained 100% of DOM attributes (`data-testid`, `role`, `aria-*`) and preserved CSS Hit-Target rules (`transform: none !important; transition: none !important`) for `.sino-vietnamese-tag` and `.interactive-hanzi-token`.

### 7. Practical Pack Cycles 29 & 30 Integration & Studio Expansion (QUEUE-83)
- **New Practical Learning Material:** Added `master-packaged-practical-cycle-29.md` (Medical Communication, Travel & High-Speed Rail) and `master-packaged-practical-cycle-30.md` (System Design, Technical Interviews & Agile Meetings) to `TaiLieu/` and registered them in `scripts/build-tailieu-vault-index.mjs`, expanding supplemental lessons to 36.
- **Trilingual Studio Expansion:** Expanded contrastive triples in `apps/web/src/trilingual-studio.tsx` to 16 cards across 4 core domains, featuring grammatical notes and anchor vocabulary without synthetic percentage scoring.

### 8. Forensic Recovery of 10,384 MCQs from `ungraded-choice` (QUEUE-84)
- **Zero Source Modification:** Maintained complete source integrity across all 248 `TaiLieu/testbank-*.md` files without manual edits or data resets.
- **Parser Intelligence Upgrade:** Upgraded `scripts/build-testbank-index.mjs` with question prompt indexing (`promptKeys`), section-scoped heading parsing (`headQ`), and multi-lingual punctuation support (`正确答案：A。`, `Correct Answer: A.`).
- **Verifiable Differential:** Recovered **10,384** previously unparsed choice questions into objective graded questions (increasing from 45,442 to **55,826**, +22.8%), while reducing `ungraded-choice` by 76.6% (from 13,558 to 3,174) under strict fail-closed validation.

### 9. Hardened Pre-Submit Privacy & +223 Bound Rubric Models (QUEUE-85)
- **Rubric Header Isolation:** Isolated rubric titles and candidate model defense responses from subjective prompts in `scripts/build-testbank-index.mjs` and `apps/learning/mock-subjective-rubric.ts`.
- **Bound Rubric Expansion:** Increased bound `task-solution` rubric models from 2,245 to **2,468** (+223 tasks) across the 248 testbanks, eliminated 285 phantom rubric tasks, and verified 0 prompt leaks across all active attempts.

---

## Part C: Honest Real-World Limitations & Backlog for Future Phases

In strict adherence to the Zero-Deception Mandate and project verification rules, the following real-world operational constraints and external boundaries remain active:

1. **Human Linguistic Calibration for AI-Synthesized Content:**
   - All newly generated practical materials (Cycles 27–30) and master dossiers carry the required provenance tag `[PROVENANCE: AI-SYNTHESIZED]`.
   - While syntactically valid and structurally balanced across CEFR/HSK levels, full pedagogical and idiomatic certification requires review by certified native-speaker educators before commercial deployment.

2. **Physical Acoustic Device & Environment Calibration:**
   - Pronunciation scoring in `local-speaking.tsx` and speech recognition components operate via Web Audio API analyzers and deterministic string heuristics.
   - Physical acoustic microphone variations, ambient background noise suppression, room reverberation, and hardware gain calibrations were not certified on physical hardware.

3. **External Multi-Node PostgreSQL Cluster:**
   - The test suite verified 849 unit, integration, and security tests with in-memory SQLite and mock repositories.
   - The 2 skipped native PostgreSQL tests (`tests/checkpoint-native-deadline.test.ts` and `tests/checkpoint-native-row-lock.test.ts`) require a live external PostgreSQL 18 instance with `TARGET_POSTGRES_URL` to evaluate native concurrency row-locking.

4. **Zero Live Deployment / Production Promotion:**
   - No cloud deployments, third-party API spend, DNS migrations, or public repository releases were executed. All verifications remain strictly `VERIFIED_LOCAL`.
