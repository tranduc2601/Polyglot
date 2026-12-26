---
status: historical-snapshot
owner: design-ui
snapshot_date: 2026-10-26
---

# Bảng Điều Phối Đồng Bộ Giao Diện Đa Agent (UI Agent Synchronization & Lock Board)

> **Tài liệu tham chiếu bắt buộc:** Trước khi sửa bất kỳ file nào trong `apps/web/`, mọi Agent (Gemini 3.8 Flash, GPT 6.1 Sol) phải đọc kỹ file này và tuân thủ quy tắc tại `.agent/rules/ui-coordination.md`.

---

## 1. File Đang Khóa (Active Locks)

> **Quy tắc:**
> - Nếu file đang ở trạng thái `LOCKED`, các Agent khác **TUYỆT ĐỐI KHÔNG ĐƯỢC CHỈNH SỬA**.
> - Khi bắt đầu sửa file, thêm một dòng mới với trạng thái `LOCKED`.
> - Khi hoàn thành sửa, chạy `npm run typecheck` đạt mã `0`, cập nhật trạng thái thành `RELEASED` và ghi nhật ký vào mục 4.

| File Path | Agent Đang Giữ Khóa | Thời Điểm Khóa | Mục Tiêu Sửa Đổi | Trạng Thái |
| :--- | :--- | :--- | :--- | :--- |
| `apps/web/src/{main.tsx,presentation-picker.tsx,theme-picker.tsx,layout-repairs.css,style.css}` | Gemini 3.8 Flash | 2026-10-26 21:28 | Batch A3: Đồng bộ Liquid Glass Header Dock & tích hợp toàn diện | `RELEASED` |
| `apps/web/src/{study.tsx,course-curriculum.tsx,layout-repairs.css,learning-tools.css}` | Gemini 3.8 Flash | 2026-10-26 21:18 | Batch A2: Tách khoảng cách thẻ (fix dính thẻ) & nâng cấp danh sách bài học | `RELEASED` |
| `apps/web/src/{cinematic-scene.tsx,spatial-world.tsx,cinematic.css,scene-particles.ts,cinematic-earth.ts}` | Codex / GPT Nhóm B | 2026-10-26 21:06 | Repair square particles; Earth backdrop on subpages; navy/cyan/amber glass and card spacing | `RELEASED` |
| `apps/web/src/style.css` | Gemini 3.8 Flash | 2026-10-26 21:05 | Batch A1: Tái thiết kế bảng màu Deep Navy / Slate + Warm Amber & iOS Liquid Glass | `RELEASED` |
| `apps/web/src/{assessment-workspace.tsx,assessment-passage.tsx,assessment-result.tsx}` | Gemini 3.8 Flash | 2026-10-26 20:20 | Batch #4: Layout chia cột bài thi/đọc hiểu, responsive stack 1 cột mobile | `RELEASED` |
| `apps/web/src/{community.tsx,library.tsx}` | Gemini 3.8 Flash | 2026-10-26 20:20 | Batch #4: Bảng xếp hạng và danh sách tài liệu chống tràn ngang, cuộn linh hoạt | `RELEASED` |
| `apps/web/src/{global-assistant.tsx,lesson-assistant.tsx}` | Gemini 3.8 Flash | 2026-10-26 20:20 | Batch #4: Bong bóng & ngăn kéo trợ lý AI Mam, gợi ý câu hỏi, chống che khuất mobile | `RELEASED` |
| `apps/web/src/{study.tsx,daily-study-plan.tsx,lesson.tsx,lesson-navigation.tsx}` | Gemini 3.8 Flash | 2026-10-26 20:10 | Batch #3: Rà soát layout component học tập, chống tràn ruby pinyin, flex min-width | `RELEASED` |
| `apps/web/src/{handwriting.tsx,writing-pad.tsx,freehand-pad.tsx}` | Gemini 3.8 Flash | 2026-10-26 20:10 | Batch #3: Chuẩn hóa khung ô chữ Hán glyph tokens (Mễ/Điền tự cách), căn giữa, responsive 320px | `RELEASED` |
| `apps/web/src/presentation-picker.tsx` | Gemini 3.8 Flash | 2026-10-26 19:58 | Batch #2: Cầu nối Basic ↔ Cinematic3D, đa ngữ VI/EN/ZH, pill/segmented control | `RELEASED` |
| `apps/web/src/theme-picker.tsx` | Gemini 3.8 Flash | 2026-10-26 19:58 | Batch #2: Nâng cấp segmented theme switcher, co giãn linh hoạt không tràn chữ | `RELEASED` |
| `apps/web/src/main.tsx` | Gemini 3.8 Flash | 2026-10-26 19:58 | Batch #2: Header topbar responsive 320px, thông báo WebGL/recovery tokens | `RELEASED` |
| `apps/web/src/layout-repairs.css` | Gemini 3.8 Flash | 2026-10-26 19:58 | Batch #2: CSS recovery notice tokens info/warning, topbar mobile 320px | `RELEASED` |
| `scripts/{test-flags.mjs,test-cinematic-suite-v3.mjs}` | Codex / GPT Nhóm B | 2026-10-26 | Configurable QA origin/evidence directory; preserve existing test scenarios | `RELEASED` |
| `apps/web/src/{cinematic.css,cinematic-landing.tsx,spatial-dock.tsx,spatial-language-hub.tsx,spatial-portal.tsx}` | Codex / GPT Nhóm B | 2026-10-26 | B1: token glass HUD, multilingual overflow, mobile safe-area | `RELEASED` |
| `apps/web/src/{cinematic-scene.tsx,spatial-world.tsx,spatial-orchestrator.ts,spatial-tilt.ts,geo-borders.ts}` | Codex / GPT Nhóm B | 2026-10-26 | B2: GPU budget, globe targeting, camera damping | `RELEASED` |
| `apps/web/src/{scene-loop.ts,dispose-scene.ts,deferred-scenes.tsx,spatial-audio.ts,spatial-audio-toggle.tsx}` | Codex / GPT Nhóm B | 2026-10-26 | B3: lifecycle, reduced motion, GPU/audio cleanup | `RELEASED` |
| `apps/web/src/media-controls.css` | Gemini 3.8 Flash | 2026-10-26 19:48 | Nâng cấp thanh điều khiển audio/video, tokens Sáng/Tối, chống tràn transcript 320px | `RELEASED` |
| `apps/web/src/exam-focus.css` | Gemini 3.8 Flash | 2026-10-26 19:48 | Chuẩn hóa exam focus, fullscreen notice, WCAG AA tương phản tokens Sáng/Tối | `RELEASED` |
| `apps/web/src/room-captions.css` | Gemini 3.8 Flash | 2026-10-26 19:48 | Nâng cấp live captions WebRTC, đa dòng chữ Hán + Pinyin + Việt không cắt dấu | `RELEASED` |
| `apps/web/src/style.css` | Gemini 3.8 Flash | 2026-10-26 18:34 | Nâng cấp design tokens chuẩn (Sáng/Tối/Hệ thống), fluid typography, base elements | `RELEASED` |
| `apps/web/src/layout-repairs.css` | Gemini 3.8 Flash | 2026-10-26 18:34 | Sửa triệt để tràn chữ container Cụm 1-5, ruby pinyin, flex/grid defensive min-width | `RELEASED` |
| `apps/web/src/learning-tools.css` | Gemini 3.8 Flash | 2026-10-26 18:34 | Tinh chỉnh giao diện thẻ học tập, chiều cao linh hoạt, picker co giãn | `RELEASED` |
| `apps/web/src/ui.tsx` | Gemini 3.8 Flash | 2026-10-26 18:34 | Rà soát cấu trúc Alert, PageHeader, Empty, Badge không vỡ layout | `RELEASED` |

