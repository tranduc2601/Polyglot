---
status: active
owner: backend-learning
last_verified: 2026-12-19
---

# Kiến trúc Giáo trình & Độ phủ Cấp độ (EN / ZH)

Tài liệu này mô tả cấu trúc giáo trình chính thức đang hoạt động trong `apps/learning/curriculum/`, phạm vi cấp độ CEFR/HSK, vòng đời xuất bản và các cổng kiểm định tự động.

## 1. Ma trận Cấp độ & Mã nguồn

Hệ thống giáo trình gồm **15 cấp độ lõi** (6 cấp độ tiếng Anh theo CEFR và 9 cấp độ tiếng Trung theo HSK 3.0) cùng **3 khóa khởi đầu A0/Survival** (`en-a0-survival.ts`, `vi-a0-survival.ts`, `zh-hsk0-survival.ts`, mở rộng tiếng Việt `vi` và nền tảng cho người mới bắt đầu), mỗi khóa học lõi gồm **10 bài học (units)** được biên soạn trực tiếp dưới dạng TypeScript modules có kiểm kiểu nghiêm ngặt (tổng `31` tệp `.ts` + thư mục `expansion/` trong `apps/learning/curriculum/`):

| Ngôn ngữ | Nhóm trình độ | Cấp độ | Mã nguồn (`apps/learning/curriculum/`) | Khung năng lực |
|---|---|---|---|---|
| Tiếng Anh (`en`) | Survival & Foundation | A0, A1, A2 | `en-a0-survival.ts`, `en-a1.ts`, `en-a2.ts` | Survival A0 & CEFR A1–A2 |
| Tiếng Anh (`en`) | Intermediate | B1, B2 | `en-b1.ts`, `en-b2.ts` | CEFR B1–B2 |
| Tiếng Anh (`en`) | Advanced & Mastery | C1, C2 | `en-c1.ts`, `en-c2.ts` | CEFR C1–C2 |
| Tiếng Việt (`vi`) | Survival | A0 | `vi-a0-survival.ts` | Survival A0 (khởi đầu) |
| Tiếng Trung (`zh`) | Survival & Foundation | HSK 0, Level 1, 2, 3 | `zh-hsk0-survival.ts`, `zh-1.ts`, `zh-2.ts`, `zh-3.ts` | Survival & HSK 3.0 Band 1–3 |
| Tiếng Trung (`zh`) | Intermediate | Level 4, 5 | `zh-4.ts`, `zh-5.ts` | HSK 3.0 Band 4–5 |
| Tiếng Trung (`zh`) | Advanced | Level 6, 7, 8, 9 | `zh-6.ts`, `zh-7.ts`, `zh-8.ts`, `zh-9.ts` | HSK 3.0 Band 6–9 |

## 2. Cấu trúc Bài học & Phiên bản (Renditions)

- **Metadata & Đa ngôn ngữ giao diện:** Tiêu đề, giải thích ngữ pháp, đề bài viết/nói và rubric chấm điểm được bản địa hóa đủ 3 ngôn ngữ giao diện (`vi`, `en`, `zh`) mà không làm thay đổi ngôn ngữ mục tiêu của khóa học.
- **Đa phiên bản đọc (Renditions):** Mỗi bài học cung cấp nội dung đọc hiểu chuẩn kèm ngữ âm (Pinyin/IPA), danh sách từ vựng mục tiêu, câu hỏi đọc hiểu trắc nghiệm và bài tập sản xuất (writing/speaking) có bài mẫu và rubric rõ ràng.
- **Provenance & Xuất bản:** Toàn bộ giáo trình được nạp vào PostgreSQL (`courses`, `lessons`, `lesson_revisions`, `curriculum_releases`) thông qua `apps/learning/curriculum/seed-revisions.ts`, `apps/learning/curriculum/provenance.ts` và cơ chế phát hành phiên bản tại `apps/learning/curriculum-publication.ts`.

## 3. Cổng Kiểm định Giáo trình (Verification Gates)

Mọi thay đổi nội dung trong `apps/learning/curriculum/` phải vượt qua bộ kiểm định tự động trong `tests/` trước khi phát hành:

1. **Độ phủ cấu trúc & ngôn ngữ:** Đủ 10 units/khóa lõi, đủ khóa bản địa hóa VI/EN/ZH, không rò rỉ ngôn ngữ chéo trong rubric/giải thích, độ dài bài đọc và bài mẫu nằm trong ngưỡng mục tiêu theo từng cấp độ.
2. **Đáp án & Trắc nghiệm:** Không trùng lặp đáp án, phân bố vị trí đáp án đúng cân bằng, không rò rỉ khóa đáp án trong payload thi.
3. **Đồng bộ Tài sản Media & Nét chữ:** Audio đọc hiểu/từ vựng khớp `apps/web/public/audio/manifest.json` (và `audio-compressed-manifest.json`), dữ liệu Pinyin khớp `data/pinyin/` & `apps/web/public/pinyin/`, và nét chữ Hán khớp `apps/web/public/strokes/v2.0.1/` (xem [Quy trình biên dịch Nội dung & Media](../features/learning/content-pipeline.md)).

## Tài liệu liên quan

- [Quy trình biên dịch Nội dung & Media](../features/learning/content-pipeline.md)
- [Kiến trúc Learning Service](../architecture/services/learning.md)
- [Hợp đồng Dữ liệu Tĩnh & Object Storage](../architecture/data/object-storage-and-static-contracts.md)
