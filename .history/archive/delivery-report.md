# Bàn giao kiến trúc và bản nền Polyglot

Ngày 03/10/2026, Asia/Saigon. Mục tiêu được giao là thiết kế kiến trúc có thể nâng cấp/bảo trì và **bắt đầu triển khai tự chủ**. Đã có source, các dịch vụ độc lập, dữ liệu thật, giao diện và kiểm chứng hoạt động. Đây là kết quả của giai đoạn xây nền; chưa phải toàn bộ sản phẩm đủ điều kiện ra mắt mà người dùng yêu cầu.

Bản sửa đăng ký, ngôn ngữ lỗi, ngày sinh và kiểm tra luồng hiện có ngày03/10 được ghi riêng trong [báo cáo ổn định](stabilization-report.md). Bằng chứng ở phần bàn giao nền bên dưới là kết quả lịch sử; đọc báo cáo mới để biết lượt kiểm chứng gần nhất.

## Mở và đọc kết quả

- Ứng dụng Docker local: http://localhost:8088. Docker Desktop phải chạy. Chỉ expose web trên loopback; API nằm trong mạng Docker, PostgreSQL local ở 127.0.0.1:5448.
- [README và lệnh khởi động](../README.md), [kiến trúc](architecture.md), [kế hoạch](implementation-plan.md), [ledger](progress.md), [vận hành](operations.md).
- [Ma trận yêu cầu/launch gates](launch-readiness.md): đối chiếu từng nhóm chức năng với phần đã có và phần còn thiếu.
- Source tại `outputs/polyglot-platform`, Git repo riêng, branch `feat/platform`, không remote/push/public deploy. Commit trước review: `9e8bba0`; các sửa review nằm trong commit tiếp theo. Tra `git log -5 --oneline` để có hash chính xác.

Admin PostgreSQL local đã được tạo với email `admin@polyglot.local`. Mật khẩu ngẫu nhiên ở `.data/admin-<UUID>.txt`, bị Git ignore, không in vào báo cáo/chat. CLI không ghi đè tài khoản sẵn có. Tài khoản `example.invalid` trong DB này là fixture kiểm thử local; không phải người học thật.

> Phần bàn giao nền tảng bên dưới là lịch sử, bao gồm số 2 khóa/7 bài và 31 test. Không dùng các số đó hoặc nhận định media chưa kết nối làm trạng thái hiện tại. Xem [tiến độ follow-up](follow-up-progress.md), [kiểm chứng ngày25/10](backlog-continuation-2026-10-25.md) và [state hiện tại](../../project-state.md); các gate calibration, thiết bị thật và production còn mở.

## Phần đã hoạt động

| Miền | Hiện thực cụ thể |
|---|---|
| Identity/Gateway | Register/login/logout bằng cookie opaque HttpOnly; scrypt; role từ DB; mỗi domain hỏi identity để kiểm tra session/status/role hiện tại; Origin validation; disabled account mất session; admin không tự khóa mình |
| Learning/Content | 2 khóa, 7 bài EN/ZH khởi đầu; enrollment độc lập; đầu vào bắt buộc; reading/typing có điểm, speaking còn unassessed; issue/resume/cancel; chấm snapshot server; replay không nhân progress/credit; history pin version; reviewed-language checklist, authoring/version conflict |
| Locale/Lộ trình | UI VI/EN/ZH riêng môn học và ngôn ngữ giải thích; account preference được khôi phục; đổi UI giữ draft; reload/navigate khôi phục cùng attempt/deadline; mục tiêu và gợi ý bài theo placement/ôn lỗi ở mức foundation |
| Community | Queue/offer/ready/private text; same-language ranked snapshot; server deadline; report/block; cancel/timeout giữ lượt người đã ready; cooldown; admin restriction revoke ticket/room; forfeit/submit/block settle một lần; ranking opt-in được đọc/lưu thật |
| Tutor/Library | Nội dung đã lưu làm fallback có nhãn nguồn; optional Responses/Azure adapters; exam fail closed; bounded FIFO 2 active/16 queued, one pending/account, deadline/circuit; history private; local notes và Wikimedia allowlist search/save/download text có attribution |
| Web | Learner/dashboard/course/history/settings, admin/content/report/accounts; typing/IME/QWERTY overlay; mouse/touch strokes, undo/retry/template percentage; word matching local; audio mẫu bằng TTS có source/error; recorder chỉ mở theo capability và consent |
| Runtime/Ops | 5 API processes + React/Vite, DB sở hữu riêng, PGlite local/PostgreSQL adapter, migrations checksum/transaction/lock, health và aggregate metrics, Docker images/Compose, backup-restore và outage/restart scripts |

Geometry score và trò chơi local không cấp proficiency/ranked credit. Video/voice rooms, CC và dịch realtime chưa kết nối; UI nói rõ capability. Không mô phỏng đối thủ, AI cloud, điểm phát âm hay tuổi đã xác minh.

## Kiểm chứng và giới hạn bằng chứng

