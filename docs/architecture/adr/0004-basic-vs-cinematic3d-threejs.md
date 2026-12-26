---
status: active
owner: architecture
last_verified: 2026-12-19
---

# ADR-0004: Tách chế độ trình bày Basic (CSS) và Cinematic3D (Three.js) khỏi Light/Dark Theme

- Trạng thái: Đang áp dụng
- Phạm vi: `apps/web`, `apps/identity` (tùy chọn người dùng `PresentationMode` và `ThemeMode`)

## Bối cảnh

Ứng dụng hướng tới cả hai nhóm thiết bị: máy tính/điện thoại cấu hình cao muốn trải nghiệm không gian 3D tương tác (Pet 3D, hiệu ứng chuyển cảnh mượt với Three.js và Lenis) và thiết bị cũ, máy văn phòng hoặc người dùng thích giao diện tối giản, tải tức thì không tốn GPU. Ngoài ra, người dùng chọn chế độ tối (Dark) không đồng nghĩa với việc họ muốn bật hay tắt 3D.

## Quyết định

Tách thành hai cài đặt độc lập được lưu theo hồ sơ tài khoản (`apps/identity`):
1. `PresentationMode`: `basic` (CSS thuần, không khởi tạo WebGL/Three.js, ưu tiên tốc độ và tiết kiệm pin) hoặc `cinematic3d` (Three.js + cảnh 3D tương tác).
2. `ThemeMode`: `light`, `dark` hoặc `system`, kết hợp các theme presets màu sắc.

Mọi tính năng học tập lõi (làm bài, viết tay, luyện nói, thi thử, tra cứu `Ctrl+K`) phải hoạt động đầy đủ 100% ở cả chế độ `basic` lẫn `cinematic3d`.

## Hệ quả

Tích cực:
- Đảm bảo khả năng tiếp cận (accessibility) và hiệu năng ổn định trên thiết bị yếu hoặc trình duyệt tắt tăng tốc phần cứng WebGL.
- Tách bạch lớp trang trí 3D khỏi logic nghiệp vụ học tập, giúp kiểm thử E2E ổn định và dễ cô lập lỗi đồ họa.

Đánh đổi:
- Phải duy trì kiểm thử giao diện cho cả hai chế độ (`test-cinematic-suite-v3.mjs` và các bài kiểm tra layout cơ bản ở màn hình 320px/375px).
- Cần quản lý lazy-loading cẩn thận để gói Three.js không làm phình kích thước tải đầu ở chế độ `basic`.

## Phương án đã loại

- Bắt buộc Three.js cho mọi người dùng: gây giật lag, hao pin trên điện thoại tầm trung và hỏng giao diện khi môi trường không hỗ trợ WebGL.
- Gộp `cinematic3d` như một theme màu ngang hàng với `light`/`dark`: làm mất khả năng dùng giao diện sáng với 3D hoặc giao diện tối ở chế độ Basic.