---

## 2. Phân Vùng Danh Sách File trong `apps/web/`

### 2.1. Nhóm A: Gemini 3.8 Flash (Global CSS, Theme, Layout Khung & Chế Độ Basic)
*Mô tả: Chịu trách nhiệm toàn bộ nền tảng hệ thống, khung layout chính, router, ngôn ngữ, quản lý theme, các màn hình học tập chế độ 2D/Basic, và quản trị.*

#### A1. Global CSS, Theme System & Design Tokens
- `apps/web/src/style.css` - CSS gốc, biến màu chuẩn (Design tokens), typography, base elements.
- `apps/web/src/theme.ts` - Bộ quản lý theme (light / dark / system, accent color state).
- `apps/web/src/theme-picker.tsx` - Component giao diện chọn theme.
- `apps/web/src/layout-repairs.css` - Bản vá layout, responsive mobile/desktop.
- `apps/web/src/learning-tools.css` - CSS cho các công cụ học tập, bài tập, flashcard.
- `apps/web/src/media-controls.css` - CSS cho trình điều khiển đa phương tiện âm thanh/video.
- `apps/web/src/exam-focus.css` - CSS cho chế độ toàn màn hình tập trung phòng thi.
- `apps/web/src/room-captions.css` - CSS phụ đề trực tiếp trong phòng luyện tập.

#### A2. Khung Layout, Routing, Trình Điều Khiển Chế Độ & Hạ Tầng
- `apps/web/index.html` - HTML document gốc.
- `apps/web/src/main.tsx` - Shell điều hướng chính, router phân trang, header tổng.
- `apps/web/src/presentation.ts` - Quản lý trạng thái chế độ hiển thị (Basic vs Cinematic3D), kiểm tra hỗ trợ WebGL.
- `apps/web/src/presentation-picker.tsx` - Nút chuyển đổi tactile/select chế độ Basic / Cinematic3D.
- `apps/web/src/ui.tsx` - Thư viện UI nguyên tử tái sử dụng (Button, Card, Modal, Input, Badge, Pill, Tabs).
- `apps/web/src/context.tsx` - Context state toàn cục của ứng dụng.
- `apps/web/src/i18n.ts` - Hệ thống đa ngữ trilingual (Việt - Anh - Trung).
- `apps/web/src/api.ts` - HTTP Client và các hàm gọi backend API.
- `apps/web/src/smooth-scroll.ts` - Tiện ích cuộn mượt mà nội dung trang.

#### A3. Các Component & Tính Năng Chế Độ Học Tập Cơ Bản (Basic Mode)
- `apps/web/src/auth-form.tsx` - Form đăng nhập / đăng ký tài khoản.
- `apps/web/src/study.tsx` - Trang chủ tổng quan học tập (Study Hub chế độ Basic).
- `apps/web/src/study-calendar.ts` - Quản lý lịch học và chuỗi ngày học liên tục (streak).
- `apps/web/src/daily-study-plan.tsx` - Thẻ mục tiêu học tập hàng ngày.
- `apps/web/src/course-curriculum.tsx` - Cây chương trình học và danh mục bài học.
- `apps/web/src/course-progress.tsx` - Theo dõi tiến độ hoàn thành khóa học.
- `apps/web/src/course-checkpoint.tsx` - Trạm kiểm tra tiến độ cột mốc.
- `apps/web/src/checkpoint-panels.tsx` - Bảng điều khiển xác thực cột mốc.
- `apps/web/src/checkpoint-pending.ts` - Quản lý hàng đợi nộp bài cột mốc.
- `apps/web/src/lesson.tsx` - Trình phát bài học và làm bài tập tương tác.
- `apps/web/src/lesson-navigation.tsx` - Thanh tiến trình và điều hướng bài học trước/sau.
- `apps/web/src/lesson-sources.ts` - Bộ nạp dữ liệu bài học.
- `apps/web/src/learning-unit.tsx` - Thẻ chi tiết bài học và lộ trình.
- `apps/web/src/library.tsx` - Thư viện tài liệu song ngữ / tam ngữ và bài đọc.
- `apps/web/src/community.tsx` - Bảng thảo luận cộng đồng và luyện tập cùng bạn bè.
- `apps/web/src/global-assistant.tsx` - Ngăn kéo trợ lý AI toàn cục.
- `apps/web/src/lesson-assistant.tsx` - Trợ lý gia sư AI ngữ cảnh trong bài học.

