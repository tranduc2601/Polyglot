---
status: active
owner: design-ui
last_verified: 2026-12-19
---

# Quy chuẩn Giao diện (Design System) cho `apps/web`

Tài liệu này định nghĩa toàn bộ quy chuẩn giao diện, bố cục, chủ đề, đa ngôn ngữ và khả năng tiếp cận (accessibility) của ứng dụng frontend `apps/web` trong Polyglot Platform. Mọi thay đổi UI trước khi merge đều phải tuân thủ các quy tắc này.

## 1. Nguyên tắc Icon-First, Zero-Text-Bloat

Giao diện của Polyglot Platform hướng đến mật độ thông tin sạch, tập trung vào nội dung học và bài thi. Các nút điều khiển tiêu chuẩn không được nhồi chữ dài dòng làm vỡ bố cục.

- **Thư viện biểu tượng chuẩn**: Toàn bộ icon dùng chung đi qua component `<AppIcon />` tại `apps/web/src/app-icons.tsx`, xây dựng trên `@phosphor-icons/react` (`2.1.10`). Không chèn emoji trang trí hoặc SVG viết tay rải rác khi Phosphor đã có icon tương ứng.
- **Lược bỏ nhãn chữ thừa**: Các điều khiển phổ biến như chuyển đổi giao diện sáng/tối, chọn ngôn ngữ hệ thống, chuyển chế độ hiển thị, phát/tạm dừng âm thanh, đặt lại, xoay mô hình, chia sẻ và đóng hộp thoại chỉ hiển thị icon.
- **Giữ nguyên ngữ nghĩa hỗ trợ đọc màn hình**: Lược chữ hiển thị không có nghĩa là bỏ ngữ nghĩa. Mọi nút chỉ có icon bắt buộc phải có đồng thời thuộc tính `aria-label` và `title` được dịch đủ 3 ngôn ngữ (`vi`, `en`, `zh`). Icon SVG bên trong phải gắn `aria-hidden="true"`.

## 2. Tách biệt hai trục: PresentationMode và ThemeMode

Ứng dụng tách rời hoàn toàn chế độ trình diễn đồ họa với bảng màu sáng/tối để tránh xung đột CSS và giữ trải nghiệm ổn định trên máy cấu hình thấp.

| Trục cấu hình | Giá trị hỗ trợ | Tệp quản lý chính | Mục đích |
| :--- | :--- | :--- | :--- |
| `PresentationMode` | `basic`, `cinematic` | `presentation.ts`, `presentation-picker.tsx`, `cinematic.css` | Kiểm soát tải cảnh 3D Three.js và hiệu ứng chuyển cảnh nặng |
| `ThemeMode` | `light`, `dark`, `system` | `theme.ts`, `theme-picker.tsx`, `theme-preset-picker.tsx` | Kiểm soát bảng màu bề mặt, chữ và preset chủ đề |

- **Khởi tạo chống nháy màn hình (FOUC)**: Tệp `apps/web/public/theme-init.js` chạy sớm trước khi React mount để áp dụng thuộc tính theme ngay từ khung hình đầu tiên. Các xung đột độ ưu tiên CSS giữa preset và dark mode được xử lý tập trung trong `specificity-theme-repair.css`.
- **Quản lý vòng đời 3D trong Cinematic3D**: Khi người dùng bật `cinematic`, ứng dụng nạp lười cảnh 3D qua `deferred-scenes.tsx`, điều phối bằng `cinematic-runtime.ts` và `cinematic-scene.tsx`. Khi chuyển về `basic` hoặc unmount component, bắt buộc gọi `dispose-scene.ts` để giải phóng WebGL context, geometry, material và texture nhằm tránh rò rỉ bộ nhớ GPU. Chi tiết quyết định kiến trúc xem tại [docs/architecture/adr/0004-basic-vs-cinematic3d-threejs.md](../architecture/adr/0004-basic-vs-cinematic3d-threejs.md).

## 3. Hệ thống CSS, Bento Grid và chuẩn 320px Zero-Overflow

Kiến trúc CSS của `apps/web` chia theo lớp chức năng để dễ bảo trì và cô lập lỗi hiển thị:

- **Lớp nền và thẩm mỹ**: `style.css` định nghĩa token màu sắc, khoảng cách và kiểu chữ; `impeccable-polish.css` tinh chỉnh viền, bóng đổ và trạng thái hover/focus; `liquid-glass.ts` xử lý hiệu ứng kính mờ cho thanh dock và thẻ nổi.
- **Lớp bảo vệ bố cục**: `layout-repairs.css` và `physics-320px-hardening.css` khóa cứng nguyên tắc **0 pixel tràn ngang (zero horizontal overflow)** ngay cả trên màn hình hẹp `320px`. Các lưới thẻ dùng Bento Grid co giãn linh hoạt theo container thay vì chiều rộng cố định.
- **Lớp chuyên biệt theo màn hình**:
  - `exam-focus.css`: thu gọn thanh điều hướng, tắt yếu tố gây xao nhãng khi vào chế độ thi thử.
  - `learning-tools.css`: định dạng bảng từ vựng, thẻ SRS, khung luyện viết nét chữ và Mistake Clinic.
  - `media-controls.css` và `room-captions.css`: chuẩn hóa thanh phát âm thanh, phụ đề đồng bộ thời gian (MFA) và giao diện phòng học trực tuyến.
