# P07-BROWSER-LOCATOR-01

Confirmed test defect, medium severity. The first current canonical native audio run ended at 2026-10-22T02:23:21Z with native exit 1: 40 passed and 2 failed. Both speaking cases (`zh-9-07`, `zh-9-10`) timed out opening a hidden Worked model summary selected through `.productive-task.nth(1)`.

The actual failed-page snapshots show visible Writing practice and Speaking practice regions, with an additional hidden optional writing task before speaking. `LearningUnitView` renders all writing targets plus optional writing before speaking; `ProductiveTask` already labels each section by its task kind. The positional selector therefore targets the wrong task. No product audio defect was demonstrated by these failures.

The fix selects the exact accessible Speaking practice region. No assertion, timeout, quality gate, audio request, response status, duration, playback speed, stop check or browser-synthesis prohibition changed.

Focused verification against the same current owned native stack, installed Chrome 155.0.8059.85, software rendering, one worker:

```powershell
node node_modules/@playwright/test/cli.js test tests/e2e/audio-core-native.spec.ts --workers 1 --reporter list --grep speaking
```

Actual outcome: `2 passed (8.6s)`, native exit 0, finished 2026-10-22T02:28:36Z. The 40 unchanged cases and 2 focused cases cover 42 distinct cases, rather than one fresh 42-case green run. Original failures and traces remain available in the private owned QA records.

Private evidence: `.data/task5-probes/p07-current-native-audio-exit.json`, its log and output traces; `.data/task5-probes/p07-speaking-audio-locator-exit.json` and its log. The test-only diff passes `git diff --check -- tests/e2e/audio-core-native.spec.ts`. Product code, migrations and dependencies did not change; no rebuild or database migration was needed for this selector correction. Full P07 UI/model gates and the broader authorized goal remain open.