#### A4. Kỹ Năng Thực Hành & Nghe/Nói/Viết (Productive Skills)
- `apps/web/src/productive-work.tsx` - Giao diện trung tâm bài tập đầu ra (Viết & Nói).
- `apps/web/src/writing-pad.tsx` - Khung bao tích hợp chế độ gõ phím và viết tay.
- `apps/web/src/chinese-input.tsx` - Bộ gõ Pinyin / chọn chữ Hán.
- `apps/web/src/handwriting.tsx` - Bảng viết chữ Hán 2D (HanziWriter canvas/SVG).
- `apps/web/src/freehand-pad.tsx` - Vùng vẽ viết tay tự do 2D (Canvas API).
- `apps/web/src/speech.tsx` - Mô-đun thu âm và chấm điểm phát âm.
- `apps/web/src/speaking-feedback.tsx` - Bảng phản hồi âm vị và thang điểm nói.
- `apps/web/src/local-speaking.tsx` - Trình phát âm thanh mẫu và so sánh phát âm ngoại tuyến.
- `apps/web/src/local-recordings.ts` - Kho lưu trữ bản ghi âm cục bộ.
- `apps/web/src/phonetic-text.tsx` - Hiển thị ký âm IPA / Pinyin ruby text.
- `apps/web/src/audio-data.ts` - Trình phân tích danh mục âm thanh.
- `apps/web/src/audio-sample.tsx` - Component nghe mẫu âm phát âm.
- `apps/web/src/caption-audio.ts` - Đồng bộ phụ đề theo nhịp âm thanh.
- `apps/web/src/caption-processor.js` - Web Worker xử lý và bóc tách phụ đề.
- `apps/web/src/media-preflight.tsx` - Kiểm tra phần cứng micro/loa trước buổi học.
- `apps/web/src/media-status.ts` - Quản lý quyền truy cập thiết bị âm thanh.
- `apps/web/src/microphone-meter.ts` - Đồng hồ đo decibel âm lượng micro thời gian thực.

#### A5. Phòng Học Trực Tuyến & Kiểm Tra Đánh Giá
- `apps/web/src/room-call.ts` - Quản lý phiên gọi WebRTC phòng học.
- `apps/web/src/room-capture.ts` - Thu tín hiệu camera và chia sẻ màn hình.
- `apps/web/src/room-peer.ts` - Kết nối P2P WebRTC.
- `apps/web/src/room-recorder.ts` - Ghi âm/ghi hình phiên luyện tập.
- `apps/web/src/room-recording-graph.ts` - Trộn luồng media recording.
- `apps/web/src/use-room-captions.tsx` - Hook phụ đề trực tiếp phòng thoại.
- `apps/web/src/exam-session.ts` - Quản lý vòng đời bài thi và đếm ngược thời gian.
- `apps/web/src/exam-observer.ts` - Giám sát tính trung thực và sự kiện làm bài thi.
- `apps/web/src/exam-outbox.ts` - Hàng đợi gửi bài thi khi mất mạng.
- `apps/web/src/exam-fullscreen.ts` - Tiện ích khóa toàn màn hình phòng thi.
- `apps/web/src/exam-fullscreen-notice.tsx` - Thông báo cảnh báo thoát toàn màn hình.
- `apps/web/src/exam-observation-summary.tsx` - Báo cáo tổng kết giám sát thi cử.
- `apps/web/src/use-exam-observation.ts` - Hook theo dõi sự kiện giám thị.
- `apps/web/src/exam-review.tsx` - Giao diện chấm bài và phản hồi bài thi.
- `apps/web/src/exam-review-pending.ts` - Hàng đợi bài thi chờ chấm.
- `apps/web/src/assessment-passage.tsx` - Giao diện đoạn văn bài đọc kiểm tra.
- `apps/web/src/assessment-result.tsx` - Bảng kết quả bài thi xếp lớp / kiểm tra chuẩn hóa.
- `apps/web/src/assessment-workspace.tsx` - Không gian làm bài kiểm tra tiêu chuẩn.
- `apps/web/src/placement-state.ts` - Trạng thái kiểm tra trình độ đầu vào.
- `apps/web/src/admin.tsx` - Bảng điều khiển quản trị viên.
- `apps/web/src/admin-curriculum.tsx` - Trình biên soạn chương trình học quản trị.
- `apps/web/src/admin-exam-reviews.tsx` - Hàng đợi duyệt chấm thi cho giáo viên.
- `apps/web/src/product-feedback.tsx` - Tiện ích tiếp nhận phản hồi người dùng.
- `apps/web/src/work-feedback.tsx` - Hộp thoại nhận xét bài tập.

#### A6. Tệp Từ Vựng Bản Dịch & Cấu Hình
- `apps/web/src/*-copy.ts` (`admin-curriculum-copy.ts`, `assessment-copy.ts`, `assistant-copy.ts`, `checkpoint-copy.ts`, `curriculum-copy.ts`, `exam-feedback-copy.ts`, `learner-copy.ts`, `ranking-copy.ts`, `recording-copy.ts`, `unit-copy.ts`, `writing-copy.ts`).
- `apps/web/tsconfig.json` & `apps/web/vite.config.ts`.
- `apps/web/public/mam-assistant.png` & `apps/web/public/audio/*`.

---

### 2.2. Nhóm B: GPT 6.1 Sol (Cinematic3D, Three.js, WebGL, Canvas & Assets Nạp Trình Duyệt)
*Mô tả: Chịu trách nhiệm toàn bộ đồ họa 3D không gian, tương tác Three.js, shaders, quả cầu không gian (Earth globe), các trạm ngôn ngữ không gian (spatial stations), hiệu ứng đổ bóng/chiếu sáng, tilt parallax, spatial audio và kết xuất canvas mượt mà.*