| Kiểm tra | Kết quả |
|---|---|
| `npm test` | 31/31 unit/service scenarios, 2 workers; rollback, IDOR/roles, snapshots, clocks, replay, queue abuse, forfeit/restriction, history, library, AI deadlines |
| `npm run typecheck` | Node và web TypeScript exit 0 |
| `npm run build` | Vite production build exit 0; JS 322.43KB / 99.30KB gzip ở lượt build cuối |
| `npm run db:check` | PostgreSQL thật trong scratch schema: 12 queue calls → 1 ticket; 12 placement issue → 1 attempt; 12 submit → 1 activity/credit; ready/cancel race nhất quán; 12 leave/block/submit → đúng 2 ranked results, 0/3 points; concurrent authoring và retired question IDs được bảo vệ |
| Browser E2E | 7/7 trên Docker web + PostgreSQL: học/đầu vào/draft/history, hai tài khoản chat/report/block, admin/drawing/library download, mobile, reload/navigation resume, ranking privacy/account locale/handwriting persistence, pending mic permission cleanup |
| Backup | Learning dump phục hồi vào DB scratch đã xác minh; 2 courses/7 lessons/12 enrollments ở lần mới nhất; scratch được xóa, dump local giữ trong backups gitignored |
| Outage/restart | Tutor ngừng → study/grade vẫn hoạt động; Learning restart → completion/session vẫn tồn tại; 50 concurrent catalog requests local p50 92ms/p95 120ms/max 122ms |

Ngân hàng đề khởi đầu chưa hoàn chỉnh: một số câu Trung kiểm tra nghĩa bằng lựa chọn tiếng Anh. Cần bộ đề chỉ dùng môn học và kiểm duyệt trước public ranked, theo yêu cầu người dùng; chưa coi seed là đáp ứng toàn bộ chuẩn đề thi.

Các số burst không chứng minh 1.000 user online, 100 req/s dài hạn, RPO/RTO hoặc HA. Chưa gọi AI/Azure thật, dùng microphone thật, kiểm tra chất lượng dịch/phát âm, tuổi, SFU hay moderation vận hành. Ca mic dùng **synthetic stream và capability test fixture**, không phải provider E2E. Ca tutor deadline dùng provider deterministic qua HTTP gateway, không trả phí cho vendor.

Đã có một native V8/WASM abort khi chạy PGlite nhiều worker; chưa tìm ra/sửa upstream. Giới hạn 2 workers và init embedded tuần tự giảm tái hiện; các lượt 30/30 không phải cam kết bug hết tồn tại. Browser native bridge không hoạt động; Playwright chạy process headless Brave riêng, không dùng profile/tab của người dùng. CI cần kiểm tra lại browser chuẩn. Chi tiết/liên kết nguồn ở operations.

## Rà soát cuối và sửa lỗi

Reviewer mới, độc lập, read-only, đã xem `9e8bba0`, spec/plan/rulings và toàn repo. Kết luận ban đầu: **with fixes**, không nêu Critical; 9 Important và 2 Minor. Sau đó tác giả thực hiện một pass regression/fix, không tự nhận reviewer đã phê duyệt lại mã mới.

| Finding | Cách sửa / kiểm chứng |
|---|---|
| Assertion cũ còn dùng sau revoke | Domain preHandler kiểm tra identity không cache; identity kiểm tra DB cho cả admin; captured assertion trước/sau logout/downgrade/disable HTTP regression |
| Leave/timeout né chống phá offer | Chung cancel policy; người không ready nhận strike, người ready giữ created_at; 3 lần/10 phút → cooldown local 1 phút; regression leave và timeout |
| Rời/block né thua ranked | Settle forfeit một lần, giữ score đã nộp; ending reason lưu riêng; submit/leave/block concurrent tests cả embedded và PostgreSQL |
| Restriction không revoke trận cũ | Restrict thu hồi ticket/offer/active dưới cùng lock/transaction; ready kiểm cả hai, submit kiểm restriction; regression queued/offered/active |
| Chat mất tin sau 100 | Trả 100 tin mới nhất rồi sort time+ID; test 105 tin có timestamp trùng; pagination lịch sử đầy đủ còn launch gate |
| Reload làm mồ côi bài thi | Owner-filtered active endpoint + khóa enrollment khi issue; khôi phục cùng ID/draft/deadline; migration cancel lượt trùng cũ; browser reload/navigation/cancel |
| Checkbox privacy sai | GET persisted preference, loading/error, chỉ cập nhật UI sau PUT thành công; browser opt-in/return/uncheck/reload |
| Question ID trùng giữa bài | Enforce duy nhất toàn khóa dưới course row lock; hai authoring requests đồng thời dùng cùng ID chỉ một thành công; cả retired IDs trong revision cũng không được chuyển chủ, regression RED→GREEN và PostgreSQL xác nhận |
| Tutor chờ quá hạn gateway | Budget 3.5s, queued expiration removal, provider AbortSignal, không bắt đầu paid call nếu còn <500ms, không ghi history sau deadline; scheduler RED với mã cũ + HTTP gateway overload regression |
| Minor: undo/switch ghi sai strokes | Loaded character key guard và persist empty array; browser đổi 人/口 rồi undo/reload |
| Minor: bỏ account locale | Khôi phục preference từ `/me` và login; browser localStorage khác account vẫn lấy account locale |

