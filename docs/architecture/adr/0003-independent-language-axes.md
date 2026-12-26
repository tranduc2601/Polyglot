---
status: active
owner: architecture
last_verified: 2026-12-19
---

# ADR-0003: Tách độc lập 3 trục ngôn ngữ (UI Locale, Explanation Locale, Course Language)

- Trạng thái: Đang áp dụng
- Phạm vi: `apps/web`, `apps/learning`, `apps/tutor`, `packages/contracts`

## Bối cảnh

Người học ngoại ngữ hiếm khi khớp 1:1 giữa ngôn ngữ giao diện ứng dụng, ngôn ngữ giải thích ngữ pháp và ngôn ngữ đang học. Ví dụ: người dùng Việt Nam muốn dùng giao diện tiếng Anh (`uiLocale = en`), xem giải thích ngữ pháp bằng tiếng Việt (`explanationLocale = vi`) khi đang học khóa tiếng Trung (`courseLanguage = zh`), hoặc học tiếng Anh với giải thích song ngữ Anh/Việt.

## Quyết định

Coi 3 trục ngôn ngữ là 3 trạng thái độc lập trong toàn bộ hợp đồng dữ liệu và giao diện:
1. `uiLocale` (`vi` | `en` | `zh`): điều khiển nhãn giao diện, thông báo lỗi, `aria-label`, `title` và điều hướng.
2. `explanationLocale` (`vi` | `en` | `zh`): điều khiển ngôn ngữ giải thích ngữ pháp, gợi ý sửa lỗi và ngôn ngữ phản hồi của AI Tutor (`tutorInstructions(locale)`).
3. `courseLanguage` (`en` | `zh` và các khóa tương ứng): điều khiển nội dung bài học, ngân hàng đề, giọng đọc vùng (US/UK/AU, Đại Lục/Đài Loan) và công cụ nhập liệu (Pinyin/Hanzi).

Không suy diễn ngầm một trục từ trục khác khi người dùng đã chọn rõ ràng.

## Hệ quả

Tích cực:
- Hỗ trợ đúng nhu cầu học đa ngữ thực tế (đặc biệt học tiếng Trung qua tiếng Việt hoặc tiếng Anh).
- Tách sạch trách nhiệm dịch thuật: bản dịch UI không bị trộn lẫn với nội dung học liệu và prompt AI Tutor.

Đánh đổi:
- Mọi endpoint học tập, placement và AI Tutor đều phải nhận và kiểm tra đúng tham số locale tương ứng thay vì đọc một biến `lang` duy nhất.
- Ma trận kiểm thử E2E phải kiểm tra tổ hợp đa ngữ cho các luồng quan trọng (`vi`, `en`, `zh`).

## Phương án đã loại

- Một biến `language` duy nhất dùng chung cho cả UI và giải thích: buộc người học tiếng Trung dùng giao diện tiếng Anh phải đọc giải thích bằng tiếng Anh, làm giảm hiệu quả tự học.
