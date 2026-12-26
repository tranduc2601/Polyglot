# Production: học tập hoạt động độc lập, AI có giới hạn

Ngày24/10/2026. Nguồn: người dùng yêu cầu hướng production, không phụ thuộc AI chạy trên máy cá nhân và hạn chế lạm dụng AI. Quyết định này thay thế việc khôi phục Ollama để tiếp tục QA. Không cài lại Ollama, tải model, mua dịch vụ hoặc triển khai công khai trong đợt này.

Đây là quyết định kiến trúc và kế hoạch triển khai có phân biệt hiện trạng. Các giới hạn mới, shared store và adapter bên dưới chưa được xem là đã có hoặc đã kiểm chứng trên production. P09/P10, N05/P11 và cổng phát hành vẫn mở. AI trên một dịch vụ backend riêng vẫn có thể triển khai về mặt kiến trúc; yêu cầu chính ở đây là sản phẩm không cần máy cá nhân của người dùng và không bắt buộc phải vận hành cụm model riêng.

Cập nhật thực thi cùng ngày: đã thêm adapter ASR/dịch server tùy chọn, mặc định tắt, và giới hạn theo ngày dùng chung trong Tutor DB. [Tài liệu thực thi](../production-captions.md) cùng [kế hoạch chi tiết](2026-10-24-production-caption-providers.md) thay thế trạng thái "adapter chưa có" của bản audit lịch sử bên dưới. Chưa bật provider thật, chưa có trần tiền theo giá provider, chưa biến trạng thái phòng RAM thành trạng thái dùng chung nhiều replica; các cổng nghiệm thu vẫn mở.

Tutor bài học/tài liệu hiện cũng có [chọn provider rõ ràng và admission theo ngày](../tutor-production-policy.md): none/off/mặc định luôn tắt dù còn credential, remote cần chọn mode và hạn mức dương, model cache không tự bật trong development. Lời giải biên tập và replay đã nhận không gọi model. Đây vẫn là giới hạn lượt gọi, không phải trần tiền hoặc bảo đảm trả phí đúng một lần xuyên replica.

## Hiện trạng đã đọc trực tiếp từ mã nguồn

- `scripts/dev.mjs` có thể tự khởi chạy Ollama từ cache khi phát triển. `infra/Dockerfile.service` chạy `scripts/service.ts`, không chạy launcher đó. Compose hiện là môi trường local8088, chưa phải bản triển khai production đã nghiệm thu.
- Tutor có adapter từ xa, lấy credential/model từ biến môi trường server. Không cấu hình provider vẫn có trợ giúp từ giáo trình. Chưa có kiểm chứng dịch vụ từ xa thật trong đợt này.
- Lộ trình ôn tập, tiến độ, kết quả trắc nghiệm và thời gian thi dùng dữ liệu/quy tắc server. Gõ và hình học nét viết có xử lý tại trình duyệt; kết quả luyện cục bộ không được tin để cấp điểm thi/xếp hạng.
- Tutor hiện có quota DB20yêu cầu/phút/tài khoản, dedupe theo tài khoản/requestId/nội dung, scheduler một yêu cầu đang chờ/tài khoản, concurrency2 cho remote và queue4 trong một process. Có timeout, chặn trợ giúp khi thi, circuit breaker3lỗi/30giây và trả lời giáo trình khi phù hợp. Đây chưa phải giới hạn chi phí toàn cụm.
- CC hiện nhận dạng Whisper và dịch Ollama trong QA. CC mặc định tắt, cần đồng ý theo phiên, chặn im lặng, giới hạn audio15/phút/người, dịch32/phút/người; dịch cùng ngôn ngữ hoặc cùng caption/target không cần gọi thêm. Cache nội dung riêng của phiên có TTL120giây. Cả scheduler, quota và trạng thái CC hiện ở RAM một Tutor process.
- Dịch CC hiện không chạy được vì runtime Ollama11435 và file thực thi ở đường dẫn đã cấu hình không còn. Hai ứng dụng QA và PostgreSQL vẫn hoạt động. Không suy ra rằng người dùng đã chủ động gỡ phần mềm. Theo chỉ đạo mới, không khôi phục runtime local.

## Ranh giới chức năng