- **Cuộn mượt**: Hiệu ứng cuộn trang sử dụng Lenis (`1.3.27`) cấu hình trong `smooth-scroll.ts`, tự động tôn trọng tùy chọn giảm chuyển động của hệ điều hành (`prefers-reduced-motion`).

## 4. Đa ngôn ngữ giao diện (i18n) 3 ngôn ngữ `vi` / `en` / `zh`

Theo quyết định tách 3 trục ngôn ngữ độc lập (xem [docs/architecture/adr/0003-independent-language-axes.md](../architecture/adr/0003-independent-language-axes.md)), ngôn ngữ giao diện (`uiLocale`) chỉ điều khiển nhãn nút, điều hướng, thông báo hệ thống và `aria-label`, hoàn toàn độc lập với ngôn ngữ giải thích bài học và ngôn ngữ đích đang học.

- **Từ điển lõi**: `apps/web/src/i18n.ts` lưu các chuỗi hệ thống dùng chung cho 3 locale `vi`, `en`, `zh`.
- **Tách nhỏ theo miền nghiệp vụ**: Để tránh một tệp từ điển phình to khó rà soát, chuỗi văn bản của từng phân hệ nằm trong các tệp `*-copy.ts` riêng biệt:
  - Quản trị và chương trình học: `admin-curriculum-copy.ts`, `curriculum-copy.ts`, `unit-copy.ts`
  - Đánh giá, thi thử và phản hồi: `assessment-copy.ts`, `checkpoint-copy.ts`, `mock-exam-copy.ts`, `exam-feedback-copy.ts`
  - Người học, luyện tập và trợ lý: `learner-copy.ts`, `assistant-copy.ts`, `writing-copy.ts`, `recording-copy.ts`, `ranking-copy.ts`
- **Quy tắc bắt buộc khi thêm chuỗi mới**: Mọi khóa văn bản mới phải có đủ cả 3 bản dịch `vi`, `en`, `zh` ngay trong cùng commit. Không để chuỗi tiếng Anh cứng (hardcode) trong JSX và không dùng giá trị rỗng làm placeholder.

## 5. Khả năng tiếp cận (Accessibility) và Phím tắt

- **Hộp thoại chuẩn ngữ nghĩa**: Mọi cửa sổ nổi sử dụng `accessible-modal.tsx` kết hợp `dialog-light-dismiss.ts` để giữ focus trap bên trong hộp thoại, đóng bằng phím `Escape`, hỗ trợ click ra ngoài có kiểm soát và trả focus về nút kích hoạt sau khi đóng.
- **Điều hướng bàn phím**: Mọi thành phần tương tác phải truy cập được bằng `Tab` / `Shift+Tab`, có vòng sáng focus rõ ràng trên cả nền sáng và nền tối. Bảng tra cứu phím tắt hệ thống được hiển thị qua `shortcuts-modal.tsx`.
- **An toàn hiển thị nội dung**: Mọi nội dung Markdown từ trợ lý AI hoặc học liệu đều đi qua `safe-markdown.tsx` để lọc mã HTML nguy hiểm, đồng thời bao bọc bằng `error-boundary.tsx` nhằm tránh sập toàn trang khi một widget gặp lỗi dữ liệu.

## 6. Bảng tra cứu nhanh, Chế độ thi an toàn và PWA

- **Global Lookup (`Ctrl+K`)**: Thành phần `global-lookup-palette.tsx` cho phép người học tra nhanh từ vựng, bài học và điều hướng toàn hệ thống. Trong chế độ thi (`examMode`), bảng tra cứu này bị vô hiệu hóa hoàn toàn ở cấp runtime để đảm bảo công bằng bài thi.
- **Bảo vệ phòng thi**: `exam-devtools-guard.ts` ghi nhận và cảnh báo các hành vi rời tab hoặc mở công cụ kiểm tra khi thí sinh đang làm bài thi chuẩn hóa.
- **Hỗ trợ ngoại tuyến (PWA)**: `pwa-register.ts` đăng ký service worker tại `apps/web/public/sw.js` để lưu đệm tài nguyên tĩnh và phục vụ ổn định trên kết nối di động yếu.

## 7. Checklist kiểm duyệt UI trước khi merge PR

1. Mọi nút chỉ có icon đều dùng `<AppIcon />` hoặc `@phosphor-icons/react`, có đủ `aria-label`, `title` cho cả `vi`, `en`, `zh` và gắn `aria-hidden="true"` trên SVG.
2. Giao diện hiển thị sạch ở cả 2 chế độ `light` và `dark`, không vỡ chữ hay thiếu tương phản.
3. Chuyển qua lại giữa `basic` và `cinematic` không gây lỗi console và không để lại WebGL context treo.
4. Kiểm tra viewport `320px` xác nhận không xuất hiện thanh cuộn ngang.
5. Không sử dụng 4 mã màu hổ phách bị cấm (`#F59E0B`, `#D97706`, `#FBBF24`, `#FCD34D`) trong các tệp CSS hoặc module Pet (xem chi tiết tại [docs/design/3d-and-pet-assets.md](3d-and-pet-assets.md)).

## Tài liệu liên quan

- [Tài nguyên 3D, Pet & assets:sync](3d-and-pet-assets.md)
- [Spatial Direct UX](spatial-direct-ux.md)
- [Kiến trúc Web Frontend](../architecture/services/web.md)
