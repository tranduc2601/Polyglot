---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Kiến trúc hệ thống Polyglot Platform (System Architecture)

Tài liệu này mô tả kiến trúc hiện hành (As-Is) và kiến trúc đích (Target) của Polyglot Platform. Mọi hạng mục chưa gắn vào đường chạy sản phẩm đều được gắn nhãn rõ **Library-Only (Unwired)** hoặc **Target Design** để tránh nhầm lẫn với hành vi runtime thực tế.

## 1. Phạm vi, nguồn chân lý và nguyên tắc thiết kế

Nguồn đặc tả nằm trọn trong kho Git này: bộ [Quyết định kiến trúc (ADR)](adr/README.md), [Bản đồ kiến trúc](architecture-map.md), [Cổng Kiến trúc Dữ liệu](data-model.md) và các đặc tả trong [Mục lục tài liệu](../README.md). UI hỗ trợ Việt/Anh/Trung; môn học ưu tiên Anh/Trung, Việt tùy chọn và Nhật/Hàn ở giai đoạn sau. Hệ thống tách biệt 3 trục ngôn ngữ (ADR-0003), lưu dữ liệu thật trên PostgreSQL/PGlite theo mô hình Database-per-Service, chống gian lận đồng hồ client và không giả lập model, điểm phát âm hay xác minh tuổi.

## 2. Quyết định và giả định tự chủ

| Quyết định | Giá trị ban đầu | Lý do / thay đổi về sau |
|---|---|---|
| Kiến trúc | Monorepo, tiến trình HTTP riêng theo miền | Đồng bộ contract/type; build/deploy riêng không cần chia repo |
| Runtime | Node 24, TypeScript, Fastify; React/Vite | Một ngôn ngữ, validation và test rõ; không tự dựng framework |
| Dữ liệu | PostgreSQL/server; PGlite local mỗi service | Cùng SQL, local không phụ thuộc Docker; không coi dev mode là HA |
| Auth | Session opaque tại identity, access assertion HMAC ngắn hạn cho nội bộ | Browser chỉ có cookie HttpOnly; mỗi service kiểm tra chữ ký/expiry và hỏi identity về session/status/role hiện tại |
| Tuổi | Người dùng tự khai ngày sinh; assurance riêng và không tự verified | Xác minh độ tuổi nằm ở giai đoạn sau thanh toán; không dùng làm cổng chặn đăng ký hiện tại |
| Ghi lại buổi | Không ghi audio/video mặc định; chỉ ghi/lưu transcript khi có đồng thuận hai phía | Chính sách provider lưu trữ dài hạn và retention thuộc hạng mục Target trước khi mở public |
| Múi giờ | UTC của server + IANA do Identity sở hữu (`users.timezone`), đổi tối đa một lần mỗi 720 giờ | Ngày hoạt động đã cấp giữ nguyên; context revision cũ không đảo lại timezone; offline/travel không tự tạo credit |
| AI | Engine/rule và nội dung sẵn trước, provider ngoài theo cấu hình | Giảm chi phí, bài học vẫn dùng được khi provider lỗi |
| Luật huỷ ghép | 3 lần huỷ/rời sớm trong 5 phút → cooldown 60/300/900 giây, lưu theo tài khoản và thiết bị đã ký | IP chỉ là bằng chứng; report/tắt camera ngắt cả hai phiên signaling và khóa cặp, không tự cấm tài khoản |
| Mục tiêu tải | 1.000 user online; 100 API req/s, 20 AI job đồng thời để đo | Đây là planning budget, chưa phải tải đã đạt; report load test riêng |
| RPO/RTO | Nguồn chuẩn duy nhất tại [backup-and-recovery.md](../operations/backup-and-recovery.md) | Baseline hiện tại: RPO ≤ 24h / RTO ≤ 30m (`pg_dump`); Target HA (WAL PITR): RPO ≤ 5m / RTO ≤ 15m |
| Chưa có quyền dịch vụ | Provider disabled/fallback rõ ràng | Không mua dịch vụ, gửi email, publish hoặc dùng khóa của project khác |

Thanh toán, tổ chức/B2B, Nhật/Hàn và mở rộng quốc tế nằm ngoài phạm vi baseline và không tự tạo giao dịch thương mại.

## 3. Ranh giới dịch vụ

```mermaid
flowchart LR
  Web[Web học viên / quản lý / admin] --> Gateway[API Gateway :4100]
  Gateway --> Identity[Identity :4101]
  Gateway --> Learning[Learning :4102]
  Gateway --> Community[Community :4103]
  Gateway --> Tutor[Tutor :4104]
  Identity --> IDDB[(Identity DB)]
  Learning --> LDB[(Learning DB)]
  Community --> CDB[(Community DB)]
  Tutor --> TDB[(Tutor jobs / quotas)]
  Learning --> Assets[Object storage / CDN]
  Tutor --> Providers[Speech / AI providers]
  Community --> Media[WebRTC / TURN / SFU provider]
  Learning -. outbox .-> Community
```

