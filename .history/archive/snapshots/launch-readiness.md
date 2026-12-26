---
status: historical-snapshot
owner: platform-ops
snapshot_date: 2026-10-26
---

# Đối chiếu yêu cầu và điều kiện ra mắt

> Snapshot nền tảng lịch sử. Các dòng bên dưới về 4+3 bài, TTS và media chưa kết nối không mô tả bản hiện tại. Ngày 25/10/2026, kiểm tra canonical xác nhận 17 khóa × 20 bài; tiến độ mới ở [follow-up](../archive/follow-up-progress.md), [kiểm chứng tiếp tục](../archive/backlog-continuation-2026-10-25.md) và `project-state.md` (tại thư mục workspace cha `outputs/`). N05 calibration, N12 thiết bị thật và N13 media/permission/TURN vẫn mở. Số lượng nội dung và kiểm thử local không thay thế nghiệm thu sư phạm hay điều kiện production.

Mục tiêu lượt tự chủ: có kiến trúc chi tiết, source nền hoạt động và bắt đầu triển khai nhiều module. Điều kiện ra mắt người dùng yêu cầu vẫn là hoàn chỉnh phạm vi cam kết; các phần thiếu dưới đây không được âm thầm gọi là đã xong. “Đã kiểm tra” chỉ áp dụng cho bằng chứng liệt kê, không chuyển một đề xuất kỹ thuật thành lựa chọn sản phẩm đã được người dùng duyệt.

