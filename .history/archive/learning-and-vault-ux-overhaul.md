# Learning Flow & TaiLieu Vault UX Overhaul Specification

## 1. Research & Audit Grounding

### 1.1 Codebase Friction Audit (Verified)
- **Learning Wayfinding & Onboarding (`apps/web/src/study.tsx`, `apps/web/src/daily-study-plan.tsx`, `apps/web/src/onboarding-state.ts`, `apps/learning/adaptive-session.ts`):**
  - New learners are defaulted via `localStorage` (`polyglot_onboarding_mode:<userId>`) to `"zero_start"`, yet have no guided entry flow to select target language, goal, daily time budget, or explicitly choose between **"Start from Absolute Zero"** vs **"Quick Diagnostic Placement"**.
  - Dashboard (`study.tsx`) distributes action stations (`DirectActionDeck`, `DailyStudyPlan`, `FsrsRetentionPanel`, `CourseCurriculum`) without a single unified **"Where I Am / What I Am Learning Now / Best Next Action"** mental model or transparent rationale + estimated minutes per recommended step.
  - `apps/learning/adaptive-session.ts` builds static `70/20/10` slots without a closed-loop policy that learns from per-learner and cohort outcomes (completion, skips, accuracy, response speed, FSRS-5 lapses).
- **TaiLieu Vault ("Thick Book Paralysis") (`apps/web/src/library.tsx`, `apps/learning/vault.ts`):**
  - `library.tsx` presents a flat grid of 12 resource cards with Language / Level / Category / Skill filters, and opens an entire Markdown document at once (`VaultResourceDetail.markdown` inside `<SafeMarkdown>`).
  - Learners lack **Read-Time & Format** filters, **Recommended for Your Level** beginner-safe shelves, **Guided Reading Packs** grouping related documents, **Document Briefing Headers** (TL;DR, level, read time, key takeaways), **Chunked TOC + Section Stepper with persisted resume bookmarks**, and direct **Study Bridges** (1-click save to FSRS-5 SRS deck, 3-minute document-derived Micro-Drill, and section-anchored Ask Tutor).

### 1.2 Industry UX Benchmark Synthesis
- **Duolingo Path & Speak:** Value-first zero-friction onboarding; eliminate upfront cognitive overload by presenting one clear primary "Best Next Action" with an estimated time budget.
- **Busuu & Khan Academy Mastery:** Explicit "Where I Am" mastery breakdown paired with goal-driven track customization and competency-gated progression (prerequisites never skipped for zero-knowledge learners).
- **LingQ / Readlang:** Content-centric reading studio that transforms raw texts into interactive learning bridges—chunked sections, instant term capture into SRS flashcards, and contextual comprehension checks.
- **Mobbin MCP Status (`UNVERIFIED`):** Live Mobbin screen retrieval could not run in this session because the `mobbin_mobbin` plugin requires user authentication. UI decisions follow `ui-ux-pro-max`, `modern-web-guidance`, and Polyglot's Icon-First / Minimal-Text design system.

---

## 2. Self-Evolving Recommendation System Architecture (`packages/contracts/self-evolving-recommender.ts` + `apps/learning/recommender.ts`)

### 2.1 Arms & Contextual Features
- **Candidate Arms (5):**
  1. `fsrs_due_review` — overdue or due FSRS-5 SRS recall items
  2. `next_curriculum_lesson` — next sequential lesson in the learner's active track
  3. `mistake_clinic_rescue` — targeted remediation for unresolved Mistake Clinic error clusters
  4. `root_bridge_repair` — prerequisite concept bridge detected by `mastery-graph.ts`
  5. `vault_graded_reading` — level-appropriate reading pack/document from `data/vault/`
- **Context Vector $\mathbf{x} \in \mathbb{R}^5$:** `[isBeginner, dueLoadRatio, errorPressure, timeBudgetRatio, recencyGapRatio]`

### 2.2 Closed-Loop Online Adaptation (Zero-USD Local Node 24 + PGlite / PostgreSQL 18)
- **Reward Signal $r \in [0, 1]$:**
  - Base completion vs skip (`skipped = 0.05`, `completed = 0.45`)
  - Accuracy term (`+ 0.30 * accuracy`)
  - Retention / follow-up term (`+ 0.15 * retentionFollowUp` or lapse penalty `- 0.10 * min(2, lapsesDelta)`)
  - Efficiency bonus (`+ 0.10` when response latency is within healthy fluency range)