- **Gateway:** origin/CSRF, session lookup, short-lived assertion, routing, deadline, request ID, readiness. Không chứa dữ liệu học hay quyết định điểm.
- **Identity:** user, password hash, session, locale/timezone, role và trạng thái tài khoản. Admin role không lấy từ body đăng ký.
- **Learning:** language catalog/release, curriculum, lesson version/localization, enrollment, placement, attempt, review, history, streak và content admin.
- **Community:** ticket, offer, match/result, room, block/report/moderation, ranking. Bằng chứng xếp hạng server kiểm chứng, không lấy progress khóa làm rating.
- **Tutor + library:** hiện sở hữu private tutor history và saved resources, scheduler trong RAM, curriculum fallback, optional remote model/speech. Durable jobs/dedupe/cache và tách library worker là hướng nâng cấp, chưa có trong baseline.
- **Media/asset adapters:** dùng provider/SDK có khả năng chuẩn; không tự viết codec, TLS hoặc video encryption. Local text/room không được quảng cáo như SFU đã cấu hình.

Trong sơ đồ, object storage/CDN, media và outbox nét đứt là thành phần đích, chưa được chạy trong bản nền.

Một service chỉ query DB của mình. Không cross-database join hay FK. Một ID ngoại miền là tham chiếu có owner, không được sửa bởi consumer. Credentials PostgreSQL production tách role và database; môi trường local có thể một host nhưng không một transaction chung.

## 4. Contracts và trust boundary

HTTP JSON `/api/v1`, JSON schema cố định trong code; không compile schema do admin tùy ý gửi. Response `{data: ...}` hoặc `{error: {code, message, requestId}}`. Idempotency được áp dụng hai tầng (xem [overview.md §3](data/overview.md)): tầng HTTP tổng quát qua bảng `api_idempotency_keys` (**Active (Default)** trên `identity`, `learning` cho header `Idempotency-Key`, TTL 24h) và 12 bảng `*_commands`/`*_receipts` chuyên biệt theo domain kèm `payload_hash` (replay payload khác trả `409`). Durable request ID xuyên async worker cho AI/ingestion/moderation là hạng mục Target. Headers nội bộ chỉ được gateway dựng từ session đã kiểm chứng; không tin `x-user-id` browser.

Assertion nội bộ: subject, role, session ID, issued-at, expiry; HMAC constant-time signature, TTL 60 giây, secret cấu hình/rand local, production refuse default. Mỗi request có assertion được đối chiếu session chưa revoked/chưa expired, account active và role hiện tại tại identity (timeout 1s, fail closed, không cache); identity kiểm tra DB trực tiếp kể cả admin routes. Assertion cũ bị từ chối sau logout/disable/downgrade. Request đã được nhận trước thao tác revoke không được hứa hủy nguyên tử xuyên tất cả DB; cần cancellation/version policy khi triển khai dài hạn.

Query/body bounds: JSON 256 KB mặc định, message 2.000 ký tự, tutor 2.000 ký tự, language code BCP-47/catalog allowlist, UUID ID; history limit 50, chat lấy 100 tin mới nhất rồi sắp thứ tự time+ID; chưa có lịch sử chat phân trang. Phát âm nhận JSON base64 WAV giới hạn 1.4MB body, tối đa 960KB PCM16 mono 16kHz khoảng 30s; chỉ gửi khi capability+consent. Upload tài liệu tùy ý chưa mở. Origin allowlist, same-site cookie, mutation Origin validation và không open CORS. SQL parameterized; validate ownership ở server mọi resource.

Public readiness không lộ secret/provider credential. Log request ID, latency, outcome; redaction password/cookie/auth/question/audio. Errors không trả stack/SQL. Production bind private network cho service; chỉ gateway/web được expose. TLS do reverse proxy quản lý; cookie Secure trong production.

## 5. Data model và phiên bản

Danh mục chính xác **116 bảng domain + 13 bảng `packages/runtime/`** (sinh trực tiếp từ PostgreSQL catalog), ma trận SSOT cho dữ liệu nhân bản, 60 hợp đồng JSONB, chính sách Retention/PII và quy trình Migration được quản lý tập trung tại [Cổng Kiến trúc Dữ liệu](data-model.md) và [Tổng quan Kiến trúc Dữ liệu](data/overview.md). Không duy trì danh sách bảng rút gọn ở tài liệu này để tránh trôi lệch (schema drift).

Migrations có version + checksum SHA-256 chạy trong advisory-locked transaction khi khởi động service; tuân thủ Expand → Backfill → Switch → Contract (chi tiết tại [migrations-and-indexes.md](data/migrations-and-indexes.md)).

## 6. Ngôn ngữ, ghi danh (enrollment) và phát hành (release)

`uiLocale` thuộc tài khoản người dùng; `targetLanguage`, `explanationLocales`, mục tiêu học, biến thể và cài đặt phiên âm (Pinyin) thuộc từng bản ghi danh (`enrollments`). Khi chuyển đổi ngôn ngữ giao diện, hệ thống giữ nguyên định danh tài nguyên, vị trí hiện tại, đồng hồ đếm giờ, bài nháp và tiến độ. Ngôn ngữ trình duyệt chỉ dùng làm giá trị khởi tạo lần đầu; lựa chọn của người học luôn được lưu lại. Mọi khóa bản địa hóa gắn với mã phiên bản nguồn (`source revision`), và chế độ xem song ngữ chỉ hiển thị trên cùng một revision. Tiếng Trung giản thể là mặc định; nội dung phồn thể được bổ sung riêng mà không ghi đè chuỗi chữ trong lịch sử học cũ.

