# Placement navigation and two-session P10 QA — 24 October 2026

The course page hid its placement card after an enrolled learner had a placement level and access. Keep the card available for every enrolled learner. Opening it recovers the existing result or unfinished assessment; the existing retake action opens preparation. It does not reset placement, history, course credit or the server deadline. Unenrolled learners still enroll first.

The regression covers assessed/unassessed learners in Vietnamese, English and Chinese. The real QA A account reproduced the missing control; after the repair A can open the result and retake preparation, while B can open initial preparation. Their history remains unchanged by these reads. The isolated browser fixture is distinct from actual backend evidence.

P10 is tested with two independent browser contexts against the actual private QA. Synthetic Chrome capture supplies test audio/video; actual WebRTC receives audio/video RTP on both sides. Explicit request, peer approval and separate recording start precede a nonempty locally saved clip. Peer withdrawal stops the next recording and prevents saving its pending clip. Deletion and room departure stop recordings, tracks and peer connections. This is not evidence of human voice quality, physical permissions, different devices, NAT or TURN.

Two additional visible, independent Chrome browsers are opened for the user with existing A/B accounts and physical camera/microphone initially off. No synthetic capture flags or permission bypass is used in those browsers. A is placed left and B right. Same-laptop testing requires no phone certificate or firewall change; headphones or disabling playback on one side avoid feedback. A webcam may reject simultaneous access by two browser processes.

All manual steps remain in `D:/Desktop/Polyglot-kiem-tra-thu-cong.txt`. Existing text, credentials and result fields are preserved, with a backup outside the source tree. Browser and QA processes remain bound to the Codex session; availability after app termination or reboot is not promised. Physical/device and whole-project release gates remain open.

Detailed automated results, limitations and preserved harness failures are in `docs/placement-entry-two-session-evidence.json`. Ignored local receipts and screenshots are under `.data/placement-p10-20261024/`.