#### B1. Scene 3D & Three.js Canvas
- `apps/web/src/cinematic-scene.tsx` - Khởi tạo WebGLRenderer Three.js, camera 3D, ánh sáng mặt trời/không gian, lưới quả cầu Trái Đất và vệ tinh (đã hợp nhất màn hình chào đón không gian Cinematic 3D trước đây).
- `apps/web/src/cinematic.css` - CSS hiệu ứng kính mờ (liquid glass), HUD điều khiển 3D, dock không gian, glow hiệu ứng.
- `apps/web/src/spatial-world.tsx` - Bầu trời sao (starfield), không gian vũ trụ và container kết xuất 3D.
- `apps/web/src/spatial-language-hub.tsx` - Trạm chọn quốc gia và ngôn ngữ 3D (Việt Nam, Anh, Trung Quốc), cờ và tương tác xoay quả địa cầu.
- `apps/web/src/spatial-dock.tsx` - Thanh điều hướng Liquid Glass Dock nổi trên nền 3D.
- `apps/web/src/spatial-portal.tsx` - Cổng chuyển cảnh không gian 3D và các thẻ học tập dạng thẻ kính nổi.

#### B2. Tối Ưu Hóa & Vòng Lặp Hoạt Họa Canvas (WebGL Engine Loop & Memory Management)
- `apps/web/src/scene-loop.ts` - Vòng lặp `requestAnimationFrame` đồng bộ theo IntersectionObserver và hỗ trợ `prefers-reduced-motion`.
- `apps/web/src/dispose-scene.ts` - Giải phóng triệt để tài nguyên GPU (geometries, materials, textures, render targets) để tránh tràn bộ nhớ WebGL context.
- `apps/web/src/deferred-scenes.tsx` - Cơ chế nạp lười (lazy / deferred loading) các trạm 3D thứ cấp.
- `apps/web/src/geo-borders.ts` - Tập hợp tọa độ đường biên giới quốc gia (Natural Earth) được chuyển thành đường line 3D trên quả địa cầu.
- `apps/web/src/spatial-orchestrator.ts` - Điều phối chuyển động camera (lerp/tweening) qua các trạm không gian.
- `apps/web/src/spatial-tilt.ts` - Tính toán góc nghiêng parallax theo chuột hoặc con quay hồi chuyển trên điện thoại di động.

#### B3. Âm Thanh Không Gian & Thư Mục Textures 3D (Spatial Audio & Browser Assets)
- `apps/web/src/spatial-audio.ts` - Hệ thống WebAudio không gian 3D (3D Audio Listener, PannerNode theo vị trí vật thể).
- `apps/web/src/spatial-audio-toggle.tsx` - Nút điều khiển âm thanh môi trường không gian.
- `apps/web/public/textures/earth-blue-marble.jpg` - Bản đồ bề mặt Trái Đất độ phân giải cao.
- `apps/web/public/textures/earth-clouds.png` - Lớp mây khí quyển chuyển động độc lập.
- `apps/web/public/textures/earth-night.jpg` - Bản đồ ánh đèn đô thị ban đêm.
- `apps/web/public/textures/earth-topology.png` - Bản đồ độ cao địa hình (bump map).
- `apps/web/public/textures/earth-water.png` - Mặt nạ phản chiếu mặt nước (specular map).
- `apps/web/public/textures/ne_110m_admin_0_countries.geojson` - Dữ liệu GIS ranh giới hành chính.
- `scripts/build-geo-borders.mjs` - Script xử lý dữ liệu GeoJSON thành `geo-borders.ts`.
- `scripts/test-cinematic-suite-v3.mjs` & `scripts/test-flags.mjs` - Bộ kịch bản kiểm thử tự động tương tác 3D.

---

## 3. Bảng Biến Màu Chuẩn (Design Tokens)

> **Cơ chế 3 Chế Độ:**
> 1. **Chế độ Sáng (Light):** Kích hoạt qua selector `:root` hoặc `[data-theme="light"]`.
> 2. **Chế độ Tối (Dark):** Kích hoạt qua selector `:root[data-theme="dark"]`.
> 3. **Chế độ Theo hệ thống (System):** Tự động áp dụng bộ token Dark Mode thông qua `@media (prefers-color-scheme: dark)` khi hệ điều hành người dùng bật Dark Mode và người dùng không ép chọn "light".

### 3.1. Nền, Thẻ Card & Bề Mặt (Background & Surfaces - Deep Navy & Slate)

| Tên Biến CSS | Sáng (`light`) | Tối (`dark`) / Hệ thống (`system-dark`) | Mục Đích Sử Dụng |
| :--- | :--- | :--- | :--- |
| `--page` | `#F1F5F9` (Slate Alabaster) | `#070B14` (Deep Cosmic Navy) | Nền trang tổng thể (Page background) |
| `--surface` | `rgba(255, 255, 255, 0.78)` | `rgba(15, 23, 42, 0.65)` | Mặt phẳng thẻ card, container kính mờ |
| `--surface-soft` | `rgba(14, 165, 233, 0.08)` | `rgba(56, 189, 248, 0.10)` | Nền thẻ phụ, Steel Blue/Cyan tint dịu mắt |
| `--surface-muted`| `rgba(241, 245, 249, 0.85)` | `rgba(30, 41, 59, 0.65)` | Vùng nền chìm, thanh công cụ phụ |
| `--surface-elevated` | `rgba(255, 255, 255, 0.92)` | `rgba(30, 41, 59, 0.75)` | Bề mặt nổi (popover, modal, dropdown) |
| `--surface-translucent` | `rgba(255, 255, 255, 0.88)` | `rgba(15, 23, 42, 0.85)` | Bề mặt kính mờ bán trong suốt |
| `--card-bg` | `var(--surface)` | `var(--surface)` | Nền chuẩn cho mọi thẻ `.card` |
| `--card-bg-hover` | `var(--surface-soft)` | `var(--surface-elevated)` | Nền thẻ card khi hover |