Quản trị viên tạo bản nháp ngôn ngữ → bổ sung giao diện/bài học/audio/rubric → kiểm duyệt → đối chiếu ma trận sẵn sàng → xuất bản. Con trỏ phát hành (`curriculum_releases`) chỉ được commit sau khi toàn bộ tài sản media và manifest đầy đủ, kèm sự kiện vô hiệu hóa cache theo phiên bản. Hệ thống nghiêm cấm xuất bản bằng cờ bỏ qua kiểm định. Cấu trúc khóa học dùng chung giữa các ngôn ngữ giải thích (`explanationLocales`); mẹo học theo ngôn ngữ mẹ đẻ được biên tập riêng nhưng vẫn giữ cùng mục tiêu học tập.

## 7. Đánh giá đầu vào (Placement), tiến độ và ôn tập

Bài đánh giá đầu vào sử dụng ngân hàng câu hỏi phân theo kỹ năng và độ khó; máy chủ cấp đề không kèm đáp án và tự chấm bài nộp. Điểm placement không được gọi là chứng chỉ CEFR/HSK chính thức. Mức ước lượng luôn đi kèm độ tin cậy và bằng chứng; khi audio không khả dụng, kỹ năng tương ứng được đánh dấu chưa đánh giá (`unassessed`). Lỗi thử lại, nhiễu môi trường hoặc sự cố mạng không bị kết luận là năng lực yếu. Người học có thể làm placement trước bài mới; việc xem trước nội dung không tự động ghi nhận hoàn thành khóa học.

Vòng đời lượt làm bài (`learning_attempts`) đi theo trạng thái `issued → submitted → graded` (hoặc `pending_provider`/`expired`). Máy chủ lưu ảnh chụp đề, khóa đáp án và rubric; client không bao giờ được gửi điểm. Chế độ có trợ giúp và chế độ thi tách biệt: không có endpoint gợi ý cho bài thi, và lượt làm lại có trợ giúp không ghi đè điểm chuẩn. Kết quả chấm điểm, tiến độ và sự kiện hoạt động được ghi nguyên tử trong cùng một transaction (việc phát sự kiện qua `transactional_outbox` hiện là hạng mục **Target / Library-Only (Unwired)**, xem §15). Gửi trùng khóa duy nhất đồng thời không cộng điểm hai lần. Khi cấp lượt mới, hệ thống khóa bản ghi `enrollment` và trả lại lượt đang mở (chưa nộp, chưa hủy, chưa hết hạn) mà không tự gia hạn thời gian khi tải lại trang; `GET /attempts/active` luôn lọc theo chủ sở hữu. Giao diện Web nối lại bài nháp bằng đúng `attempt ID`. Migration cộng thêm đánh dấu hủy các lượt trùng cũ nhưng vẫn giữ nguyên lịch sử. Mã câu hỏi duy nhất trong toàn khóa học được kiểm tra dưới khóa cấp khóa học khi biên soạn.

Động cơ ôn tập ưu tiên bài đến hạn, điểm yếu, mục tiêu và điều kiện tiên quyết dựa trên `learning_srs_cards` (thuật toán FSRS-5) mà không cần LLM. Ngày mới gợi ý ôn tập nhưng không khóa cứng bài học mới. Lượt học và xếp hạng cộng đồng tách biệt hoàn toàn; hoàn thành khóa A không tự cấp hoàn thành khóa B. Chuỗi ngày học (`streak`) dựa trên sự kiện hợp lệ do máy chủ xác nhận, hỗ trợ múi giờ IANA theo từng tài khoản do `identity.users.timezone` sở hữu (mặc định `Asia/Saigon`, giới hạn đổi 1 lần/720 giờ). Việc đổi múi giờ không tạo thêm tín dụng ngày; dữ liệu ngoại tuyến chờ đồng bộ và không tự cộng ngày quá khứ.

## 8. Luyện nói, gõ phím và viết tay

Mỗi bài học có audio chuẩn, văn bản và locale đi kèm; audio luôn sẵn sàng phát lại với trạng thái tải và báo lỗi rõ ràng. Trình duyệt chỉ tự phát âm thanh sau tương tác người dùng. Nhận dạng giọng nói (STT) không thay thế đánh giá phát âm; bộ chấm phát âm trả về mức từ/âm vị/mốc thời gian và độ bất định, đồng thời yêu cầu kiểm chuẩn với chuyên gia trước khi dùng cho chế độ xếp hạng. Hướng dẫn phát âm dựa trên lỗi âm học và tài liệu biên tập, không suy đoán vị trí lưỡi thực tế từ âm thanh.

Bàn phím phủ (overlay keyboard) chỉ hoạt động trong vùng đang focus, tách bạch mã phím với ký tự đã chốt, không chấm điểm dở dang khi đang ghép IME và luôn có phương án chuyển bố cục thủ công. Hệ thống không thay đổi bố cục hệ điều hành/IME và không cam kết tắt tính năng tự hoàn thành của hệ điều hành. Kỹ năng gõ phím và viết tay được lưu thành hai chuỗi kỹ năng độc lập.

Bảng vẽ viết tay chạy cục bộ bằng Pointer Events với tọa độ chuẩn hóa và thứ tự nét, chịu được thay đổi kích thước/hủy/mất kết nối và không gửi request theo từng điểm chạm. Rubric 0–100 chấm theo độ chính xác chữ, số nét, hình dạng và thứ tự nét khi cần, không phát biểu xác suất biết chữ. Gợi ý và điểm cục bộ không đủ độ tin cậy cho chế độ xếp hạng. Khi lặp lỗi, hệ thống mở gợi ý ghi nhớ (mnemonic) đã duyệt và tạo lượt thử lại liên kết với lượt cũ, không ép vào vòng lặp luyện vô hạn.

