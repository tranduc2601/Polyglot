# P08-FIXTURE-DB-01

The current 17-file checkpoint/access baseline reproduced 93 passed, 1 failed and 2 native-only skips. The HTTP test's ordinary scoped Tutor request timed out with `503 HELP_DEADLINE` after 35 seconds.

The fixture passed the same single-connection PGlite database to both Learning and Tutor. Tutor correctly rechecks exam authorization while committing history; that callback reads Learning. With the shared embedded connection, the read waited on the Tutor transaction that was awaiting the callback. Production uses separate service databases, so this fixture did not represent that boundary.

The fix opens a separate Tutor database handle, directs its two message assertions to that handle and closes it during cleanup. Embedded mode now uses independent PGlite databases; native mode uses independent pools in the same newly isolated test database. No assertion, request deadline, authorization check, production database implementation or product behavior changed.

Focused reproduction after repair: 1 passed, native exit 0, 11289.6456ms. Current full checkpoint/access source suite: 94 passed, 0 failed, 2 skips, 34352.6974ms. The two skips explicitly require native PostgreSQL transaction clocks/row locks.

Fresh native runs against the owned PostgreSQL 18 cluster then passed:

- HTTP protocol/recovery and Tutor interaction: 1 passed, 0 skipped.
- Repository settlement/grants/history and transaction-clock/lock boundaries: 13 passed, 0 skipped, including both skipped embedded cases.
- Concurrent checkpoint submission/curriculum upgrade: 1 passed, 0 skipped.
- Course access/migration and lesson/work/Tutor bypass protection: 1 passed, 0 skipped.

Private child logs and exit receipts: `p08-native-race-postp07-http-df24585f442f`, `p08-native-race-postp07-repository-ab79328ae416`, `p08-native-race-postp07-upgrade-race-40b5ad08f549`, `p08-native-race-postp07-access-47c1634edc2e`. Each retained a new fixture database, preserved all preexisting database OIDs, verified unchanged source fingerprints and kept the published audio manifest unchanged. These SQL tests use measured one-second PCM fixtures and are not canonical listening or voice-quality evidence.

Separate read-only canonical validation prepared 34 real-WAV forms from all 17 current published native releases; no attempts were issued. Computed disclosed durations range 26–166 minutes. This measures the current timing policy and media containers, not calibrated external exam duration or learner performance.

After all fixtures, the existing main QA 22-table baseline remained exact: 834 enrollments, 1143 results, 639 total lessons and 1198 revisions (`p07-canonical-preservation-after-1792687160642.json`). Typechecks passed. No main checkpoint flag or migration was activated by this repair; canonical runtime/browser acceptance remains the next P08 gate.
