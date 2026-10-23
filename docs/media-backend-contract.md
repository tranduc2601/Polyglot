# P10 media backend handoff

The user authorized P10 verification on separate private QA while P09 stays open. Original QA4200/5196 remains separate. The user's frontend origin is `http://localhost:5173`; this authorization does not enable media in that runtime.

This is a source contract, checked against `apps/community/media.ts`, `apps/community/media-ice.ts` and `packages/contracts/media-consent.ts`. Runtime evidence and its limits are recorded separately in `media-current-native-evidence.json`.

The subsequent full Basic application integration is recorded in [media-full-app-qa-evidence.json](media-full-app-qa-evidence.json): one passed native browser test with synthetic capture sources, real login/navigation and five backend services on separate QA. This does not close physical hardware, TURN or P09 acceptance.

## Gateway requests

Use the existing authenticated `/api` proxy and mutation-origin handling. Routes below include the Gateway prefix. UUID identifiers and exact object schemas are required; successful responses use `{data: ...}`.

| Method and route | Input |
| --- | --- |
| `GET /api/v1/media/preferences` | Query `deviceId` |
| `PATCH /api/v1/media/preferences` | `requestId`, `expectedRevision`, `preferences` |
| `POST /api/v1/media/warning-ack` | `deviceId`, `expectedDay`, `expectedTimezone` |
| `POST /api/v1/rooms/:id/media/session` | `sessionEpoch` |
| `GET /api/v1/rooms/:id/media/session` | Query `sessionEpoch` |
| `POST /api/v1/rooms/:id/media/session/close` | `sessionEpoch` |
| `POST /api/v1/rooms/:id/media/signals` | `sessionEpoch`, `signal` |
| `GET /api/v1/rooms/:id/media/signals` | Query `sessionEpoch`, `after` |
| `POST /api/v1/rooms/:id/media/recordings/request` | `sessionEpoch`, `requestId`, `expectedRevision`, `kind` (`audio` or `video`) |
| `POST /api/v1/rooms/:id/media/recordings/decision` | `sessionEpoch`, `requestId`, `expectedRevision`, `allow` |
| `POST /api/v1/rooms/:id/media/recordings/start` | `sessionEpoch`, `requestId`, `expectedRevision` |
| `POST /api/v1/rooms/:id/media/recordings/stop` | `sessionEpoch`, `requestId` |

`preferences` contains exactly four booleans: `sendCamera`, `receiveCamera`, `microphone`, `recordingRequested`. Defaults are all false. Preference revision starts at zero; recording commands require a positive expected revision. The server computes the warning day using the account timezone obtained from Identity. Use the returned day/timezone rather than the client clock.

Recording grants bind room, requester, request ID, revision and participant session epochs. States are `requested`, `approved`, `recording`, `denied`, `stopped`. Approval is separate from starting a recorder. A daily warning acknowledgement does not grant recording permission. Preserve these distinctions in the UI.

Signals are typed offer/answer/candidate messages with their own request ID and destination epoch; reuse the shared validators and existing transport. Do not accept arbitrary signaling JSON or reuse another room's epochs. Room state includes server time and ICE configuration.

## Local device and recording responsibilities

Keep capture off until an explicit user action and browser permission. Local receive controls affect local playback/rendering. On revoke, leave, account switch or device failure, stop capture/recording and release peer resources. Keep unsaved media temporary; saving is a separate local action with account ownership. Existing `local-recordings.ts` implements the browser store; these endpoints do not provide a media upload service.

Current limits include 120 seconds/32 MiB per clip, 15-second session lease, 5-second heartbeat, 120-second signaling retention, 64 KiB SDP and 2 KiB ICE candidates. Use `MEDIA_LIMITS` as the code authority rather than duplicating constants.

## Activation and remaining acceptance

Community reads `COMMUNITY_MEDIA_ENABLED=1`. ICE uses `COMMUNITY_MEDIA_ICE_URLS` (JSON array), `COMMUNITY_MEDIA_ICE_POLICY` (`all` or `relay`) and `COMMUNITY_MEDIA_TURN_SECRET`. TURN URLs require a valid server secret; relay policy requires TURN. Credentials are issued with server-time expiry. Never expose the shared secret in FE configuration.

With media disabled, authenticated media operations return `MEDIA_UNAVAILABLE`/503. Original QA remains disabled. Separate QA uses direct loopback ICE with no external provider; this does not prove TURN, NAT traversal or cross-network connectivity. Physical permission dialogs, camera/microphone hardware, unplug and mobile engines retain their own acceptance gates. Do not mark P09 or the entire P10 complete from headless fake-device evidence.