## 9. Trí tuệ nhân tạo (AI), kiểm soát tải và quyền riêng tư

Luồng mặc định của hệ thống luôn là quy tắc biên tập, audio chuẩn, lời giải thích và ôn tập có kiểm soát. Môi trường production không phụ thuộc mô hình chạy trên máy cá nhân và không yêu cầu người học cài đặt mô hình cục bộ. AI là adapter backend tùy chọn, chỉ được gọi khi dữ liệu biên tập/quy tắc chưa đáp ứng và người học chủ động yêu cầu hoặc đồng ý xử lý âm thanh. Khóa bí mật nhà cung cấp chỉ nằm trên máy chủ; trợ lý AI chỉ nhận phiên bản bài học, câu hỏi và ngữ cảnh tối thiểu cần thiết.

Tutor áp dụng kiểm soát lựa chọn và tiếp nhận (admission control) ngay tại máy chủ: chế độ `none`/`off` mặc định không tự động chuyển sang nhà cung cấp từ xa; chế độ từ xa đòi hỏi cấu hình tường minh kèm hạn mức dương. Khi chạm trần hạn mức, hệ thống trả về lỗi `429` đã bản địa hóa mà không biến thành lỗi nội dung hay kích hoạt circuit breaker. Hạn mức chi phí tài chính và điều phối công bằng/đồng thời xuyên nhiều replica vẫn thuộc hạng mục Target trước khi mở rộng cụm.

Hệ thống giới hạn số tác vụ đang chạy toàn cục và theo người dùng, dùng hàng đợi có chặn trên kèm hạn chót (deadline), bộ lập lịch công bằng (`FairScheduler`) và tách biệt tác vụ tiền cảnh/hậu cảnh; áp dụng timeout, circuit breaker, thử lại lỗi tạm thời có jitter kèm ngân sách và idempotency. Cache dùng chung chỉ lưu nội dung/gợi ý đã duyệt theo phiên bản và locale; câu trả lời cá nhân luôn cô lập theo chủ sở hữu. Cơ chế truy xuất chỉ đọc tài liệu có quyền; tài liệu tải về luôn được xử lý như dữ liệu thuần, không phải chỉ thị thực thi. Mô hình AI không bao giờ được phép tự gọi công cụ quản trị hoặc thao tác ghi dữ liệu.

Phụ đề phòng học (Room CC) hỗ trợ [adapter ASR/dịch từ xa tùy chọn](../features/audio/production-captions.md), mặc định tắt và độc lập với nhà cung cấp Tutor/luyện nói. Khi được cấu hình rõ ràng, bảng `tutor_caption_usage` lưu tổng đơn vị sử dụng theo ngày UTC trên máy chủ với kiểm soát tiếp nhận nguyên tử xuyên tiến trình, không bị đặt lại khi khởi động lại dịch vụ. Đây là trần số request/giây audio theo ngày, không phải trần chi phí tiền tệ. Hàng đợi, circuit breaker và trạng thái phòng/đồng thuận hiện vẫn nằm trong tiến trình; cơ chế sticky ownership hoặc shared state cùng ngân sách tài chính là điều kiện bắt buộc trước khi mở rộng production.

Khi AI không khả dụng, hệ thống hiển thị rõ lời giải thích biên tập kèm nguồn và trạng thái AI bị tắt/lỗi, tuyệt đối không giả lập phản hồi AI. Adapter nhà cung cấp có bộ kiểm thử trực tiếp opt-in yêu cầu khóa thật và không ghi log dữ liệu thô. Ở cấu hình baseline, Tutor có ngân sách 3,5 giây tính từ đầu handler: tác vụ quá hạn trong hàng đợi bị hủy, nhà cung cấp nhận `AbortSignal` và không khởi chạy nếu thời gian còn lại dưới 500 ms; không ghi lịch sử sau khi đã quá hạn. Trần 5 giây của Gateway cộng bước xác thực tạo cửa sổ điều phối cục bộ chứ chưa phải SLO chính thức. Hủy request không đảm bảo nhà cung cấp hoàn tiền phần token/audio đã xử lý. Đánh giá nói bất đồng bộ (`pending`) theo phiên bản là thiết kế đích và lỗi xử lý không làm mất bài làm. Các chỉ số chuẩn p50/p95, chi phí token/audio, tỷ lệ ảo giác/sửa sai nhầm và hiệu năng theo nhóm thiết bị phải được đo đạc riêng chứ không mặc định đạt.

## 10. Ghép đôi (Matchmaking), phòng học và bảng xếp hạng