Lỗi mic phát hiện thêm: `getUserMedia` có thể resolve sau unmount. Regression tái hiện track còn live rồi sửa guard đóng track; khóa pending request tránh mở lặp; không upload khi conversion xong sau rời bài. Test green. Một số ca hồi quy gồm nhiều nhánh; RED ban đầu chứng minh nhánh lỗi đầu, không ngụ ý từng subcase đều được chạy RED riêng.

Không bỏ qua Important/Minor nào của review. Những phần reviewer từ chối kết luận được giữ thành giới hạn/cổng ra mắt: complete curriculum và calibration, live AI/speech, media/CC/consent, tuổi/native speaker/IP risk/moderation staffing, distributed scale/rating, DR/TLS/secrets/data-rights, arbitrary file ingestion, server-synced recognition/adaptive placement, và native crash. Bảo vệ tuyệt đối khỏi gợi ý ngoài thiết bị không được hứa.

## Quyết định tự chủ và chi phí nếu phải đổi

- Repo riêng trong outputs, giữ branch local và file log theo yêu cầu tự chủ: dễ review, không đụng project khác; nếu sai cần di chuyển/integrate repo, chưa public push.
- Một monorepo TypeScript, 5 process/4 DB domain: contract nhất quán; nếu đổi stack phải port service và tests, không cần đổi toàn bộ dữ liệu cùng lúc.
- PGlite dành dev, PostgreSQL thật cho integration/Docker: dễ chạy; embedded vẫn có giới hạn concurrency/native crash, không làm bằng chứng HA.
- Global advisory lock cho cộng đồng: baseline nhất quán và chống duplicate; nếu tải cao phải partition/lock finer, benchmark và migration.
- Fresh final reviewer một lượt và pass sửa tập trung: user cho làm tự chủ; rủi ro còn blind spots, không có reviewer approval mới sau fix, production vẫn cần security/scale review.
- Không media recording mặc định, tuổi unverified, camera/mic phòng chưa mở: không tự chốt quyền nhạy cảm; cần provider, consent/retention và age policy trước social media launch.
- TTS/geometry/local game và curriculum fallback được gắn nhãn đúng: giảm phụ thuộc provider; cần audio assets/recognition/calibration thật, không phải chứng chỉ năng lực.
- Provider theo cấu hình, deadline/quota local: không mua hay lấy khóa project khác; cần global budget/dedupe và live benchmarks, abort không đảm bảo refund phí đã xử lý.
- Checklist language là manual attestation, không certification: có evidence/audit/version; người duyệt, asset checks và publication workflow cần mạnh hơn.
- Giữ semantics calendar/thresholds/forfeit đơn giản có kiểm thử: tất cả là luật local chưa được user duyệt; phải nghiên cứu timezone, false positives, anti boosting và ngoại lệ nạn nhân trước public ranked.
- Headless Brave riêng sau bridge/CDN lỗi: không chạm browser profile; compatibility CI và thiết bị khác chưa bảo đảm.
- Không dùng Lenis cho forms/timer/workshop hiện tại: skill vẫn cài, scroll native đủ; animation/scroll có thể bổ sung sau khi không gây khó dùng.

## Định hướng tuổi và bộ nhớ

Lựa chọn cập nhật ngày03/10: **tự khai ngày sinh hiện tại, không xác minh; xác minh tuổi phát triển sau thanh toán**. Tài khoản cũ có thể bổ sung từ Thiết lập, tự khai không nâng assurance. Yêu cầu tắt nhận/gửi cam, report/block/leave vẫn được giữ; report cần human review, temporary restriction có expiry/audit; không tự permanent ban toàn bộ người cùng IP. Baseline chỉ text room và không triển khai thu thập/fingerprinting IP/device. Nhóm tuổi social/evidence/appeal/retention còn cần quyết định trước vận hành.

[Trạng thái](../../project-state.md), [yêu cầu](../../requirements-answers.md) và [nhật ký](../../work-log.md) là bộ nhớ dự án có nguồn và lịch sử. AGENTS hướng dẫn đọc state trước, đọc phần journal liên quan và đối chiếu Git/runtime trước khi tin status. Đây là file ghi có chủ đích, không xuất tự động mọi chat/tool event và không cập nhật generated Codex memory. Ponytail/Superpowers/CodeGraph/Lenis đã được cài theo biên bản `outputs/skills-installation.md`; không thay trọng số mô hình. Repo này chưa có CodeGraph index, không tự tạo.

## Phần tiếp theo trước ra mắt

Ưu tiên giáo trình/bản dịch/audio hoàn chỉnh EN/ZH và benchmark placement/chấm; làm rõ biến thể chữ/giọng và học Việt. Tiếp đó tích hợp media/CC/dịch với safety/age/consent, hoàn thiện tutor/on-device/review engine, thư viện ingestion có duyệt, admin workflow/data rights và production load/DR/security. Ma trận launch-readiness là danh sách công việc và tiêu chí kiểm chứng, không phải các hạng mục đã hoàn thành. Hệ thống hiện chỉ được mở local.
