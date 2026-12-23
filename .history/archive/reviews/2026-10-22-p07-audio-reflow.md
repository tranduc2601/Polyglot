# P07-AUDIO-REFLOW-04

Confirmed product defect, medium severity: pausing a prepared sample near its end and changing from desktop to a 375px viewport could clip the current highlighted word outside the reading area's scroll viewport. The marker and media time remained correct, but the existing follow effect only reacted to token/alignment changes. Resizing a paused reader changed neither dependency.

The regression uses actual published English `en-a1-20` and Mandarin `zh-9-20` WAVs and hash-verified timing sidecars through the owned native services. It checks source-bound highlighting at first/middle/last tokens, playback, pause, speed, replay, horizontal containment and strict containment of the highlighted token after viewport reflow. No routes or media clock were replaced. Seeking sets the actual HTML media currentTime and waits for the existing seek handler.

Before the product change, both strengthened cases failed the viewport-containment assertion: native exit 1, finished 2026-10-22T02:43:27Z, proof `p07-highlight-reflow-red-exit.json` and original traces. The earlier screenshots visibly clipped the paused current word.

The minimal repair observes the reader's size with the native ResizeObserver, reruns the existing marker-follow calculation, and disconnects the observer on effect cleanup. Timing metadata, text, WAVs, voice configuration, playback state and rates are unchanged. After repair both cases passed in 8.2 seconds, native exit 0 at 02:43:57Z (`p07-highlight-reflow-green-exit.json`). The fresh mobile screenshot was inspected; the current Mandarin token is visibly highlighted inside the reader.

Post-repair verification:

- Full current native audio suite: `42 passed (4.8m)`, native exit 0 at 02:51:04Z, `p07-audio-full-after-reflow-exit.json`. It includes all course boundary readings and specific hard Mandarin reading, speaking and pronunciation samples, with browser synthesis forbidden and actual HTTP/WAV/time/duration/rate/stop assertions.
- Audio alignment, bytes and details contracts: 10 passed, 0 failed/skipped, 851.4829ms.
- Main and web typechecks passed; production build passed in 28.49s. JS 649.93kB (gzip 204.79kB), CSS 36.47kB. Existing bundle-size and public-copy callback warnings remain; no performance improvement is claimed.
- All 11,506 actual built WAV/sidecar hashes match their published references; the 5,753-source public and built manifests remain byte-identical at SHA256 `2c383a297463a28830472f9c7fd70e4a0fd6226b8c69e918420365d4b53111cd`, proof `p07-highlight-built-audio-integrity.json`.

No database schema, API, provider or dependency changed. Migration up/down and unrelated database suites were not applicable to this frontend repair. Evidence is controlled installed Chrome 155.0.8059.85, one worker and software rendering; physical mobile rotation, other browser engines and human pronunciation quality are not inferred. The full P07/ordered goal remains open.