Phòng trò chuyện cho phép chọn ngôn ngữ tự động (`auto`) hoặc chỉ định cụ thể; chế độ thi đấu yêu cầu trùng ngôn ngữ và bộ quy tắc (`ruleset`). Ràng buộc CSDL đảm bảo mỗi người dùng chỉ có tối đa một phiếu hàng đợi (`queue_tickets`) hoạt động tại một thời điểm, kết hợp khóa theo tài khoản khi tạo/hủy/chấp nhận. Cơ chế sẵn sàng hai phía (`ready check`) dùng hạn chót máy chủ với chuyển trạng thái nguyên tử. Người dùng đang chặn nhau hoặc bị hạn chế sẽ không bị ghép cặp. Người chơi vô tội khi quay lại hàng đợi được giữ nguyên mốc thời gian chờ gốc (`waited_at`); hành vi hủy hoặc để quá hạn đề nghị ghép cặp bị tính điểm phạt (`strike`) và áp thời gian chờ (`cooldown`) phía máy chủ. Phiên bản baseline dùng advisory lock chung theo domain, chưa phân mảnh khóa theo từng tài khoản. Rời hoặc chặn trong lúc đang đề nghị ghép cặp đi qua cùng chính sách hủy; khi quá hạn, chỉ phía chưa sẵn sàng nhận phạt, phía đã sẵn sàng được giữ ưu tiên. Việc phân biệt sự cố mạng thực tế với lạm dụng, quy trình khiếu nại và ngưỡng phạt là các cổng ra mắt còn mở.

Trận đấu đang diễn ra dùng chung bộ câu hỏi bất biến theo ngôn ngữ mục tiêu, không kèm đáp án/gợi ý, bắt đầu khi cả hai sẵn sàng và khóa theo hạn chót máy chủ. Bài nộp được chấm trên máy chủ và quyết toán nguyên tử đúng một lần trong transaction (phát sự kiện `transactional_outbox` thuộc hạng mục **Target / Library-Only (Unwired)**, xem §15). Điểm tích lũy (`ranking_standings`) và hệ số Glicko/Elo (`ranking_ratings`: `rating`, `rd`, `win_streak`, `recent_form`) được tính độc lập theo ngôn ngữ và `ruleset` từ bảng `ranked_results` (mục tiêu sổ cái bất biến; hiện còn thiếu cột `settled_at`, khóa ngoại `matches(id)` và trigger chống sửa/xóa — theo dõi tại nợ P1 `D-16` trong [debt-and-readiness.md](data/debt-and-readiness.md), và hiện chỉ `ranking_standings` dựng lại hoàn toàn được từ `ranked_results`); cơ chế mùa giải (seasons) thuộc giai đoạn sau. Khi một bên rời trận, chặn đối phương hoặc bị điều phối viên hạn chế giữa trận, kết nối đóng ngay và hệ thống quyết toán xử thua (forfeit) một lần: người rời nhận 0 điểm, đối phương nhận 3 điểm, điểm bài đã nộp được giữ nguyên. Các thao tác rời/chặn/nộp bài đồng thời không nhân đôi hay xóa kết quả; trận đã kết thúc không thể thay đổi. Lệnh hạn chế hủy phiếu chờ và thu hồi lời mời/phòng ngay trong cùng transaction mà không ảnh hưởng lộ trình học cá nhân. Quy tắc xử phạt hiện tại áp dụng cho baseline; ngoại lệ cho nạn nhân quấy rối, chống dàn xếp điểm (boosting) và dấu vết hiệu chỉnh là các hạng mục cần hoàn thiện trước khi mở xếp hạng công khai. Bài nộp trễ hoặc gửi lại không làm đổi kết quả; trạng thái đang tính toán hiển thị rõ ràng. Đồng hồ hiển thị dùng thời gian máy chủ kết hợp `performance.now()`, không dùng `Date.now()` làm bằng chứng.

Tin nhắn phòng học được lưu theo quyền sở hữu rõ ràng; media mặc định tắt. Tính năng gọi video/âm thanh yêu cầu cấu hình TURN/SFU và cấp quyền ngắn hạn gắn chặt với người dùng, phòng và phạm vi phát luồng. Ẩn đối phương sẽ dừng hiển thị và hủy đăng ký luồng; tắt phía mình sẽ dừng phát track. Ghép video ngẫu nhiên trên production phụ thuộc vào cổng xác minh độ tuổi và an toàn. Phụ đề phòng học tách mã phân đoạn tạm thời (`interim`) và chốt (`final`), giới hạn ngữ cảnh dịch và giữ nguyên văn bản gốc; lỗi phụ đề không làm gián đoạn luồng media.

Lưu bản chép lời (`transcript`) và ghi hình media là hai quyền đồng thuận (`opt-in`) riêng biệt; mặc định không ghi hình. Mọi bản ghi yêu cầu phiên bản đồng thuận, cơ chế thu hồi và chính sách lưu giữ rõ ràng. Tác nhân xử lý media có quyền đọc luồng âm thanh (E2EE không che được âm thanh khỏi tác nhân giữ khóa) và hệ thống không cam kết ngăn chặn quay màn hình cấp hệ điều hành. Khi chưa cấu hình khóa/nhà cung cấp, hệ thống không sinh bản chép lời giả.

## 11. An toàn cộng đồng, độ tuổi và kiểm duyệt

Độ tuổi tự khai báo tách biệt hoàn toàn với độ tuổi đã xác minh; địa chỉ IP hoặc GPS không được dùng để xác minh tuổi, tiếng mẹ đẻ hay danh tính. Chính sách tương tác xã hội cho người lớn tách riêng với không gian học tập; hệ thống không mặc định mở mọi tính năng cho mọi độ tuổi khi chưa có cơ chế xác minh tin cậy. Các nút báo cáo, chặn, tắt tiếng và rời phòng luôn hiển thị nổi bật và thao tác được bằng bàn phím. Lệnh chặn có hiệu lực xuyên suốt từ hàng đợi đến vào phòng và kết nối lại.