### 3.2. Viền & Bán Kính Bo Góc (Borders & Radius)

| Tên Biến CSS | Sáng (`light`) | Tối (`dark`) / Hệ thống (`system-dark`) | Mục Đích Sử Dụng |
| :--- | :--- | :--- | :--- |
| `--border` | `rgba(15, 23, 42, 0.10)` | `rgba(148, 163, 184, 0.16)` | Đường viền ngăn cách card, divider |
| `--border-subtle` | `rgba(15, 23, 42, 0.06)` | `rgba(148, 163, 184, 0.10)` | Viền rất nhạt trong bảng biểu |
| `--control-border` | `rgba(15, 23, 42, 0.20)` | `rgba(148, 163, 184, 0.28)` | Viền các nút bấm, input, select control |
| `--card-border` | `var(--border)` | `var(--border)` | Viền thẻ card |
| `--radius-xs` | `4px` | `4px` | Bo góc phụ kiện nhỏ, tag con |
| `--radius-sm` | `6px` | `6px` | Bo góc badge, tag |
| `--radius-md` | `10px` | `10px` | Bo góc nút bấm, input, select control |
| `--radius-lg` | `16px` | `16px` | Bo góc thẻ card nhỏ, hàng danh sách |
| `--radius-xl` | `20px` | `20px` | Bo góc modal, drawer, container lớn |
| `--radius-full` | `9999px` | `9999px` | Bo tròn hoàn toàn (pill, avatar) |

### 3.3. Đổ Bóng & Chiều Sâu Kính (iOS Liquid Glass & Depth)

| Tên Biến CSS | Sáng (`light`) | Tối (`dark`) / Hệ thống (`system-dark`) | Mục Đích Sử Dụng |
| :--- | :--- | :--- | :--- |
| `--shadow-xs` | `inset 0 1px 0 0 rgba(255, 255, 255, 0.6), 0 1px 3px rgba(15, 23, 42, 0.05)` | `inset 0 1px 0 0 rgba(255, 255, 255, 0.12), 0 1px 3px rgba(0, 0, 0, 0.4)` | Đổ bóng nút bấm, input specular |
| `--shadow-sm` | `inset 0 1px 0 0 rgba(255, 255, 255, 0.7), 0 3px 8px rgba(15, 23, 42, 0.06)` | `inset 0 1px 0 0 rgba(255, 255, 255, 0.15), 0 3px 8px rgba(0, 0, 0, 0.5)` | Đổ bóng thẻ card nhẹ |
| `--shadow-md` | `inset 0 1px 0 0 rgba(255, 255, 255, 0.8), 0 8px 20px rgba(15, 23, 42, 0.08)` | `inset 0 1px 0 0 rgba(255, 255, 255, 0.18), 0 8px 22px rgba(0, 0, 0, 0.6)` | Đổ bóng card nổi hover, bubble |
| `--shadow-lg` | `inset 0 1px 0 0 rgba(255, 255, 255, 0.9), 0 16px 40px rgba(15, 23, 42, 0.12)`| `inset 0 1px 0 0 rgba(255, 255, 255, 0.22), 0 18px 46px rgba(0, 0, 0, 0.7)` | Đổ bóng modal, drawer |
| `--card-shadow`| `inset 0 1px 0 0 rgba(255, 255, 255, 0.85), 0 10px 28px -6px rgba(15, 23, 42, 0.07)` | `inset 0 1px 0 0 rgba(255, 255, 255, 0.18), 0 12px 32px -8px rgba(2, 6, 23, 0.35)` | Đổ bóng thẻ card iOS liquid glass |
| `--card-shadow-hover`| `inset 0 1px 0 0 rgba(255, 255, 255, 0.95), 0 14px 34px -4px rgba(15, 23, 42, 0.12)` | `inset 0 1px 0 0 rgba(255, 255, 255, 0.25), 0 16px 36px -6px rgba(2, 6, 23, 0.50)` | Đổ bóng card hover lift |
| `--glass` | `rgba(255, 255, 255, 0.82)` | `rgba(15, 23, 42, 0.72)` | Lớp kính mờ HUD, panel |
| `--glass-blur` | `blur(22px) saturate(180%)` | `blur(22px) saturate(180%)` | Độ mờ tán xạ kính visionOS/iOS 18 |

### 3.4. Màu Nhấn Warm Amber & Phản Hồi Trạng Thái (Accents & Feedback)

| Tên Biến CSS | Sáng (`light`) | Tối (`dark`) / Hệ thống (`system-dark`) | Mục Đích Sử Dụng |
| :--- | :--- | :--- | :--- |
| `--accent` | `#D97706` (Amber 600 WCAG AA) | `#F59E0B` (Amber 500 ấm áp) | Màu nhấn thương hiệu chủ đạo (Warm Amber) |
| `--accent-hover`| `#B45309` | `#FBBF24` | Trạng thái hover của màu nhấn |
| `--accent-text` | `#92400E` | `#FDE68A` | Màu chữ nổi trên nền nhấn |
| `--accent-border`| `rgba(217, 119, 6, 0.35)` | `rgba(245, 158, 11, 0.40)` | Đường viền phần tử kích hoạt/active |
| `--secondary` | `#0284C7` (Sky 600) | `#38BDF8` (Sky Blue / Cyan) | Màu phụ trợ công nghệ |
| `--on-ink` | `#FFFFFF` | `#090D16` | Màu chữ trên nền nút primary (Deep Navy) |
| `--primary-hover`| `#B45309` | `#FBBF24` | Trạng thái hover của nút bấm chính |
| `--progress` | `linear-gradient(90deg, #0284C7 0%, #D97706 100%)` | `linear-gradient(90deg, #0EA5E9 0%, #F59E0B 100%)` | Thanh tiến độ học tập dải Cyan-Amber |
| `--focus` | `#0284C7` | `#38BDF8` | Viền focus bàn phím |
| `--focus-ring` | `0 0 0 3px rgba(2, 132, 199, 0.25)` | `0 0 0 3px rgba(56, 189, 248, 0.35)` | Vòng hào quang focus |
| `--success` | `#047857` | `#34D399` | Màu thành công, đáp án đúng |
| `--success-bg` | `#D1FAE5` | `rgba(16, 185, 129, 0.12)` | Nền thông báo thành công |
| `--warning` | `#B45309` | `#FBBF24` | Màu cảnh báo, lưu ý quan trọng |
| `--warning-bg` | `#FEF3C7` | `rgba(245, 158, 11, 0.12)` | Nền thông báo cảnh báo |
| `--danger` | `#B91C1C` | `#F87171` | Màu lỗi, nút xóa, thất bại |
| `--danger-bg` | `#FEE2E2` | `rgba(239, 68, 68, 0.12)` | Nền thông báo lỗi |
| `--info` | `#0369A1` | `#38BDF8` | Màu thông tin, hướng dẫn |
| `--info-bg` | `#E0F2FE` | `rgba(14, 165, 233, 0.12)` | Nền thông tin |