| Nhóm yêu cầu | Hiện thực/bằng chứng hiện tại | Còn phải hoàn thành trước launch |
|---|---|---|
| Memory dự án | State, requirements, journal, architecture/plan/ledger trong file; Git repo riêng | Backup remote và quy trình handoff nhiều chat; đây không phải export mọi event |
| UI VI/EN/ZH | Copy catalog, menu/auth/course/practice/admin/settings; browser desktop/mobile | Rà dịch chuyên môn, lỗi API/email/điều khoản/admin/a11y đầy đủ |
| Locale độc lập | UI đổi giữ draft; account locale được khôi phục, placement giữ ID/draft/deadline qua reload và navigation; explanation/enrollment riêng | Thử đồng bộ nhiều thiết bị, preference merge và mọi dạng bài |
| Anh/Trung ưu tiên | 4 bài EN, 3 bài ZH khởi đầu có giải thích 3 locale | Giáo trình trọn vẹn, người duyệt, đủ audio/giọng, phồn thể; Việt học vẫn draft |
| Ngôn ngữ mới admin | Language/course/lesson API, revision conflict, checklist/evidence/publish; unit flow positive | Plugin engines/chấm/speech/stroke/thi cho script mới; kiểm chứng checklist thật; thêm locale UI mới cần copy/QA/build, chưa tự import mọi UI locale từ admin |
| Đầu vào | Required trước issued lesson, grade server; per-skill unassessed rõ | Assessment adaptive bao phủ nghe/nói/viết; calibration/IRT, duration và accommodations |
| Lộ trình/mục tiêu | Enrollment goals, hiển thị bài theo foundation placement, ôn lỗi | Personalized weak-skill scheduler, hiệu quả sư phạm; không gợi ý dễ quá cho người vượt cả seed |
| Ôn đầu ngày | Due review và daily credit server, gợi ý trên dashboard | Memory decay/review scheduling được nghiên cứu; timezone/offline chính sách đầy đủ |
| Nộp/chấm/historical version | Transaction, snapshot, payload hash, 12 concurrent submit trên PostgreSQL → một side effect | Các dạng rubric free text/audio/handwriting chuyên môn, scale/load rộng hơn |
| Thi không hints | DTO không answer/hint; UI ẩn explanation/pinyin; tutor policy chặn | Policy cho OS IME, chống gian lận ngoài thiết bị và accessibility; không hứa tuyệt đối chống cheat |
| Audio mẫu/nói | Browser TTS có nguồn/error; consent/capability gated recorder, PCM chuyển local; synthetic permission-after-navigation cleanup E2E; Azure adapter | Mẫu audio bắt buộc đủ coverage, real mic/codec/provider E2E, cấu âm được duyệt |
| Gõ/viết tay riêng | IME aware input, QWERTY overlay trong vùng bài; mouse/touch SVG, mẫu/undo/compare; score geometry | Lưu/sync stroke server, calibrated recognition, nét tự do, rubric tăng dần, keyboard layout detection |
| Quiz/mini game | Choice/typing server quiz; local word-matching, no ranked credits giả | Content library/challenge/fair rewards/telemetry hiệu quả và UX mobile test đầy đủ |
| AI bình đẳng/chịu tải | Bounded FIFO, one request/account, quota/fallback/circuit/history riêng; deadline/cancel/queue và gateway overload test, private history | Provider benchmark, global budget/quotas, on-device capability tiers, real-time stuck detection |
| Practice với người khác | Queue thật, offer/ready/text/leave, block/report; E2E 2 account | Video/audio SFU, CC/translation, native speaker signals, reconnect/retention và consent |
| Phá ghép/hủy | Unique active ticket, atomic cancel/ready/settle; innocent requeue giữ created_at; leave/timeout cũng áp dụng cooldown; restrict revoke active | Threshold người dùng/chuyên môn vận hành duyệt; distributed partitions + stress/fault tests |
| Ranked/bảng xếp hạng | Shared question snapshot/deadline; riêng bộ câu hỏi Trung dùng chữ Trung; opt-in public points; leave/block/submit race, forfeit once; persisted privacy preference test | Robust rating/anti boosting, question rotation, skill bands, network accommodations/calibration; policy bảo vệ nạn nhân và chỉnh kết quả có audit |
| Đồng hồ/chuỗi | Server expires/now(), daily unique; fixed Asia/Saigon; forged client time rejected | User timezone-change policy, travel/offline, reward eligibility và fiscal load, leap/DST tests |
| Tuổi/bảo vệ/report | Tự khai ngày sinh theo lựa chọn mới; migration cho tài khoản cũ, chỉnh từ Thiết lập; assurance giữ unverified; text-only và report không auto ban | Xác minh tuổi phát triển sau thanh toán theo người dùng; nhóm tuổi social, appeal, evidence/retention, trained moderation, escalation vẫn cần quyết định trước vận hành |
| IP/device/location | Chưa coi là chứng minh tuổi/danh tính; không khóa cả IP theo report | Risk signals trusted proxy, retention/privacy, device token chống spoof và human review; benchmark false positives |
| Auto tìm/lưu/download | Local notes + Wikimedia allowlist search/save/download text, owned/private; URL SSRF reject test | Bộ nguồn giáo trình/thi phong phú, job tự động và duyệt, virus scan/license/full PDF/object store |
| Quản lý/admin | RBAC, authoring/revision/language release/report/restriction; account disable/session revoke unit test | Editor workflow tốt hơn JSON import, audit browsing, MFA, email verification, appeals và operations roles |
| Microservices/bảo trì | Separate processes/owned DBs, migrations, ports, contracts, health, tests, Compose/images | Production TLS/secrets/network controls, telemetry/SLO/DR toàn bộ, delivery pipeline, capacity và security review |

## Các quyết định local có thể đảo lại

- Foundation placement 80%→level 2, lesson pass 70%, 20/30 phút, review sai ngay/đúng lùi 2 ngày.
- Offer 30s, queue 5 phút, phòng/thi 10 phút; 3 post-offer cancel/không ready/10 phút→cooldown 1 phút.
- Ranked points 3/1/0, forfeit 0/3, public opt-in theo ngôn ngữ/ruleset; không gọi là Elo đã hiệu chuẩn.
- Streak Asia/Saigon cố định; không dùng thay đổi timezone tài khoản để mint credit.
- Không lưu media; tutor giữ tối đa 100 entry/người; thư viện bản trích có attribution.

Những con số này là giả định triển khai local, chưa phải các tham số sản phẩm người dùng đã chốt. Không ra mắt public cho đến khi checklist theo từng ngôn ngữ và toàn bộ safety/provider/content/load gates được giải quyết.