Mỗi báo cáo vi phạm lưu phiên làm việc, tác nhân, thời điểm, lý do và bằng chứng hiện có; hệ thống không tuyên bố có bản ghi quá khứ nếu phòng không bật ghi hình. Quy trình xử lý đi qua 4 bước: phân loại (`triage`) → hạn chế tạm thời → quyết định kiểm duyệt → khiếu nại và lưu kiểm toán. Một báo cáo đơn lẻ không tự động dẫn đến cấm vĩnh viễn; hành vi báo cáo giả bị giới hạn tần suất. Địa chỉ IP chỉ tin cậy từ cấu hình proxy được ủy quyền; mạng dùng chung không bị cấm tập thể; tín hiệu thiết bị chỉ mang tính bổ trợ và tuyệt đối không lộ vị trí cho người lạ.

Lệnh cấm phân tách theo phạm vi (chat, ghép trận, media, tài khoản) kèm thời hạn, lý do, bằng chứng và điều phối viên thực hiện. Kiểm tra lệnh cấm diễn ra trước khi vào hàng đợi, vào phòng, gửi tin nhắn và phát luồng media, đồng thời thu hồi token phòng đang hoạt động qua adapter. Quyền quản trị tuân thủ nguyên tắc đặc quyền tối thiểu, nhật ký kiểm toán chỉ ghi nối tiếp (`append-only`), kèm số phiên bản trạng thái (`state revision`) để tránh xung đột giữa nhiều điều phối viên. Hệ thống không tự động gửi báo cáo vi phạm tới bên thứ ba hoặc cơ quan chức năng.

## 12. Thư viện học liệu, trò chơi, quản trị và thương mại hóa

Quy trình nạp tài liệu tìm kiếm chạy qua chuỗi kiểm soát chặt chẽ: tác vụ giới hạn → xác định nguồn gốc (`provenance`) → kiểm tra quyền tải → kiểm tra MIME/kích thước/quét an toàn → trích xuất bản nháp và chú thích → kiểm duyệt → xuất bản. Bộ chống SSRF chặn toàn bộ địa chỉ nội bộ, loopback và link-local, kiểm tra DNS và chuyển hướng, đồng thời cấm giao diện người học tự tải URL tùy ý ngoài chính sách. Quyền truy cập tài liệu tải riêng tách biệt với xuất bản công khai; chống trùng lặp theo mã băm không vượt qua kiểm tra bản quyền. Khi chưa cấu hình nhà cung cấp tìm kiếm, tính năng này ở trạng thái tắt và không sinh tài liệu giả định.

Trò chơi và câu đố nhanh gắn với kỹ năng và phiên bản, đảm bảo mã lượt chơi và phần thưởng duy nhất; trò chơi giải trí được tách bạch khỏi năng lực thành thạo đã kiểm chứng. Tạm dừng hoặc tải lại trang không làm nhân đôi điểm thưởng. Cổng quản trị gồm trình biên tập khóa học/ngôn ngữ, hàng đợi duyệt xuất bản, tra cứu ghi danh, hàng đợi báo cáo vi phạm, công cụ hạn chế tài khoản và bảng trạng thái dịch vụ/nhà cung cấp. Tài khoản khởi tạo cục bộ được bootstrap riêng; tuyệt đối không dùng tài khoản quản trị mặc định công khai trên production.

Ở giai đoạn thương mại hóa sau này, miền quyền lợi (`entitlement`) sẽ tách riêng khỏi nhà cung cấp thanh toán, dùng webhook có chữ ký xác thực và idempotent, sổ cái giao dịch kèm đối soát để không thu tiền hay cấp quyền hai lần, và bổ sung phân quyền đa tổ chức (tenant RBAC) cho mô hình B2B. Cổng thanh toán và yêu cầu pháp lý theo từng thị trường sẽ được thẩm định riêng trước khi vận hành thương mại.

## 13. Vận hành, triển khai, kiểm thử và phát hành

Môi trường local khởi chạy bằng một lệnh (`npm run dev`) mở đồng thời 5 service backend + ứng dụng web trên các cổng `4100–4104` và `5173`; mỗi service có thể khởi động lại độc lập. Thư mục `.data/` tách riêng theo quyền sở hữu từng service và `.env` được bỏ qua trong Git. PostgreSQL 18 qua Docker Compose phục vụ kiểm thử tích hợp server thực tế; PGlite chỉ dành cho local/unit test và không thay thế kiểm chứng khóa đa node. Hai endpoint `/health/live` và `/health/ready` tách biệt; quá trình tắt tiến trình thực hiện graceful drain; gateway luôn áp deadline thay vì giữ kết nối vô hạn.

Kế hoạch production gồm reverse proxy/TLS, Docker image độc lập cho từng service, tài khoản PostgreSQL tách quyền theo domain, object storage/CDN, media/TURN, kho lưu secret provider, backup mã hóa + PITR, metrics/traces; chỉ nhân bản (replica) gateway stateless hoặc domain worker an toàn với khóa DB. Khởi đầu bằng 1 instance cho mỗi domain, sau đó mới tăng replica kèm kiểm thử tải trước khi cam kết quy mô. Cung cấp sẵn manifest Kubernetes/Helm/Terraform cho giai đoạn mở rộng.

