# Learning-core native PostgreSQL evidence

05 October2026. An agent-created PostgreSQL18.3 QA cluster lives in gitignored `.data/pg-core`, listens only on127.0.0.1:5449 and uses generated local SCRAM credentials. It is separate from the existing Windows PostgreSQL service on5432 and the configured Docker learner database on5448. No learner volume, `.env`, existing service or learner account was reset or altered.

Installed binaries were detected from the Windows service executable at `D:\Postgre\bin`; `postgres --version` reports18.3. `initdb` succeeded and `pg_isready` reports accepting connections. The hidden breakaway server PID15336/startUTC2026-10-05T09:54:47.913305+00:00 remains WinAPI-live. `.data/pg-core-job.json` records ownership and startup; `.data/core-runtime-observation.json` records native process handles/times. Observe this exact server; do not stop the unrelated user's service. Later cleanup may stop only this agent-created cluster after required checks end.

`.data/pg-core-check.mts` connects to this server with `pg`, checks version/database, and creates a uniquely named schema in `polyglot_core_test`. Its cleanup closes app/pool and drops only that guarded QA schema. It seeds all17source courses/169lessons, then exercises A1/B1/C2 and Chinese1/5/9:

- Enroll and grade the increasing-band diagnostic; open the appropriate authored lesson. Listening, speaking and handwriting retain unassessed status.
- Issue a real source-passage exam without unit/answer/feedback fields, grade it and find the server-created history entry.
- Send two concurrent saves against revision0: exactly one200 and one409. Replay the winning command and receive the identical saved result.
- Another principal's lesson work and portfolio are empty. Submit, self-review without a proficiency score, reload exact text/version, and obtain metadata without text/checks.

Final script exits0, `.data/pg-core-check.log` lists all six flows. Initial QA fixture expected200from a newly created enrollment; the route correctly returns201. The fixture was corrected, with the initial assertion retained in `pg-core-check-fixture-red.log`. This was a fixture error, not a product regression or weakened ownership/concurrency check.

Evidence is real PostgreSQL plus Learning HTTP injection with an explicitly stubbed principal validator. It is separate from live Identity/gateway/browser integration and from a rebuilt Docker deployment. Current Docker Desktop fails to bind `sailor-ingest.sock` and then exits; `.data/zh9-docker-start-failure.log` captures that fresh startup error. The socket file was absent when inspected; no deletion, factory reset or system networking change was performed. The full core goal still needs its supported full-stack flows and final audit.

## Fresh full-stack verification, 05/10

Actual Identity/session/gateway/native PostgreSQL plus React browser flows pass6/6in45.3s for A1/B1/C2 and Chinese1/5/9. These use the isolated new coreqa domain DBs and six independent processes on4200–4204/Web5196; no request-route mock/principal validator stub in this suite. They exercise real UI placement, band-appropriate next lesson, original reading, private writing save/reload/submit/self-review, independent UI locale, key-free exam, server grade/history and metadata-only private portfolio. Fresh typecheck passes. The initial numbered-question accessible-name fixture error is retained separately and fixed in the test only. Current Docker failure, audio/listening/final audit and production/expert-review limitations remain as above.

## Fresh server-UTC quota verification

The existing productive-work UTC assertions also pass on native PostgreSQL18.3 (1/1,1.5578294s). A disposable owned schema runs the unchanged test with only its DB URL replaced: Pacific/Kiritimati and Etc/GMT+12 sessions,500yesterday commands excluded,500today commands blocked, identical replay accepted at cap and a new command rejected. `.data/native-quota-check.mts`/`core-native-quota.log` record this separate native check. It does not prove multi-node load capacity. Latest npm regression is114/114in56.3228564s, exit0, after all current source/history/daily/audio-zero changes.