- **Policy Update (`updatePolicyFromOutcome`):**
  - Exponential forgetting ($\gamma = 0.97$) prevents stale early history from locking the policy.
  - Beta posterior per arm: $\alpha_a \leftarrow 1 + \gamma(\alpha_a - 1) + r$, $\beta_a \leftarrow 1 + \gamma(\beta_a - 1) + (1 - r)$.
  - Bounded online contextual weight vector $\mathbf{w}_a \in [-1.5, 1.5]^5$ updated via bounded step $\eta = 0.12$ proportional to $(r - \hat{\mu}_a)\mathbf{x}$.

### 2.3 Four Non-Negotiable Safety Guardrails
1. **Prerequisite & Zero-Start Gate:** Hard-filters any candidate whose `minLevel > learnerLevel` or whose prerequisites are incomplete. Zero-knowledge learners (`zero_start` / level `<= 1`) NEVER receive advanced/C1-C2/HSK7-9 items.
2. **Sparse-Data Deterministic Fallback:** When `policy.totalOutcomes < 5`, bypasses stochastic sampling and orders deterministically by FSRS-5 urgency + curriculum sequence + cohort prior.
3. **Bounded Exploration:** Exploration probability is capped (`explorationRate <= 0.15`) and supports deterministic seeded evaluation for reproducible testing.
4. **Anti-Repetition Diversity:** Penalizes recently shown `itemId`s and repeated consecutive arms unless no eligible alternatives exist.

### 2.4 Dual-DB Schema (`learning-recommender-v1`)
- `learning_onboarding_profiles`: `user_id PK`, `target_language`, `goal`, `daily_minutes`, `entry_path` (`zero_start | placement`), `completed_at`, `updated_at`.
- `learning_recommender_policy`: `(user_id, language) PK`, `policy_json JSONB`, `total_outcomes INT`, `updated_at`.
- `learning_recommender_cohort`: `(language, arm) PK`, `alpha DOUBLE PRECISION`, `beta DOUBLE PRECISION`, `samples INT`, `updated_at`.
- `learning_recommender_events`: `id UUID PK`, `user_id`, `language`, `arm`, `item_id`, `context_json JSONB`, `reward DOUBLE PRECISION`, `outcome_kind TEXT`, `created_at`, `resolved_at`.

---

## 3. TaiLieu Vault Active Study Hub Architecture (`packages/contracts/vault-reader.ts` + `apps/learning/vault-progress.ts`)

1. **Zero Raw Data Modification:** Raw files under `TaiLieu/` and `data/vault/` remain untouched. All briefings, section chunks, micro-drills, and **Guided Reading Packs** are computed deterministically at read time via `vault-reader.ts`.
2. **Discovery & Guided Shelves (`library.tsx` + `/v1/vault/recommendations`):**
   - **Continue Reading** shelf backed by `learning_vault_reading_progress` (`GET/PUT /v1/vault/progress`).
   - **Recommended for Your Level** shelf powered by Task 4's recommender & onboarding level (beginners see `A1-A2` / `HSK1-3` graded readers first).
   - **Guided Reading Packs** grouping related documents by topic/level/language with ordered steps and total reading time.
   - Multi-facet filters expanded cleanly with **Format** (`graded-reader`, `study-guide`, `reference`, `exam-prep`) and **Max Read Time** (`<= 5m`, `<= 15m`), preserving existing `vault.test.ts` contracts and `503 VAULT_UNAVAILABLE`.
3. **Active Study Reader (`vault-active-reader.tsx`):**
   - **Document Briefing Header:** TL;DR summary, difficulty badge, estimated study minutes, top takeaways, suggested study mode.
   - **Chunked & Trackable Reading:** Collapsible `<details>` Table of Contents + bite-sized section stepper (Chunked vs Full view) + persistent section bookmark & completion percentage.
   - **Actionable Study Bridges:**
     - **Save to FSRS-5 Deck** (`POST /v1/srs/cards/mine` persisting directly into `learning_srs_cards` so mined Vault terms appear in `GET /v1/srs/deck`).
     - **3-Minute Comprehension Micro-Drill** derived from document sections/key terms (`buildVaultMicroDrill`).
     - **Ask Tutor / Explain Simply** anchored to the active section heading & excerpt (`polyglot.open-assistant` event with prefilled section context).
   - All document Markdown rendered strictly through `<SafeMarkdown>` (zero `dangerouslySetInnerHTML`).