Hạng mục kiểm chứng bắt buộc: xác thực/đăng xuất/chống giả mạo role; rollback migration và độ bền dữ liệu sau khởi động lại; kiểm tra quyền sở hữu/IDOR; placement không lộ đáp án; đổi ngôn ngữ UI giữ nguyên trạng thái; idempotency khi gửi đồng thời; bỏ qua đồng hồ client; cô lập giữa các khóa học; chế độ thi không có gợi ý; chống lạm dụng hàng đợi/race condition; cặp bị chặn không ghép lại; báo cáo giả không tự khóa vĩnh viễn; chịu lỗi AI/giới hạn công bằng; SSRF/ACL; đa thiết bị và bàn phím; E2E chạy trên service + DB thật (tách biệt kiểm thử vendor live với bộ kiểm thử xác định).

Cổng phát hành (release gate): hoàn tất rà soát giáo trình/bản địa hóa/audio cho các ngôn ngữ công bố; benchmark phát âm và chấm điểm có chuyên gia thẩm định; quy trình vận hành an toàn/kiểm duyệt; tích hợp media/provider đã xác minh; kiểm thử mối đe dọa; đo độ trễ/tải/ngưỡng tài nguyên; diễn tập khôi phục đạt mục tiêu RPO/RTO; diễn tập migration; quy trình xuất/xóa dữ liệu tài khoản và runbook vận hành đầy đủ.

## 14. Nguồn kỹ thuật đã kiểm tra

