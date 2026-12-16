# Blameless Postmortem Template

- **Incident Title:** `<Short summary>`
- **Severity:** `SEV1 | SEV2 | SEV3 | SEV4`
- **Date / Duration:** `<YYYY-MM-DD HH:MM UTC>` (`<duration>`)
- **Authors / Incident Commander:** `<names>`

## 1. Customer & Error-Budget Impact
- Affected routes/services:
- Availability SLI / 5xx burn rate observed:
- P99 latency peak (`ms`):
- Data loss / corruption check:

## 2. Detection & Timeline (UTC)
- `HH:MM` Alert fired / user report received:
- `HH:MM` On-call acknowledged & collected redacted bundle:
- `HH:MM` Root cause isolated:
- `HH:MM` Mitigation applied (rollback / failover / rate limit):
- `HH:MM` SLOs recovered (`node scripts/check-slo-health.mjs` = `ok: true`):

## 3. Root Cause Analysis (Blameless)
- Direct trigger:
- Contributing factors (5 Whys):
- Why existing guards / Circuit Breakers / Rate Limits did or did not contain blast radius:

## 4. Reflection
- What went well:
- What slowed detection or mitigation:

## 5. Corrective Action Items
| Action | Owner | Type (`Prevent \| Detect \| Mitigate`) | Target Date | Status |
|---|---|---|---|---|
| `<action>` | `<owner>` | `Prevent` | `<date>` | `pending` |
