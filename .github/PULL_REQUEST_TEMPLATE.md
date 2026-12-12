## Summary
<!-- What problem does this PR solve, and why is this the simplest root-cause fix? -->

## Verification Evidence
<!-- Paste verbatim command results (never fabricate counts or omit failures). -->
- [ ] `npm run verify` (`guardrails`, `audit:security`, `typecheck`, `build:server`, `build`) passed
- [ ] Relevant test suites ran and passed without `.skip`, `.only`, or weakened assertions
- [ ] Dependency / DB migrations keep schema compatible cleanly and use `CONCURRENTLY` for index additions where required

## Safety & Boundary Checklist
- [ ] Zero secrets, `.env`, `.data/`, `backups/`, logs, or temporary workspace files staged
- [ ] `apps/community` and `apps/tutor` remain decoupled from `apps/learning/content.ts`
- [ ] Existing baseline tests under `tests/` remain unmodified (new behavior adds dedicated new tests)
- [ ] No pre-submit answer keys, prompts, or PII leaked in responses or logs
