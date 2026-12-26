# Đợt cải tiến trải nghiệm học — hướng dẫn và trạng thái

**Đợt U1–U12 đã đạt nghiệm thu local ngày 17/10; tiếp tục hàng đợi đã được ủy quyền.**
Đã sửa cả 5 lỗi quan trọng từ một review độc lập cuối và lỗi ngôn ngữ giải thích
trong phản hồi nói. Source156/156, typecheck, PostgreSQL3/3, browser tích hợp38/38
và các ca hồi quy tập trung8/8 đạt. Build đạt; 6.535 tệp âm thanh khớp byte giữa
public, build mới và Git. Bộ3.267 mẫu Serena/Anh đã xuất bản trong mã nguồn local.
[Báo cáo review/cách sửa](reviews/2026-10-17-u1-u12-final-review.md) và
[bằng chứng có cấu trúc](learner-experience-evidence.json).

Theo chỉ đạo mới, tiếp tục ngay P00 trong [hàng đợi được ủy quyền](../../pending-task-queue.json),
sau đó P01–P11. Những tính năng tương lai của hàng đợi chưa được coi là đã triển
khai; toàn bộ goal và việc ra mắt công khai chưa được đánh dấu hoàn tất.

Mẫu âm thanh dùng timing đo từ đúng WAV; nguồn chữ, tệp âm thanh và metadata
được kiểm tra hash. Giọng Anh được giữ lại; bản cũ vẫn được lưu để các trang
đang mở có thể tiếp tục dùng. [Bằng chứng](audio-alignment.md) và
[nguồn mô hình/giấy phép](audio-attribution.md) ghi rõ phạm vi xác minh.

## Mở bằng Antigravity

Mở thư mục `D:\Desktop\t-i-2\outputs\polyglot-platform`, chọn Terminal → New
Terminal → PowerShell. Node 24 trở lên; máy kiểm tra hiện dùng Node 24.16.0.

```powershell
Set-Location 'D:\Desktop\t-i-2\outputs\polyglot-platform'
npm ci
npm run dev
```

Mở `http://localhost:5173`, giữ terminal đang chạy. `npm ci` cần khi cài
lần đầu hoặc lockfile thay đổi. Ctrl+C dừng các tiến trình của runner đó.
Giao diện cập nhật khi lưu; thay đổi backend cần khởi động lại runner.

Nếu đã học bằng PostgreSQL, tiếp tục với đúng database và tài khoản đó theo
[hướng dẫn IDE](ide-guide.md). Chế độ PGlite dùng bộ dữ liệu riêng khi không
cấu hình URL database; đổi chế độ không tự chuyển tài khoản hay tiến độ.
Không mở hai runner trên cùng bộ PGlite. Các cổng QA 5196/4200/5449 trong báo
cáo là môi trường kiểm tra riêng, không thay thế lệnh chạy của học viên.

Runner tự dùng model trợ giúp và nhận dạng tiếng nói đã chuẩn bị trong cache
khi cấu hình phù hợp. Nó không tự tải model mới; cách hoạt động, giới hạn và
cách chuẩn bị được ghi trong [trợ giúp bài học](lesson-assistant.md) và
[phản hồi viết/nói](productive-feedback.md).

## Những luồng đã cải tiến và kiểm chứng

- Chọn riêng Anh/Trung; lựa chọn được nhớ theo tài khoản. Khóa, dashboard và
  bài học hiển thị tiến độ thực, số bài còn lại và bài tiếp theo.
- Đầu vào có đồng hồ theo server, tự lưu câu trả lời và phục hồi sau tải lại.
  Hết giờ chấm câu đã được server nhận; đổi đồng hồ hay nộp lặp không kéo dài
  bài thi hoặc cộng lại thành tích. Có đoạn đọc tương ứng, một câu đang làm,
  điều hướng số và các đáp án A/B/C/D đã biên soạn.
- Mục lục tới đúng phần đọc, mục tiêu, hướng dẫn, phát âm, viết, nói, ôn và
  câu hỏi. Điều hướng giữ focus và bản nháp.
- Nói có nút thu thật, đồng ý thu và đồng ý gửi riêng, nghe lại và lịch sử
  riêng. Nhận dạng chỉ là bằng chứng transcript; học viên kiểm tra lại trước
  khi dùng, không có điểm phát âm giả.
