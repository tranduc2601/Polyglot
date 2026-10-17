# Internal assertion clock boundary

Two browser runs received `SESSION_EXPIRED` while the exact QA sessions remained
active, unrevoked and valid for roughly30days. The later request started at
2026-10-17T16:45:25.995Z and completed in about6ms. Its trace is retained privately;
cookies, credentials and assertion bodies are excluded from this report.

A first732-request probe passed. A longer probe using the same still-valid
session reproduced10 failures among1,452 requests, through direct Identity,
Learning-to-Identity and Gateway-to-Learning-to-Identity paths. Temporary
diagnostics ran only after signature verification and recorded numerical times,
without tokens or principals. All10 rejections had an issued-at second ahead
of the verifier's captured second. At eight observations, the verifier's later
millisecond clock was still1ms before that second; two crossed the boundary
during verification. The original browser traces lack internal claim diagnostics,
so this reproduces their failure class without reconstructing each old request.

The installed Node24.16.0 Windows implementation uses a process-local interpolated
clock with periodic resampling. Its [Windows clock implementation](https://raw.githubusercontent.com/nodejs/node/v24.16.0/deps/v8/src/base/platform/time.cc)
and [current-time entry point](https://raw.githubusercontent.com/nodejs/node/v24.16.0/deps/v8/src/base/platform/platform-win32.cc)
support the explanation for small clock differences between processes. The
measured signed-claim rejections are the direct evidence for this application.

Default assertion issuance now starts1second before the issuer's current whole
second. The verifier still rejects future claims, expired claims, bad signatures
and spans longer than60seconds. Remaining validity becomes shorter; there is no
added verification tolerance. Explicit time arguments retain their existing
behavior. Identity still checks the actual session and current role on every
request. Account-session lifetime, assessment deadlines and credit-day clocks
are unchanged. A clock difference outside this small issuance allowance fails
closed; deployment clock synchronization remains necessary.

The Identity validator now distinguishes an invalid internal assertion from an
expired account session: the former returns503 `AUTHORITY_UNAVAILABLE`; an actual
expired or revoked session retains401 `SESSION_EXPIRED`.

The1ms boundary regression failed before the change and passed after it. Fresh
native checks confirm active access200, wrong signatures/future/expired claims401,
invalid authority503, and captured assertions denied401 immediately after logout.
The original failed QA account was left unchanged. A two-minute boundary run
then passed7,212/7,212 requests, and the expanded browser regression passed32/32.
This is bounded local validation, not a production capacity or security audit.
Temporary diagnostic code was restored byte-for-byte before the final fix;
no diagnostic token logging remains in source.
