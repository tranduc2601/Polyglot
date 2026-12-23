# Bàn giao phần lõi học Anh/Trung

10/10/2026. Đã hoàn tất phần lõi và các kiểm tra chức năng. Commit triển khai
`55e01349bbd097c070b9b611ec5b3eec9b5b8eeb` trên branch `feat/platform`; phần lõi được bàn giao và task ngưng theo yêu cầu người dùng. Phạm vi là mục tiêu phần lõi trong
[spec](superpowers/specs/2026-10-03-learning-core.md), không phải toàn bộ sản phẩm
microservice đã sẵn sàng ra mắt.

## Những gì có thể dùng

- Anh A1–C2:72 bài; Trung1–9:90 bài, cộng7 bài cũ được bảo toàn.
  Mỗi bài mới có mục tiêu, bài đọc, giải thích Việt/Anh/Trung, ví dụ, từ vựng,
  câu hỏi, bài viết/nói, mẫu và rubric tự kiểm tra. Nội dung nâng cao có lập luận,
  đánh giá nguồn, sắc thái và diễn giải, không chỉ tăng độ dài từ vựng.
- Kiểm tra đầu vào, chọn khóa, gợi ý bài tiếp theo/ôn lỗi, lưu tiến độ và lịch sử
  riêng. Điểm bài kiểm tra và ngày học do server quyết định. Bài đã phát hành
  giữ snapshot; bản quản trị và bài làm cũ không bị reset.
- 3.267 audio mẫu local:1.420 Anh/1.847 Trung. Không cần giọng Trung cài trong
  browser hoặc API trả phí. Đã sửa số〇, phần trăm, ngữ cảnh重读 và câu Anh trong
  đoạn Trung. Audio là giọng tổng hợp, có provenance và trạng thái chờ nghe duyệt.
- 9.574 chữ có dữ liệu nét thật, hoạt họa mẫu, replay và luyện theo thứ tự nét
  bằng chuột/touch; có retry, lưu nháp và báo chữ không hỗ trợ. Luyện có hỗ trợ
  và luyện từ trí nhớ được tách rõ.
- Gõ Pinyin Latin rồi Space/Enter chọn Hanzi; có candidate pages, thanh điệu,
  dấu tách âm, caret, multiline và phối hợp IME hệ điều hành. Từ điển chung
 121.968 mục không nhận đáp án bài thi làm shortcut.
- Bài viết/nói lưu phiên bản riêng theo tài khoản. Ghi âm local cần thao tác
  đồng ý của học viên; trạng thái tự kiểm tra không bị gọi là điểm AI phát âm.

## Kiểm chứng

| Kiểm tra | Kết quả |
| --- | --- |
| Bộ test source sau sửa review |118/118,51,106s |
| Typecheck | Đạt |
| Native PostgreSQL bảo toàn release/history |3/3 |
| Regression native ID trùng giữa các khóa |1/1 |
| Luồng học/bản dịch với Identity/gateway/PostgreSQL thật |9/9 |
| Pinyin browser |10/10 |
| Nét chữ native; recovery fixture riêng |4/4;4/4 |
| Audio native; tooling |7/7;12/12, thêm native cache/verify1/1 |
| WAV phát qua giao diện thật, không browser voice |23/23,59,9s |
| Build ổn định | Đạt,7,97s |

Mỗi audio đã được đối chiếu nội dung nguồn, settings, sidecar, SHA256 và WAV
thật. Manifest chứa đúng3.267 mục,1.925.905.700bytes WAV và41.563,9801giây;
SHA256 manifest là
`f0e75ce60d433ccfe93305351fafea533d773d951525a501fb596326e16432fc`.
Git cũng lưu nguyên byte của6.649 asset/source snapshot/input và nguồn audio cần hash;
`.gitattributes` tránh đổi xuống dòng dữ liệu công bố. Artifact build cũng khớp checksum toàn bộ3.267 WAV và108 file dữ liệu/license/
notice Pinyin/nét chữ; không chứa WAV cache cũ không được manifest tham chiếu.
300 WAV cũ và sidecar đã được chuyển **có thể phục hồi** vào `.data/` kèm ledger
checksum, không xóa dữ liệu học viên. Full audit xác nhận99 shard/9.574 glyph
khớp nguồn pin và121.968 mục từ điển cùng nguồn/license hợp lệ.

[Reviewer với ngữ cảnh mới](learning-core-review.md) tìm hai lỗi Important và
một lỗi recovery Minor. Cả ba đã có RED→GREEN và được reviewer kiểm tra lại;
không còn finding mở. [Đối chiếu yêu cầu](learning-core-completion-audit.md) và
[coverage](curriculum/core-coverage.md) phân biệt bằng chứng chức năng với
chất lượng ngôn ngữ chuyên gia.

## Chạy bằng Antigravity

Mở folder `D:\Desktop\t-i-2\outputs\polyglot-platform`. Trong terminal
**PowerShell**:

```powershell
npm ci
npm run dev
```

Mở `http://localhost:5173`. Nếu chưa cấu hình URL database, runner dùng PGlite
riêng cho từng service trong `.data/`, giữ dữ liệu qua restart và không cần
Docker. Dừng bằng Ctrl+C. Không chạy hai runner PGlite trên cùng thư mục.
Tài khoản PGlite và PostgreSQL thuộc hai bộ dữ liệu riêng; xem
[hướng dẫn IDE](ide-guide.md) để chọn đúng backend/quyền quản trị.

## Giới hạn được giữ rõ

Các band là định hướng giáo trình, không phải chứng nhận CEFR/GF hay mô hình
chẩn đoán đã hiệu chuẩn. Chưa có giáo viên bản ngữ nghe duyệt toàn bộ audio
hoặc chứng nhận mọi câu dịch; reviewer đã lấy mẫu tất cả band. Điểm phát âm AI,
AI realtime quy mô lớn, video/CC/dịch realtime, xác minh tuổi và các điều kiện
ra mắt toàn nền tảng còn thuộc công việc khác. Nét chữ là luyện có hỗ trợ,
không phải điểm năng lực viết được chứng nhận. Browser automation chưa thay
thế thử thiết bị/IME vật lý. Docker Desktop trên máy còn lỗi backend; native
PostgreSQL được kiểm chứng riêng, không reset Docker hay dữ liệu người dùng.

Không deploy/push công khai hoặc tạo GitHub repository trong task này. Dữ liệu
riêng, credentials và các bằng chứng runtime trong `.data/` không đưa vào Git.