| Chức năng | Luồng mặc định production | Khi nào cần AI | Khi AI không sẵn sàng |
|---|---|---|---|
| Giáo trình, bài đọc, chú giải, audio mẫu | Nội dung có phiên bản đã biên tập; audio/asset sinh trước và lưu để phát lại | Soạn nháp ở công cụ quản trị, có duyệt trước công bố | Học bình thường; không sinh bài/audio mỗi lần mở |
| Placement, trắc nghiệm, tiến độ, streak, BXH | Server chấm theo đáp án/rubric, thời gian server và giao dịch DB | Không cần LLM để quyết định điểm đã có đáp án | Giữ đầy đủ chức năng và tính công bằng |
| Lộ trình và ôn tập | Mục tiêu, prerequisite, due date, bằng chứng kỹ năng, phần yếu | Giải thích thêm theo yêu cầu nếu dữ liệu/quy tắc chưa đáp ứng | Vẫn có lộ trình từ dữ liệu thật; không tạo tiến độ giả |
| Gõ và luyện nét | IME/keyboard/Pointer Events, so hình học cục bộ khi luyện | Nhận dạng/chấm nâng cao chỉ qua adapter đã có benchmark | Luyện, lưu và hướng dẫn biên tập vẫn hoạt động; không giả điểm AI |
| Trợ lý bài học | Trả ngay câu trả lời đầy đủ từ giáo trình có quyền xem | Câu hỏi tự nhiên/chưa được trả lời đầy đủ; học viên chủ động hỏi | Trả giáo trình đúng câu hoặc thông báo chưa đáp ứng; không bịa lời giải |
| Hội thoại/video | WebRTC, chat và điều khiển thiết bị | Không cần AI cho kết nối, ghép người hoặc Skip/End | Vẫn nói chuyện/nhắn tin được |
| CC và dịch | Tắt mặc định, bật theo nhu cầu và consent; nhận dạng và dịch tách biệt | Chỉ âm thanh thực sự được phép xử lý; chỉ dịch khi người xem cần ngôn ngữ khác | Giữ câu gốc nếu có; báo dịch chưa sẵn sàng, không thay bằng bài học |
| Chấm phát âm | Chỉ đánh giá bản ghi do học viên chủ động gửi | Speech assessment chuyên dụng, có benchmark; ASR không thay điểm phát âm | Không trừ điểm vì outage, không đoán điểm; giữ bài/cho thử lại |

Trợ giúp cơ bản và hạn mức công bằng áp dụng như nhau cho mọi học viên. Không thêm phân tầng ưu tiên trả phí từ quyết định này. Kiểu giao diện và ngôn ngữ UI không quyết định quyền nhận trợ giúp.

## Chặn gọi thừa trước khi mở provider

1. Xác thực tài khoản, quyền xem đúng phiên bản, trạng thái phòng/consent và quy định không gợi ý khi thi.
2. Với câu hỏi đã được bộ nhận diện yêu cầu hoàn chỉnh của giáo trình đáp ứng: trả nội dung biên tập, không gọi model và không ghi là AI bị lỗi. Không dùng độ trùng từ khóa đơn thuần để tuyên bố đã trả lời đủ.
3. Dedupe request đang chạy/đã hoàn thành của cùng tài khoản và cùng payload. Cache giáo trình có key phiên bản/locale; câu trả lời cá nhân và hội thoại không được chia sẻ qua các tài khoản.
4. Reserve hạn mức trước khi gọi. Deadline bao gồm thời gian chờ; không tự retry vô hạn hoặc tự chuyển sang provider đắt hơn. Provider key chỉ ở server; endpoint do vận hành cấu hình, không lấy URL tùy ý từ browser.
5. Trả kết quả có nguồn và trạng thái thật. Không coi timeout hoặc provider lỗi là học viên yếu. Không gửi trợ giúp vào phiên thi đã bắt đầu trong lúc chờ.

Sửa nhỏ đã thực hiện trong đợt này: adapter remote Tutor dùng `curriculumAnswer` để bỏ qua cuộc gọi khi có lời giải hoàn chỉnh, đồng nhất với nguyên tắc đã dùng ở adapter QA local. Các câu hỏi tự nhiên và câu hỏi nhiều ý chưa được giáo trình trả lời đủ vẫn đi được tới adapter. Không thay prompt, model, API key, score, quota hoặc luật thi.

## Tải và chi phí: điều kiện bắt buộc trước production

Các giá trị concurrency/queue hiện tại là giới hạn một process, không được nhân số replica rồi gọi là giới hạn toàn hệ thống. Cần một nơi giữ reservation dùng chung cho provider/account/room và một budget theo ngày cho toàn hệ thống; cập nhật phải nguyên tử và có TTL cho reservation bị bỏ dở. Chỉ thêm shared store khi triển khai nhiều replica, không tạo thêm microservice chỉ để bọc một phép kiểm tra.

Hạn mức tiền/ngày và phút âm thanh/ngày chưa được người dùng cung cấp, vì vậy không tự gán ngân sách thực hoặc mở gọi trả phí. Cấu hình production cần trần tổng chi, trần request/token/audio/phút theo người và room, số tác vụ đồng thời, queue, deadline, circuit breaker và kill switch riêng cho Tutor/ASR/dịch/chấm phát âm. Tắt AI không được làm hỏng học bài, lưu tiến độ, thi hoặc cuộc gọi. Không hứa hoàn tiền provider khi hủy một request đã xử lý.