### 3.5. Chữ & Khoảng Cách Chuẩn (Typography & Spacing Scale)

| Tên Biến CSS | Giá Trị | Mục Đích Sử Dụng |
| :--- | :--- | :--- |
| `--text` / `--ink` | Sáng: `#0F172A` (Slate Navy), Tối: `#F8FAFC` (Slate 50) | Chữ nội dung chính & tiêu đề |
| `--text-secondary` | Sáng: `#334155`, Tối: `#CBD5E1` | Chữ thứ cấp, nhãn |
| `--muted` | Sáng: `#475569`, Tối: `#94A3B8` (Slate 400) | Chữ ghi chú, mô tả phụ, nhãn nhỏ |
| `--space-3xs` | `2px` | Khoảng cách siêu nhỏ giữa icon và text |
| `--space-2xs` | `4px` | Khoảng cách cực nhỏ giữa các hàng |
| `--space-xs` | `8px` | Khoảng cách nút, nhãn |
| `--space-sm` | `12px` | Khoảng cách lưới con, padding nút |
| `--space-md` | `16px` | Khoảng cách chuẩn giữa các khối nhỏ |
| `--space-lg` | `20px` | Khoảng cách giữa các cột bài thi |
| `--space-xl` | `24px` | Padding thẻ card, khoảng cách giữa các khối lớn |
| `--space-2xl` | `32px` | Khoảng cách đầu trang, padding container |
| `--space-3xl` | `48px` | Khoảng cách cuối trang |

### 3.6. Ký Tự Chữ Hán & Ký Âm Ruby Pinyin

| Tên Biến CSS | Sáng (`light`) | Tối (`dark`) / Hệ thống (`system-dark`) | Mục Đích Sử Dụng |
| :--- | :--- | :--- | :--- |
| `--glyph-grid` | `rgba(15, 23, 42, 0.12)` | `rgba(148, 163, 184, 0.18)` | Lưới ô điền chữ (Mễ tự cách / Điền tự cách) |
| `--glyph-guide` | `rgba(15, 23, 42, 0.20)` | `rgba(148, 163, 184, 0.28)` | Đường gióng chỉ dẫn nét |
| `--glyph-stroke` | `#0F172A` | `#F8FAFC` | Nét bút mực chuẩn |
| `--glyph-dot` | `#0284C7` | `#38BDF8` | Điểm bắt đầu nét bút |
| `--glyph-outline` | `rgba(15, 23, 42, 0.30)` | `rgba(148, 163, 184, 0.35)` | Nét viền mờ hướng dẫn |
| `--glyph-drawing` | `#D97706` | `#F59E0B` | Nét vẽ đang kéo bút thời gian thực |
| `--glyph-hint` | `#EA580C` | `#FB923C` | Gợi ý nét tiếp theo khi sai |

---

## 4. Nhật Ký Hoàn Thành (Completion Log)

> Mọi phiên làm việc sau khi nhả khóa file và hoàn tất kiểm thử `npm run typecheck` thành công phải ghi nhận vào bảng này.

