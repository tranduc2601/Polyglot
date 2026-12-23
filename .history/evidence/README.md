# Kho bằng chứng kiểm chứng lịch sử (`docs/evidence/`)

Thư mục này lưu trữ các tệp JSON bằng chứng (evidence snapshots) được xuất ra từ các đợt kiểm thử, đo hiệu năng, xác minh biên tập giáo trình, giám sát phòng thi và kiểm thử media trong quá trình hoàn thiện hệ thống.

## 1. Cấu trúc thư mục

| Nhóm tệp | Số lượng | Nội dung chính |
|---|---:|---|
| `checkpoint-*.json`, `placement-*.json` | 14 | Bằng chứng chạy thực tế luồng Checkpoint và Placement 4 kỹ năng (race condition, recovery, timing, UI). |
| `exam-*.json` | 10 | Bằng chứng phân hệ giám sát thi (`exam-observation`): adapter, retention, load probe, preflight, review. |
| `media-*.json` | 14 | Bằng chứng WebRTC Media: ICE/TURN, capture, consent, revoke, recorder, live device QA. |
| `curriculum-*.json`, `qwen-*.json`, `authored-*.json`, `lesson-*.json` | 10 | Bằng chứng biên tập giáo trình, ranh giới audio/writing và độ phủ nhãn nguồn bài học. |
| `tutor-*.json`, `assistant-*.json`, `pronunciation-*.json`, `saved-speaking-*.json`, `production-*.json` | 11 | Bằng chứng AI Tutor, phụ đề phòng học (caption), chấm phát âm và chính sách AI production. |
| `follow-up-*.json`, `goal-*.json`, `p09-*.json`, `p10-*.json`, `learner-*.json`, `course-*.json`, `choice-*.json`, `browser-*.json`, `calibration-*.json`, `excellence-*.json`, `manual-*.json`, `owned-*.json`, `postboot-*.json` | 20 | Bằng chứng kiểm thử tổng hợp, hồi quy giao diện và phục hồi tiến trình. |
| `v5a-evidence/` | 6 | Bộ bằng chứng chốt mốc phát hành v5a. |
| `v5b-evidence/` | 2 | Bộ bằng chứng chốt mốc phát hành v5b. |

## 2. Chính sách đóng băng, lưu giữ và dọn dẹp

- **Đóng băng (Freeze):** Toàn bộ tệp trong `docs/evidence/` là bản ghi bất biến tại thời điểm kiểm thử; không sửa tay các con số bằng chứng cũ.
- **Tách biệt với fixture test tự động:** Các tệp JSON mà unit test hoặc E2E test đọc trực tiếp nằm tại `tests/fixtures/` (không đặt tại `docs/` hay `docs/evidence/`).
- **Lưu giữ & dọn dẹp (Retention & Pruning):** Giữ nguyên trong kho Git cho đến khi có bản chụp kiểm chứng chính thức của phiên bản lớn kế tiếp; trước khi dọn các bằng chứng cũ hơn 12 tháng, tạo tag Git (`evidence-archive-YYYY-MM`) để bảo toàn lịch sử kiểm toán.
- **Phạm vi `npm run docs:check`:** Script kiểm tra tự động bỏ qua kiểm tra tệp mồ côi bên trong `docs/evidence/` và không yêu cầu liên kết từng tệp JSON bằng chứng vào [docs/README.md](../README.md).
