---
status: active
owner: backend-learning
last_verified: 2026-12-19
---

# Hanzi practice: demonstration, retry and local recovery

10 October fresh verification: four real native Identity/Web Workshop flows pass
4/4 in 21.9s (ordered animation/markers, backwards/order rejection/retry, advanced
and traditional glyphs with narrow scrolled pointer/touch mapping, missing/stale
loads). Four separate fixture-based recovery/storage/account/mode-switch flows
pass 4/4 in 29.8s. These are distinct scopes, not a claim that the fixture uses
real server accounts. A full read-only asset audit checks all 99 shard checksums,
all 9574 characters' exact paths/medians against the pinned installed data2.0.1,
and exact Arphic/HanziWriter license copies. Earlier evidence below is historical;
no server synchronization or certified handwriting score is inferred.

04 October 2026. The active Workshop uses Hanzi Writer 3.7.3 with data 2.0.1: 9,574 supported characters in 99 local shards. Demonstration progressively draws real ordered paths; practice follows those paths in the glyph coordinate system. The legacy three-character templates remain compatibility data.

## Recovery behavior

Workshop remembers the selected Hanzi separately for each account. Switching typing/handwriting modes or reloading returns that account to its selected character. Invalid or missing preferences fall back to 人; switching accounts clears the typed selection field.

Each unfinished exercise records accepted-stroke count, cumulative mistakes, hints and tracing choice under an account-and-character key in browser localStorage. The snapshot must match format version 1, character-data version 2.0.1, owner, character and expected stroke count. Invalid JSON, mismatched versions/owners/characters, completed snapshots and invalid or excessive counters are ignored.

Resume restores the accepted canonical strokes and starts the next stroke using the library's quizStartStrokeNum. Prior mistakes and hints remain in the practice summary: reloading cannot erase errors. Practice/Retry deliberately starts again from stroke one. Completion removes the partial snapshot and retains the completed practice summary. An unfinished pointer gesture is restarted; its raw trail is not stored.

Tracing defaults on for an account/character without a snapshot and restores a saved choice for an existing draft. Callback operation tokens prevent an old writer or load from updating a newly selected character. If browser storage refuses writes, the UI states that progress cannot survive reload and does not show a saved-progress claim; in-memory practice and Resume still work in that mounted session.

The keys are polyglot.hanzi-active.<encoded account> and polyglot.hanzi-draft.<encoded account>.<character>. These are browser-local preferences and practice snapshots, not server-synced learning records. Removing site data erases them. Local practice percentages describe this guided exercise, not certified handwriting proficiency or a trusted ranked result.

## Verification

The real-pointer/browser suite passed 8/8 in 53.0 seconds after the recovery and Workshop fixes. It covers animated ordered paths and median markers, backwards/order rejection and retry, advanced/traditional glyphs, a scrolled narrow touch viewport, missing/stale loads, cumulative-error recovery after reload, account/character boundaries, explicit reset, blocked localStorage and the actual Workshop selection/mode/reload flow.

The snapshot parser is covered by the four passing stroke contract tests. Observed failures before the fixes included missing Resume, a false saved label when writes failed, resetting 学 to 人 on reload and inheriting another account's tracing choice.

Browser component transport/context is isolated; the Workshop case imports the production Workshop and AppContext with a fixture account. These checks do not prove server synchronization, real mobile handwriting recognition or manual device quality.
