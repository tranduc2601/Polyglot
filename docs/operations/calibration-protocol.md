---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Quy trình kiểm định độc lập đánh giá năng lực (Calibration Protocol — P08/N05)

Trạng thái: **đã chuẩn bị quy trình; hiệu chuẩn điểm độc lập đang ở trạng thái `pending_validation`**. Tài liệu này ghi nhận cuộc kiểm toán metadata thực tế và đề xuất quy trình đánh giá. Không tải audio kho dữ liệu, không chấm benchmark mô hình, không thu thập dữ liệu người học và không phê duyệt quy đổi điểm bên ngoài trong tài liệu này.

## 1. Phân biệt ba quyết định đánh giá

1. **Sẵn sàng qua khóa (Course readiness):** Bài checkpoint đọc/nghe có phiên bản có thể mở quyền vào khóa tiếp theo khi đạt ngưỡng nội bộ. Hoàn thành bài học bắt buộc chỉ mở khóa checkpoint. Cả hai quyết định đều không chứng nhận kỹ năng sản sinh (nói/viết).
2. **Huấn luyện phát âm (Pronunciation coaching):** Luồng speech cục bộ hiện nhận diện bản ghi âm chủ động và hỗ trợ gợi ý dựa trên transcript. Kết quả nhận diện ASR, độ tin cậy căn chỉnh và độ khớp văn bản không thay thế đánh giá cấu âm, thanh điệu hay vị trí lưỡi. Bằng chứng phát âm không khả dụng luôn giữ trạng thái chưa đánh giá (`unassessed`).
3. **Năng lực kỳ thi bên ngoài (External proficiency):** Ước lượng IELTS/TOEIC/HSK hoặc CEFR đòi hỏi nghiên cứu liên kết (linking study) được thẩm định độc lập. Các bộ dữ liệu phát âm công khai dùng nhãn khác và không thể thay thế nghiên cứu liên kết này (xem [giải thích chính thức IELTS/CEFR](https://ielts.org/organisations/ielts-for-organisations/compare-ielts/ielts-and-the-cefr)).

## 2. Nguồn metadata thực tế đã kiểm toán

Chỉ có `22` tệp metadata/nhãn được cache cục bộ và đối chiếu theo mã Git blob, kích thước byte và SHA-256. Ánh xạ người nói của OMPAL được xác minh thêm bằng cách dựng lại `53` Git tree object đối chiếu với root tree của commit đã ghim. Script kiểm toán tái lập nằm tại `.data/task5-probes/p08-audit-calibration-metadata.py`. Bằng chứng đã commit nằm tại [calibration-source-audit.json](../../.history/evidence/calibration-source-audit.json).

| Kho dữ liệu | Commit tác giả đã ghim | Nhãn độc lập và phạm vi quần thể |
|---|---|---|
| [speechocean762](https://github.com/jimbozhang/speechocean762/tree/613968e3b0b789fc33936fb5eba1973176ba7d11) / [OpenSLR101](https://www.openslr.org/101/) | `613968e3b0b789fc33936fb5eba1973176ba7d11` | `5.000` câu tiếng Anh, `250` người nói tiếng Trung bản ngữ, `5` chuyên gia chấm; nhãn âm vị/từ/câu; metadata tuổi gồm cả trẻ em và người lớn. |
| [OMPAL](https://github.com/phantomhsieh/OMPAL-corpus/tree/c3aaa9e892e4b1c2a25b637401f52f6e35b53e74) / [bài báo tác giả](https://www.isca-archive.org/interspeech_2025/hsieh25b_interspeech.pdf) | `c3aaa9e892e4b1c2a25b637401f52f6e35b53e74` | `1.768` câu tiếng Quan thoại từ `46` học viên tiếng Pháp bản ngữ cộng `82` câu chuẩn bản ngữ từ `3` người nói; nhãn đúng/sai âm đoạn, thanh điệu và độ chính xác/lưu loát/ngữ điệu câu. |

Cả hai kho dữ liệu phát hành theo giấy phép CC BY 4.0. Mọi sản phẩm phái sinh trong tương lai phải bảo toàn đầy đủ thông tin tác giả/nguồn/phiên bản/giấy phép; không sao chép bản ghi kho dữ liệu vào danh mục học liệu và không dùng bản ghi trẻ em làm giọng mẫu sản phẩm.

## 3. Phát hiện ảnh hưởng trực tiếp tới thiết kế thí nghiệm

- Năm fold của OMPAL tách biệt theo câu và người nói trong từng fold nhưng chỉ kiểm thử tổng cộng `18` học viên khác nhau; đây là các thí nghiệm chồng lấn, không phải 5 quần thể độc lập. Mẫu chuẩn bản ngữ phải báo cáo tách biệt khỏi nhóm học viên.
- Mọi câu test trong OMPAL đều dùng prompt đã chuẩn hóa từng xuất hiện trong tập train; chỉ chứng minh được khả năng khái quát theo người nói mới trên prompt quen thuộc, không chứng minh được với prompt chưa thấy (`unseen-prompt`).
- OMPAL mất cân bằng nhãn mạnh (`19.405` đúng / `370` sai phụ âm; `19.428` / `347` nguyên âm; `17.208` / `2.567` thanh điệu). Cần báo cáo độ nhạy phát hiện lỗi, độ đặc hiệu, balanced accuracy và macro F1 riêng cho từng nhóm nhãn so với baseline hằng số.
- Tập chia `2.500/2.500` của Speechocean có `125/125` người nói tách biệt, nhưng `52` câu test dùng lại prompt tập train và có `58/64` người nói dưới 18 tuổi — cần tách riêng nhóm tuổi người lớn/trẻ em khi báo cáo.
- README của Speechocean mô tả `completeness` trên thang phân số nhưng JSON gốc chứa giá trị tới `10` (gồm `1.7`, `8.9`); không tự ý chuẩn hóa chiều này cho tới khi đối chiếu xong với đặc tả nguồn.
- Tóm tắt OMPAL nêu 4 chuyên gia nhưng phần gán nhãn cho biết mỗi câu do 3 người chấm; tệp tổng hợp không đủ chứng minh độ đồng thuận liên giám khảo (`inter-rater agreement`).

## 4. Đề xuất thí nghiệm đánh giá phát âm

- Ghi cố định phiên bản mã nguồn, mô hình, giấy phép, từ điển, rubric, nhóm người học mục tiêu, quy tắc từ chối chấm (`abstention`) và ngân sách tính toán trước khi tải mô hình hoặc audio.
- Dùng ASR hiện tại làm baseline nhận diện văn bản cùng baseline hằng số; không gọi độ chính xác từ của ASR là điểm phát âm.
- Đóng băng tập train/tuning/test theo ID người nói và prompt trước khi huấn luyện; chỉ tinh chỉnh ngưỡng trên train/tuning, không nhìn vào tập test cuối.
- Báo cáo riêng theo ngôn ngữ mẹ đẻ (L1), ngôn ngữ học, nhóm tuổi, điều kiện micro và trình độ. Khẳng định hỗ trợ học viên Việt-L1 đòi hỏi dữ liệu kiểm định Việt-L1 độc lập (hai kho công khai trên không cung cấp dữ liệu này).
- Với điểm câu: báo cáo MAE/RMSE trên thang gốc, MAE chuẩn hóa kèm công thức biến đổi, tương quan hạng và biểu đồ hiệu chuẩn. Với quyết định âm đoạn/thanh điệu: báo cáo precision/recall lớp lỗi, balanced accuracy, macro F1, Brier score và khoảng tin cậy lấy mẫu lại theo người nói.
- Tín hiệu kém, căn chỉnh không chắc chắn, ngôn ngữ/cấp độ chưa hỗ trợ hoặc thiếu mô hình phải trả kết quả `unassessed` kèm hướng dẫn ghi lại; không suy đoán vị trí lưỡi thực tế từ micro.

## 5. Cổng liên kết kỳ thi bên ngoài và lưu trữ bằng chứng

- Mọi quy đổi sang thang điểm bên ngoài phải có báo cáo riêng xác định rõ cấu trúc đo, phiên bản đề, nhóm thử nghiệm có đồng thuận, điểm tham chiếu được xác minh độc lập, phân tích bất định/công bằng và chuyên gia thẩm định độc lập.
- Trước khi cổng này đạt yêu cầu, sản phẩm chỉ hiển thị mục tiêu kỳ thi người học chọn và bằng chứng kỹ năng nội bộ có ngày giờ; không phát sinh band điểm ước lượng bên ngoài hay cam kết cấp độ.
- Khi lưu bằng chứng đánh giá: lưu chủ sở hữu, ngôn ngữ/khóa/release, phiên bản lượt làm và nguồn đề, kỹ năng đo, cờ hỗ trợ (`assisted`), thời gian đánh giá, phiên bản rubric/model/policy và mã báo cáo hiệu chuẩn. Tách biệt bằng chứng chính thức và có hỗ trợ; thay đổi giáo trình không bao giờ xóa hay âm thầm chấm lại bằng chứng cũ.