[Fastify validation](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/), [Vite](https://vite.dev/guide/), [PostgreSQL schemas](https://www.postgresql.org/docs/current/ddl-schemas.html), [PostgreSQL locks](https://www.postgresql.org/docs/current/explicit-locking.html). Phiên bản gói phụ thuộc được cố định trong `package-lock.json`; tài liệu vendor chỉ dùng tham chiếu kỹ thuật, không thay thế bằng chứng kiểm thử runtime của hệ thống.

## 15. CAP Theorem, Consistency & Saga Boundaries

Mỗi microservice giữ DB riêng (zero cross-DB joins/FKs). Phân ranh nhất quán theo miền kèm trạng thái thực thi thực tế:

| Miền / Luồng | Lựa chọn CAP | Trạng thái | Cơ chế trong mã nguồn |
|---|---|---|---|
| **Auth, Sessions, JWT Refresh Reuse & DOB Lock** | **CP (Strong Consistency)** | **Active** | `withTransaction` (`apps/identity/repository.ts`) + `advisoryLock` (`apps/identity/tokens.ts`) + `refresh_token_families` reuse detection; revoking session có hiệu lực ngay (kiểm tra `s.revoked_at` qua `JOIN sessions`). |
| **Exam / Mock-Exam / Checkpoint Grading & SRS** | **CP (Strong Consistency)** | **Active (Partial retry)** | `withTransaction` đang gắn ở `srs.ts` & `testbank.ts` (còn `repository.ts` & `checkpoint-repository.ts` dùng `db.transaction()` trần); khóa bằng `advisoryLock` / `pg_advisory_xact_lock` (`withDistributedLock` chỉ chạy trong `idempotency.ts`, chưa gọi trực tiếp trong `apps/`) + `api_idempotency_keys` / `*_commands` replay (`409` on mismatch). |
| **Community Matchmaking & Ranked Settlement** | **CP per Match/Queue** | **Active** | `withTransaction` (`apps/community/repository.ts`), `pg_advisory_xact_lock(hashtextextended(...))`, `FOR UPDATE OF q SKIP LOCKED`, atomic settlement constraint (`orderLockKeys` hiện là **Library-Only / Unwired**, `0` caller trong `apps/`). |
| **HTTP Caches & Rankings Read** | **Eventual Consistency (AP)** | **Active** | `BoundedLruCache` + ETag/CDN cache cho nội dung công khai; bảng xếp hạng đọc từ projection cập nhật đồng bộ khi settle. |
| **Cross-Domain Async Events (`transactional_outbox`)** | **Eventual Consistency (AP)** | **Library-Only (Unwired)** | Module `packages/runtime/outbox-saga.ts` (`dispatchOutboxBatch` + `dead_letter`) đã có unit test nhưng **chưa gắn vào service nào trong `apps/`**. |
| **Cross-Domain Multi-Step Workflows (`executeSaga`)** | **Saga + Compensation** | **Library-Only (Unwired)** | Module `packages/runtime/outbox-saga.ts` (`executeSaga`, `SagaRollbackError`) sẵn sàng ở tầng thư viện, **chưa có workflow production nào gọi**. |

## 16. Scaling Topology: Read Replicas, Partitioning & Sharding

- **Read/Write Splitting & Replica Failover (`Pool-Wired / Query-Unwired — Opt-in via READ_DATABASE_URL`):** `packages/runtime/database.ts` (`createReadWriteRouter`) cung cấp hàm `db.queryRead()` định tuyến `SELECT`/`WITH`/`EXPLAIN` (không `FOR UPDATE`) sang replica và tự failover về primary (cooldown 30s). Tuy nhiên, **hiện có `0` caller trong `apps/` gọi `db.queryRead()`** (toàn bộ truy vấn vẫn đi qua `db.query()` vào Primary). Mặc định `READ_DATABASE_URL` trống (single-primary); cần chuyển đích danh các truy vấn đọc chịu được eventual consistency sang `db.queryRead()` trước khi kỳ vọng giảm tải đọc cho Primary.
- **Declarative Range Partitioning (`Library-Only / Unwired`):** `packages/runtime/partitioning.ts` (`migrateAppendOnlyTable`) hỗ trợ `PARTITION BY RANGE (created_at)` trên PG18, nhưng **chưa gắn vào DDL của `apps/learning/`**; chỉ bật khi bảng append-only vượt ngưỡng 5 triệu dòng / 2 GB (xem [overview.md §5](data/overview.md)).
- **Logical Sharding (`Library-Only / Unwired`):** `packages/runtime/sharding.ts` (`createConsistentHashShardRouter` theo `user_id`) chưa gắn vào `apps/`; chỉ kích hoạt khi 1 domain DB vượt 100 GB hoặc chạm trần write IOPS.
- **Leader Election (`Library-Only / Unwired`):** `packages/runtime/leader-election.ts` (`leader_leases` + fencing token) sẵn sàng cho multi-replica cron/outbox worker, chưa chạy mặc định trên baseline.

## 17. Resilience, Async Architecture, Realtime Protocols & gRPC ADR

- **Circuit Breaker, Retries & Timeouts (`Active`):** Gateway và external adapters dùng `CircuitBreaker` + `resilientFetch` (`packages/runtime/resilience.ts`) với `AbortSignal.timeout` và exponential backoff + jitter cho request idempotent.
- **Backpressure & Context Safety (`Active`):** `installBackpressureGuard` (`packages/runtime/runtime-safety.ts`) kiểm soát `maxInFlight`, heap và event-loop lag (trả `503` + `Retry-After`). `AsyncLocalStorage` cách ly `requestId`/`traceId`. `BoundedLruCache` chặn rò rỉ bộ nhớ.
- **Queues, DLQ, Pub/Sub & Singleton Cron (`Library-Only / Unwired`):** `packages/runtime/queue-pubsub-cron.ts` (`runtime_jobs`, `dead_letter`, `createEventBus`, `createLeaderCronRunner`) đã cài đặt kèm unit test, chưa khởi chạy worker nền mặc định trong `apps/`.
- **Realtime, Webhooks & Clock Skew (`Active`):** `createRealtimeHub` hỗ trợ phòng chat auth-gated qua WebSocket/SSE và Long-Polling fallback (`GET /v1/rooms/:id/events`). Webhooks ký HMAC-SHA256 (±300s). Thời lượng dùng `performance.now()`. WebRTC dùng UDP ICE ưu tiên, fallback TCP/TLS `turns:`.
- **API Versioning & ADR (gRPC vs Fastify HTTP/2 JSON):** API giữ tiền tố `/api/v1` + header `X-API-Version: 1` (helper `markRouteDeprecated` trong `packages/runtime/http.ts` hiện là **Library-Only / Unwired** — `0` caller trong `apps/` do chưa có route nào deprecated). Contract `.proto` nội bộ nằm tại `packages/contracts/internal-rpc.proto`. **Quyết định:** giữ Fastify + Nginx HTTP/2 JSON cho hiện tại; chỉ bật gRPC codegen khi profiling xác nhận JSON parsing vượt 25% CPU tại biên Gateway ↔ Identity.

## 18. Triển khai đa vùng (Multi-Region Active-Passive — Target Architecture / Blueprint)

> **Trạng thái triển khai:** **Target Architecture (Blueprint — Chưa cấp phát hạ tầng thực tế).** Hiện tại `infra/terraform/` là stub 0 provider / 0 resource, `READ_DATABASE_URL` có `0` caller trong `apps/`, và WAL archiving liên vùng chưa được cấu hình trong `infra/`. Toàn bộ mục dưới đây mô tả **kiến trúc mục tiêu** khi mở rộng production đa vùng.

- **Bố cục IaC mục tiêu (`infra/helm/polyglot/`, `infra/k8s/`, `infra/terraform/`):**
  - Vùng chính (Primary region) dự kiến vận hành PostgreSQL 18 đọc/ghi + read replica nội vùng + các pod Gateway/domain (`RollingUpdate` với `maxUnavailable: 0`, `PodDisruptionBudget minAvailable: 1`, `readOnlyRootFilesystem: true`, `cap_drop: [ALL]`).
  - Vùng dự phòng (Passive DR region) dự kiến duy trì bản sao đọc PostgreSQL 18 liên vùng (`READ_DATABASE_URL`) và bucket object storage audio/vault đồng bộ liên vùng (`VITE_CDN_BASE_URL`).
- **Trình tự chuyển đổi dự phòng mục tiêu (Regional Failover):**
  1. Xác nhận sự cố vùng chính qua `node scripts/check-slo-health.mjs --base-url=...` và kiểm tra `/health/ready` qua DNS (tối đa `60s`).
  2. Nâng cấp bản sao PostgreSQL 18 dự phòng lên primary (`pg_promote` hoặc managed failover) và chuyển trọng số DNS/WAF sang vùng dự phòng (`scripts/deploy/blue-green-switch.mjs`).
  3. Xác minh `GET /api/v1/status`, `/health/ready` và `node scripts/check-slo-health.mjs` trả `ok: true`; sẵn sàng bật `FEATURE_KILL_ALL` hoặc `FEATURE_KILL_<FLAG>` nếu cần cắt tải khẩn cấp.
