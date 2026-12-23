---
status: active
owner: trust-safety
last_verified: 2026-12-19
---

# Ranking identity and visibility

The Rankings page lets a learner opt in and choose Anonymous or Display my name. Community owns this preference; changing it leaves Identity.name and earned match results intact. Existing preferences keep their named mode and opt-in state during migration. A new account starts opted out with Anonymous selected.

One persisted alias applies across the account's language boards. The server generates `Learner-` plus 12 random hexadecimal characters using the platform crypto library; it is independent of user ID and email. Migration `community-003` assigns aliases to old rows and adds a unique index. New insert collisions retry at most three times with `ON CONFLICT DO NOTHING`, preserving the transaction. Aliases are display labels, not authentication credentials or verified identity.

`GET/PUT /rankings/preferences` retains `optIn` and `displayName` compatibility and adds `displayMode`, `anonymousLabel` and `revision`. New UI writes send `expectedRevision`; a per-account advisory lock and row lock reject a stale write with 409. An absent preference reads as revision 0, and its first saved revision is 1. Legacy PUTs omitting the new mode preserve an existing mode. While anonymous, submitted `displayName` values are ignored and the response's `displayName` is the actual server alias; caller-supplied alias or user ID fields are rejected. An old malformed named label cannot prevent opting out.

The public board and owned preference projection both substitute the alias whenever mode is anonymous. Ranking DTOs contain name, points and match count, without account IDs or emails. Boards retain their target-language and `foundation-v1` ruleset filter; settlement still uses user and match IDs rather than display names. Opting out removes the user from every board without deleting results, and a later opt-in restores the same totals. Ties use a deterministic public-label order after points and match count.

The logged-in account header and authorized private match records retain their existing identities. Changing ranking visibility affects subsequent ranking responses; it cannot erase a named snapshot previously downloaded by another client.

Community and Gateway return `Cache-Control: private, no-store` for ranking paths. The UI clears displayed rows before writing or refreshing, serializes its own writes, checks server revisions and refetches after an uncertain/conflicting response. Account keys, abort signals and read epochs ignore old-account or old-context responses. Refocusing a tab refreshes its board and preference, so a held older named response cannot replace the newer anonymous view. The Refresh button provides an explicit update; the feature does not poll an AI model or add a background leaderboard poll.

The table identifies the target language and Foundation assessment scope and localizes headings, points and match counts in VI/EN/ZH. Its four columns remain readable at 375px. The server returns at most 100 rows and uses a language/ruleset/user index including points. Aggregate work still depends on the stored match history; native tests establish behavior, not production aggregation capacity. Existing request metrics and database/Gateway deadlines apply.

Verification seeds an actual legacy schema before the additive migration, preserves its points and named consent, exercises anonymous and old-client payloads, tests alias uniqueness and concurrent revision conflicts, and checks opt-out with malformed legacy names. Native browser tests settle real EN and ZH ranked matches through the match APIs, inspect ranking JSON/headers, change named→anonymous, release a delayed old named response, switch all three UI languages, retry a stale preference and verify retained peer points. The existing ranked/practice/block and locale/handwriting flows also pass. Final counts and the inspected mobile frame hash are recorded in `follow-up-ranking-evidence.json` after acceptance checks finish.
