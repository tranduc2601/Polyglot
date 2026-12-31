# Polyglot Platform — Agent & Collaborator Rules

## Hidden Domain & Runtime Invariants
- **Budget & DB:** `$0` budget; dual PGlite + PostgreSQL 18 parity (`scripts/apply-indexes-concurrently.mjs` synced for prod indexes; never run concurrent writers on `.data/`).
- **UI Parity:** `vi`/`en`/`zh` locales, Light/Dark/System theme, Basic/Cinematic3D modes, typing vs handwriting, and `320px` zero-overflow stay independent; `-webkit-backdrop-filter` before `backdrop-filter`; zero amber hex tokens (`#F59E0B`, `#D97706`, `#B45309`, `#FBBF24`, `#FCD34D`, `#FDE68A`, `#FFFBEB`).
- **Privacy & Assessment:** Enforce `13+`/`16+` age-gate; never store secrets, PII, or pre-submit answer keys, rubrics, or exemplars in `localStorage`, `sessionStorage`, or active exam payloads; server time and grading remain authoritative; never mark mocked AI as live AI.
- **Code & Testing:** Strictly zero comments (no line, block, or JSX comments) in added/edited code; zero-fake tests (never weaken assertions or add `.only`/`.skip`/`passWithNoTests`).

## Environment, CLI & Forbidden Paths
- **Windows PowerShell 5.1:** Invoke `npm.cmd`/`npx.cmd` and `"D:\GitHubCLI\gh.exe"` directly (never bare `gh`).
- **Forbidden paths:** Never commit or alter `.env` (except `.env.example`), `.data/`, `data/vault/`, `data/testbank/`, `apps/web/public/audio*`, `backups/`, `polyglot-workspace/`, or files in `../../agent-bridge/locked-manifest.txt`.
- **Verification:** Run `npm run verify && npm run test:ci` before commit/PR (`git config core.hooksPath .githooks`).

## Architecture Lint (`deslop-please`)
- Run `deslop-please --lang ts --ignore wide-directory,long-file --allow .deslop-please.allow` (`npm run lint:arch`) to enforce deep modules and narrow interfaces.
- Fix `module-cycle`, `tangle`, `field-leak`, `shallow-module`, and `time-in-test` from first principles rather than mechanical moves.
- Keep `apps/*` services isolated over HTTP + `packages/contracts/*`; never import `apps/learning/content.ts` in `community`/`tutor` or server modules in `apps/web/src/*`.

## Icon-First, Zero-Text-Bloat UI Design
- Use uniformly sized icon-only controls (`<AppIcon />` or `@phosphor-icons/react`) in headers, navbars, toolbars, and pills; remove redundant text labels when an icon is present.
- Every icon-only control MUST keep localized `aria-label` and `title` across `vi`, `en`, and `zh` with `aria-hidden="true"` on decorative SVGs, preserving keyboard focus and native control semantics.
- Keep visible text only for core learning content, brand wordmarks, numeric metrics, or truly ambiguous actions.