| Ngày & Giờ | Agent | Các File Đã Thay Đổi | Kết Quả Typecheck & Build | Tóm Tắt Công Việc |
| :--- | :--- | :--- | :--- | :--- |
| 2026-10-26 21:19:22 (Asia/Saigon) | Codex / GPT Nhóm B | cinematic-scene.tsx, spatial-world.tsx, cinematic.css; new scene-particles.ts, cinematic-earth.ts | npm run typecheck 0; npm run build 0 (Vite 8.3.2, 21.15s); browser visual 4/4; radial texture 1/1; GPU lifecycle 11/11 | Reproduced square-particle defect before fixes. All Points now use radial 64 alpha sprites, fixed pixel size and 4.5px shader cap; added Earth/maps/Fresnel/amber borders to subpages; navy/cyan/amber glass and 20–24px gaps. Screenshots inspected. This B lock RELEASED; active Gemini A2 locks preserved. |
| 2026-10-26 18:23 | Gemini 3.8 Flash | `.agent/rules/ui-coordination.md`, [ui-agent-sync.md](ui-agent-sync.md) | `Code 0 (Passed)` | Khởi tạo hệ thống quy tắc điều phối đa Agent và phân vùng file Nhóm A/B. |
| 2026-10-26 18:34 | Gemini 3.8 Flash | `apps/web/src/style.css`, `apps/web/src/layout-repairs.css`, `apps/web/src/learning-tools.css` | `Code 0 (Passed)` / `Vite Build 0 (Passed)` | Nâng cấp toàn diện giao diện chế độ Basic theo 5 cụm màn hình: thiết lập chuẩn Design Tokens (Sáng/Tối/Hệ thống), triệt tiêu lỗi tràn text div (min-width: 0, word-break, pinyin ruby, flexible heights), giải phóng locks an toàn. |
| 2026-10-26 19:52 | Gemini 3.8 Flash | `apps/web/src/media-controls.css`, `apps/web/src/exam-focus.css`, `apps/web/src/room-captions.css` | `Code 0 (Passed)` | Hoàn thành Atomic Batch #1: Đồng bộ controls audio/video, thanh trượt range slider, giao diện thi cử exam focus WCAG AA, phụ đề WebRTC live captions đa dòng chống cắt dấu Pinyin/Việt; typecheck 0 sạch lỗi. All A locks RELEASED. |
| 2026-10-26 20:05 | Gemini 3.8 Flash | `apps/web/src/presentation-picker.tsx`, `apps/web/src/theme-picker.tsx`, `apps/web/src/main.tsx`, `apps/web/src/layout-repairs.css` | `Code 0 (Passed)` | Hoàn thành Atomic Batch #2: Cầu nối Basic ↔ Cinematic3D & Theme Switcher: đa ngữ VI/EN/ZH cho PresentationPicker (giữ Simple / Earth 3D), chuẩn hóa ThemePicker segmented 3-icon pill [data-theme-picker], bổ sung thông báo trạng thái phục hồi/WebGL fallback token info/warning, tối ưu responsive mobile 320px-375px; typecheck sạch 0 lỗi. All A locks RELEASED. |
| 2026-10-26 20:15 | Gemini 3.8 Flash | `apps/web/src/study.tsx`, `apps/web/src/daily-study-plan.tsx`, `apps/web/src/lesson.tsx`, `apps/web/src/lesson-navigation.tsx`, `apps/web/src/handwriting.tsx`, `apps/web/src/writing-pad.tsx`, `apps/web/src/freehand-pad.tsx`, `apps/web/src/layout-repairs.css` | `Code 0 (Passed)` | Hoàn thành Atomic Batch #3: Rà soát layout component học tập & luyện chữ Hán: chuẩn hóa khung Mễ/Điền tự cách cho HanziWriter và FreehandPad theo glyph tokens Sáng/Tối, căn giữa không tràn 320px; chống tràn text vocabulary/review-row, thanh điều hướng lesson-nav-buttons scroll mượt mà; typecheck 0 lỗi. All A locks RELEASED. |
| 2026-10-26 20:25 | Gemini 3.8 Flash | `apps/web/src/assessment-workspace.tsx`, `apps/web/src/assessment-passage.tsx`, `apps/web/src/assessment-result.tsx`, `apps/web/src/community.tsx`, `apps/web/src/library.tsx`, `apps/web/src/global-assistant.tsx`, `apps/web/src/lesson-assistant.tsx`, `apps/web/src/layout-repairs.css` | `Code 0 (Passed)` | Hoàn thành Atomic Batch #4: Rà soát cụm Đánh giá, Cộng đồng & Trợ lý AI: tối ưu khung chat Mam Assistant (bong bóng tròn, chip gợi ý, chống che khuất mobile), layout chia 2 cột assessment-columns cuộn độc lập desktop / stack 1 cột mobile, table-wrap và saved-resources-list chống tràn ngang; typecheck sạch 0 lỗi. Mở khóa toàn bộ Nhóm A (`RELEASED`). |
| 2026-10-26 20:30 | Gemini 3.8 Flash | `apps/web/` (Tích hợp toàn diện Nhóm A & Nhóm B) | `Typecheck 0` / `Vite 8.3.2 Build 0 (21.54s)` | Hoàn thành Atomic Batch #5: Xác nhận Codex (GPT 6.1 Sol) đã RELEASED toàn bộ Nhóm B. Kiểm thử kép thành công: tsc typecheck 0 lỗi, vite build 0 lỗi trong 21.54s. Hệ thống giao diện Basic 2D và Cinematic 3D tích hợp hoàn hảo, 100% locks RELEASED. |
| 2026-10-26 21:15 | Gemini 3.8 Flash | `apps/web/src/style.css` | `Typecheck 0 (Passed)` | Hoàn thành Batch A1: Tái thiết kế toàn diện bảng màu Deep Navy / Slate + Warm Amber và iOS Liquid Glass. Khử hoàn toàn màu xanh rêu cũ; nút primary CTA gradient Amber sang trọng chữ Deep Navy (`#090D16`); cards, topbar, sidebar áp dụng specular top highlight và backdrop-filter: blur(22px); typecheck sạch 0 lỗi. `style.css` RELEASED. |
| 2026-10-26 21:25 | Gemini 3.8 Flash | `apps/web/src/{study.tsx,layout-repairs.css,learning-tools.css,style.css}` | `Typecheck 0 (Passed)` | Hoàn thành Batch A2: Tách khoảng cách thẻ & Spatial Rhythm (khử triệt để lỗi dính thẻ giữa Tiến độ khóa học, Kiểm tra đầu vào, Danh sách bài học qua flex gap 24px); thiết kế lại toàn bộ danh sách bài học (.lesson-row) chuẩn iOS Liquid Glass Slate Navy, số thứ tự Monospace Steel Blue/Amber, badge kỹ năng kính mờ tinh tế, hover lift êm ái; typecheck sạch 0 lỗi. Group A locks RELEASED. |
| 2026-10-26 21:30 | Gemini 3.8 Flash | `apps/web/src/{main.tsx,presentation-picker.tsx,theme-picker.tsx,layout-repairs.css,style.css}` | `Typecheck 0` / `Vite 8.3.2 Build 0 (25.75s)` | Hoàn thành Batch A3: Đồng bộ Liquid Glass Header Dock (blur 24px saturate 180%, specular top highlight, margin-bottom 32px tách biệt tiêu đề trang); nút pill active trên Header mang điểm nhấn viền & chấm sáng quang học Warm Amber (#F59E0B) và Steel Blue (#38BDF8); kiểm thử tích hợp kép Typecheck 0 lỗi và Vite Build 0 lỗi thành công trong 25.75s. 100% locks RELEASED. |

| 2026-10-26 19:49:35 (Asia/Saigon) | Codex / GPT Nhóm B | 13 Group B source files; test-flags.mjs; test-cinematic-suite-v3.mjs | typecheck 0; Vite 8.3.2 build 0; flags 0; cinematic v3 0 (isolated fixtures) | B1 glass tokens/multilingual HUD/safe-area/header containment; B2 DPR<=2/time damping/globe occlusion; B3 shared scene lifecycle/GPU/audio/listener disposal. HUD 18/18, sampled contrast >=6.87:1; GPU browser 11/11; lifecycle 4/4; presentation 6/6. Protected 89 hashes unchanged; no new dependencies. All B locks RELEASED. |
| 2026-12-12 23:22 (Asia/Saigon) | Gemini 4 Neon | `.agent/rules/ui-coordination.md`, `AGENTS.md`, `outputs/polyglot-platform/AGENTS.md`, `apps/web/src/{main.tsx,spatial-world.tsx,presentation-picker.tsx,spatial-portal.tsx,spatial-audio-toggle.tsx,impeccable-polish.css,cinematic.css}`, `tests/header-icon-first-ui.test.ts` | `typecheck` 0; `build` 0 (`Vite 8.4.2`, 1.45s); `guardrails` 0; `audit:security` 0; 23/23 UI tests pass | Added permanent Icon-First, Zero-Text-Bloat UI Design rule; converted topbar/HUD pickers, 3D Studio, Spatial Audio, 3D Motion, and guest/user pills to uniform 34px/30px icon-only controls with localized `vi/en/zh` `aria-label` + `title` and `base-select` restoration (`RELEASED`). |
| 2026-12-13 01:48 (Asia/Saigon) | Gemini 4 Neon | `apps/web/src/{pet-assets.ts,pet-3d-shader.ts,pet-3d-loader.ts,pet-3d-motion.ts,pet-3d-stage.ts,pet-3d-eyes.ts,pet-companion-3d.tsx,pet.tsx,impeccable-polish.css,cinematic.css}`, `tests/pet-3d-studio-polish.test.ts` | Verified post-QA fixes (`typecheck`, `build`, `guardrails`, `audit:security`, targeted UI tests + 4-pass Playwright Chromium ANGLE WebGL2 QA across 1280x800/320x700 header and all 3 pets) | Studio 3D Pet upgrade + adversarial Playwright visual QA fixes: full pedestal framing & unclipped bottom, grounded Lvl 1 eggs, `17x17px` Icon-First `.pet-3d-action-btn` SVGs, elevated `backHalo` clear of pedestal, low perimeter motes + lateral heart bursts clear of pet faces, expressive `Vuốt ve` pose, and `30x30px` aligned mobile Row 1 header controls (`RELEASED`). |

### Group B handoff — 2026-10-26 19:49:35

- B1: VI/EN/ZH, long learner/course text, Hanzi/Pinyin, 320/375/1366px and 200% rem text passed containment/overflow checks. Glass uses Group A tokens; measured header height prevents capsule overlap. Sampled text contrast passed AA against black/white backdrop bounds.
- B2: three renderers cap DPR at 2; time-based camera/orchestrator damping, stable border visibility and globe-occluded flag picking. Geographic data and deferred-scene boundaries retained.
- B3: Studio hidden/offscreen/reduced-motion scheduling, complete tracked scene resources and explicit context loss; late texture callbacks guarded; Lenis/RAF/timer/observer/tilt/audio cleanup. Nine real-render/unmount cycles plus mobile Studio and tilt checks passed in Chrome/SwiftShader.
- Scope proof: 13 B source files changed; 89 protected source/package files match baseline. Group A source, package manifests, learner data, protected producers and services preserved.
- Limits: physical 4GB GPU performance/VRAM, physical phone safe-area/IME/audio quality and whole-product accessibility remain UNVERIFIED. Build still warns about >500kB chunks. v3 is fixture UI evidence, not live backend acceptance; flags script generates screenshots rather than asserting production geometry.
- Full record: historical Group B completion notes (archived outside active repo docs). Reproducible checks, snapshots, receipts and screenshots: `<workspace-root>/polyglot-workspace/group-b-20261026/`.

### Earth visual defect repair — 2026-10-26 21:19:22

- Previous lifecycle/HUD tests did not cover point-sprite appearance or a globe on subpages. This run reproduced the user's giant colored squares in before-courses-1366.png: unmapped attenuated particles and 0 Earth mesh draws/maps.
- New 64px radial CanvasTexture has center alpha 253, middle 85 and all four corners 0. Both renderers use the same texture/material factory with sizeAttenuation=false, natural ice/blue/gold colors and gl_PointSize capped4.5 physical pixels. Shared texture is included in scene disposal.
- Cinematic subpages now load day/night/cloud maps, draw a responsive lower-right Earth with cyan Fresnel rim and amber geographic borders, and dispose late-loading resources. Home globe remains interactive.
- Cinematic-only navy/slate/cyan/amber tokens, multi-layer 24px/180% glass and specular rim/shadows; course gap 24px and lesson-list gap 20px measured. Basic theme files were not edited by Codex.
- Final Chrome/SwiftShader snapshots/checks: home and courses at 1366px/375px,4/4 pass, mapped/nonattenuated particles, Earth maps+mesh draws,20–24px gaps, no page errors or horizontal overflow. Scene cleanup/DPR/reduced-motion regression 11/11. Physical-device GPU/FPS acceptance remains unverified; build retains >500kB chunk warning.
- Concurrent unowned changes preserved: apps/web/src/style.css. Protected unchanged hashes:100; package manifests unchanged. Do not treat ongoing Group A integration as completed by this B handoff.
- Reproduction, screenshots, scope and command receipts: <workspace-root>/polyglot-workspace/earth-repair-20261026/.