- Viết nhận nhận xét theo bằng chứng, lỗi cụ thể, mẫu/rubric và bước luyện
  tiếp; lịch sử giữ đúng phiên bản bài nộp. Sửa bản nháp không xóa điểm yếu
  của bài đã nộp, còn bản nộp đã sửa sẽ cập nhật gợi ý.
- Bong bóng trợ giúp ở góc phải dưới trả lời theo câu hỏi và ngữ cảnh bài;
  lịch sử thuộc đúng tài khoản/bài. AI chọn bằng chứng giáo trình, không đưa
  văn bản bịa trực tiếp ra làm lời dạy. Thi và đấu xếp hạng chặn trợ giúp.
- Lịch thành tích dùng ngày và múi giờ của server. Thử đồng hồ trình duyệt
  năm 2099 không đổi ô hôm nay hoặc tạo credit.
- Màn hình thông thường bỏ ghi chú triển khai; validation, đồng ý media và
  thông tin giới hạn bằng chứng cần cho quyết định của học viên vẫn giữ.

## Âm thanh đã xuất bản trong dự án

Tô nền theo chữ đã được kiểm tra với thời gian phát native: tua, dừng, đổi
tốc độ, phát lại và bài đọc dài trên 320px/375px. Dữ liệu thời gian thuộc đúng
source/WAV và được kiểm tra hash; chuyển bài hủy tải cũ, lỗi có thể thử lại.
Bài dài giữ chữ đang đọc trong một vùng cuộn có thể thao tác bằng bàn phím.

Các kiểm tra cuối dùng chính catalog đã xuất bản và tệp HTTP thực, gồm bài dài
`zh-9-06` và mẫu trộn Anh–Trung `zh-9-07-speaking-model`. Người dùng đã xác nhận
**cả hai mẫu Qwen Serena và Vivian đều đạt**. Lô mới dùng Serena với cấu hình
đã qua kiểm tra native trên bài dài và nội dung trộn Anh–Trung; giữ lại giọng
Anh đã xác minh. Không còn chờ người dùng chọn giọng.

Lô đầy đủ gồm 3.267 mục (1.420 Anh, 1.847 Trung) đã hoàn tất, xuất bản và commit
`01f2a7e`. Mandarin chia đoạn tối đa 40 đơn vị, căn chỉnh native theo nhóm.
6.535 tệp tham chiếu khớp byte giữa public, build và Git; manifest SHA256 là
`c069bd3ab47024c88aff441357412f5e4cb33ba93ccdfb7395123c7707d7a546`.
Đây là xuất bản trong mã nguồn local, chưa triển khai web công khai.

Sự chấp nhận áp dụng cho các mẫu người dùng đã nghe; chất lượng của mọi
đoạn chưa nghe không được suy ra từ đó. Bộ tạo Melo đã dừng.
Không suy chất lượng tự nhiên chỉ từ hash, biên chữ hoặc kết quả ASR.

## Bằng chứng hiện tại và điều kiện còn mở

Candidate `c3501d4` đã được review độc lập và sửa một lượt. Bằng chứng cuối:
source156/156, typecheck, PostgreSQL3/3, native learner browser38/38 và component
hồi quy8/8; model local thật từ chối ba câu ngoài nội dung dù có từ trùng, câu hỏi
nghĩa từ vẫn thành công. Mất phản hồi chấm bài rồi tải lại giữ nguyên kết quả;
làm lại phải bấm nút rõ ràng. Chọn sát giờ/nhập liên tục không bị debounce làm
đói lưu; thay đổi không được server nhận không tự tính điểm. Ghi âm dài chấm
được nhiều đoạn, giữ nhận xét khi tải lại và dùng đúng ngôn ngữ giải thích.

Build21.00s đạt,6535 tệp audio +108 tệp public khác được đối chiếu lại. Các bằng
chứng public audio23/23, mobile dài/trộn6/6, recovery6/6 và privacy3/3 ngày16/10
được giữ nguyên vì nội dung/tệp triển khai liên quan không đổi. Đây không phải
chứng nhận phát âm, quy đổi trình độ thi hoặc năng lực vận hành production.

Mốc U1–U12 đóng; tiếp tục P00 đã được cho phép. Không dừng toàn bộ task hoặc
đánh dấu goal hoàn tất khi P00–P11 còn việc. Không triển khai công khai tự động.

[Ma trận yêu cầu](learner-experience-audit.md),
[đặc tả](superpowers/specs/2026-10-10-learner-experience.md),
[kế hoạch](superpowers/plans/2026-10-10-learner-experience.md),
[pipeline âm thanh và bằng chứng](audio-alignment.md).