CC không thể coi là một lời hỏi trợ lý thông thường. Với cách chia4giây hiện tại,100phòng ×2người nói liên tục ×15đoạn/phút có thể tạo3000đoạn/phút trước dịch; đây là phép tính tải giả định, không phải benchmark. Production cần VAD, backpressure, bỏ đoạn im lặng, gộp lời ổn định, chỉ dịch target được yêu cầu và dùng lại kết quả cùng caption. Lựa chọn streaming ASR/translation là phần cần làm và đo sau; batch4giây hiện tại chưa đủ bằng chứng cho phụ đề có độ trễ thấp như video trực tiếp.

Theo dõi số request thực tới provider, token/phút âm thanh, cache hit, bị từ chối vì quota, thời gian chờ, timeout, p50/p95 và chi phí ước tính. Không log raw audio, nội dung chat, câu hỏi, credential hoặc thông tin nhận dạng. Không báo số tiết kiệm phần trăm khi chưa đo cùng workload; hồi quy hiện chỉ chứng minh một yêu cầu đã có lời giải giảm từ1lần gọi xuống0.

## CC production và dữ liệu riêng tư

Thay adapter nhận dạng/dịch phụ thuộc máy QA bằng endpoint server được cấu hình và kiểm soát. Không mặc định mua/đăng ký một provider cụ thể. Bật tính năng chỉ khi capability thật, consent và budget cho phép; adapter chưa có thì dịch tắt rõ ràng, không gọi lặp vào localhost đã mất.

Room ID + speaker + consent epoch + sequence tiếp tục là ranh giới. Không cache theo cặp tài khoản; gặp lại nhau vẫn là phiên mới. Skip/End/revoke phải hủy công việc hoặc vô hiệu kết quả đang đến, xóa cache/tin nhắn hai bên và không ghi transcript mới sau khi đóng. Không dùng cache chung cho hội thoại riêng. Provider retention/region phải được xác minh và công bố trước khi bật xử lý lời nói từ xa; chưa giả định provider tự xóa audio.

Trước nhiều Tutor replica, cần chọn sticky ownership hoặc kho trạng thái tạm dùng chung, đồng thời có quota toàn cụm; không ghi nhận rằng maps RAM hiện tại đã đảm bảo thu hồi consent trên mọi replica. Chat/video vẫn hoạt động khi tắt CC/dịch.

## Thứ tự triển khai tiếp theo và tiêu chí nghiệm thu

1. Giữ bản sửa placement đã qua10ca browser và bản sửa tránh gọi Tutor thừa; bảo toàn mã frontend người dùng đang làm, điểm và DB hiện có.
2. Chốt phạm vi provider cần thực sự mở, budget và quyền xử lý dữ liệu khi có thông tin triển khai; tiếp tục các phần độc lập trước đó. Không cần học viên cài Ollama để sử dụng sản phẩm.
3. Bổ sung adapter CC production theo interface hiện có, kiểm tra bằng mock/contract trước; live test chỉ khi có credential và quyền gọi dịch vụ. Không gắn AI vào luồng chat/video mặc định.
4. Kiểm chứng limit toàn cụm, duplicate/retry/crash, cạn budget, timeout/circuit breaker, secret không vào bundle/log và core vẫn dùng được khi mọi provider tắt.
5. Kiểm chứng hai tài khoản/two browser qua server, camera/mic thật, thu hồi consent, Skip/End trong lúc inference, ngôn ngữ/giọng/noise và TURN. Không thay kết quả nghe/nhìn của người dùng bằng test mock.
6. Giữ thứ tự P09/P10 → N05/P11/cổng cuối → E. Kế hoạch này không tự đánh dấu tính năng production hoặc dự án hoàn tất.

## Kiểm chứng thay đổi nhỏ trong đợt này

Hồi quy trước sửa:2test,1pass/1fail; adapter từ xa gọi1lần dù giáo trình trả lời đầy đủ. Sau sửa:2/2pass, lời giải biên tập và replay cùng requestId đều0lần gọi, chỉ1history; câu hỏi tự nhiên và câu hỏi nhiều ý vẫn gọi adapter khi cần. Bộ15file liên quan Tutor/assistant/speaking/CC:60/60pass,0skip,38248.3261ms. Đây là API service thực với DB test và transport provider được mock, không có cuộc gọi trả phí hoặc chứng nhận chất lượng AI. Typecheck0; build0/23.59giây, bundle1624.22kB và cảnh báo chunk/callback cũ còn nguyên. Bộ source trước thay đổi adapter là551test/549pass/2native-clock skips; chưa chạy lại toàn bộ source sau thay đổi này. [Bằng chứng](../production-ai-policy-evidence-20261024.json).
