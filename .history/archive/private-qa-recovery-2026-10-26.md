# Private P09/P10 QA recovery — 2026-10-26

B47 inspected the existing private QA startup contracts and actual local listeners. No QA process or database was opened. Main Polyglot BE5984 and FE17684 remained bound on loopback4100–4104 and5174.

The P10 manager requires5GiB free physical RAM and6GiB free virtual memory. At07:45UTC available physical RAM was2.84GiB, so recovery was not started. This admission remains unchanged. Ports5196/5199,4200–4204/4207 and5449 were absent.

The other PostgreSQL listener5432 belongs to the installed Windows service postgresql-x64-18, whose configured data directory is D:/Postgre/data. This is distinct from the recorded QA cluster .data/pg-core on5449. The service was not probed, stopped, reconfigured or used as a replacement.

The old P10 entry pins source635e70cb and postmaster8248/birth from23October; the manager also uses exclusive historical log/config files. The older core resume disables assessment/media. These entries must not be rerun unchanged or treated as current feature readiness.

The first native cluster identity command, pg_controldata.exe, was rejected by Lean-ctx before execution; the combined pg_ctl status segment did not run either. No alternative path bypassed that restriction. Once RAM and tool access are available, recover only after verifying expected cluster system ID7693119617659604532, data directory/port/process birth, existing database identities and fresh cold backup. Then use a reviewed, uniquely owned launcher with providers off, preserved rows, loopback-only access and explicit teardown. Do not lower admission or borrow the other service's authority.

The existing external manual TXT received one appended recovery block, preserving every original byte and user annotation; credentials were not printed/copied. It includes a request to free RAM and an optional additive allowlist command for pg_controldata.exe/pg_ctl.exe. Start-Process itself is already allowed.

Evidence: D:/Desktop/t-i-2/polyglot-workspace/backlog-20261025/qa-recovery-B47-evidence.json and manual-B47-append-evidence.json. This is discovery and a blocked recovery, not P09/P10 physical-device, permission, recording, IME, caption-quality or TURN acceptance.
