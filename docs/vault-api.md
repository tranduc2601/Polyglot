# TaiLieu vault and course supplements

Build from the implementation repository: `node scripts/build-tailieu-vault-index.mjs`. Default input is `D:/Desktop/t-i-2/TaiLieu`, read-only; output is ignored server data in `data/vault/`. Optional arguments specify source/output directories. The compiler scans every Markdown file recursively, skips links, fingerprints original bytes, and writes a catalog, immutable generated Markdown copies and normalized lesson data. Catalog/document/lesson IDs are stable; a changed normalized lesson gets a new ID, preserving old attempts. Restart the learning service after a rebuild to load its catalog snapshot and install lesson additions. No service was restarted by this task.

The vault stays outside `apps/web/public` and the browser bundle. Subject/language/level extraction is rule-based metadata, not an independent pedagogical certification. `inferredLevel: true` indicates broad searchable coverage when the source does not declare a level. Search covers titles, source names and bounded section introductions; full Markdown loads only when opened. Major sections and whole documents are discoverable; resource counts include both, so they are not a count of distinct lessons or exam papers.

All paths below are browser paths through Gateway; Learning receives the same path without `/api`. Vault routes require a session and use private/no-store caching. Existing course/lesson access and entry-placement rules also apply to supplements.

| API | Request | Response |
| --- | --- | --- |
| `GET /api/v1/vault` | `q` ≤160 characters; comma-separated `language`, `level`, `category`, `skillTags`; optional `kind=document` or `kind=section`; `page` 1–100000, `pageSize` 1–100 (default20) | `VaultPage`: items, total, page, pageSize, pageCount, hasNextPage, revision, facets |
| `GET /api/v1/vault/:id` | Catalog resource ID | `VaultResourceDetail`: metadata + full section/document Markdown + revision |
| `GET /api/v1/courses/:id/supplemental-lessons` | `page` ≥1, `pageSize` 1–50 (default8) | `SupplementalLessonPage`: optional summaries, per-user completed, total, hasNextPage |
| `GET /api/v1/courses/:id` | Existing course ID | Existing release and lessons plus `supplementalLessonCount`, `supplementalLessons` (first8 summaries) |
| `GET /api/v1/lessons/:id` | Supplemental lesson ID | Normal public lesson, with answer keys removed |
| `POST /api/v1/attempts` | Normal `{lessonId,mode}` | Existing attempt workflow; submit, replay, history, revision and productive-work APIs apply |

Filters intersect across facets. Language/category/level selections are OR within their facet; selected skills are AND. Multiple search words are AND, Unicode/case/diacritic insensitive. Unknown filters/invalid bounds return400. Missing built catalog returns503 `VAULT_UNAVAILABLE`; unknown resource404. No disk paths are accepted from clients. Source locations are corpus-relative and Markdown must be rendered as text or with sanitization; never execute source HTML or local file links.

The six category strings and seven level groups are declared in `packages/contracts/vault.ts`. Client exports in `apps/web/src/api.ts`: `searchVault(query, signal?)`, `useVaultCatalog(query, revision?)`, `getVaultResource(id, signal?)`, `getSupplementalLessons(courseId, page?, pageSize?, signal?)`. Filter fields in `VaultQuery` are arrays; the helpers serialize them to CSV. AbortSignal cancels abandoned requests. Reset page to1 when filters change.

Generated instructions retain their actual source locale. Vietnamese compiler scaffolding uses `vi`; explicit EN/VI task labels are retained; unlabelled mixed source notes use `und` and the normal source-text fallback. Missing title/gloss translations stay absent. They are never copied into another locale and represented as a translation. A normalization change gets new immutable lesson IDs; old revisions remain readable for their owners.

The compiler selects nineteen units from the English/Chinese packaged dossiers and expansion pack, enriching incomplete vocabulary/assessment scaffolds with explicit source-derived practice. Two Foundation aliases make twenty-one optional lessons across seventeen courses. They are visibly source-attributed, AI-synthesized/normalized and not editorially certified. Missing locale strings fall back to available source language; do not label Vietnamese text as an English translation. Course requirements and pinned release pointers are preserved. Supplemental completion is stored in `vault_lesson_completions` separately from mandatory enrollment completion; it cannot inflate mandatory course completion or checkpoint eligibility. Existing learner history/revisions are retained.

Verification: `node --test tests/vault-index.test.mjs tests/vault-lessons.test.mjs`; `node --import tsx --test tests/vault.test.ts tests/vault-course.test.ts`; actual built-corpus integration `node --import tsx tests/native/vault-corpus.mts`; structural corpus verification `node scripts/verify-vault-output.mjs`; `npm.cmd run typecheck`.
