---
status: active
owner: frontend-web
last_verified: 2026-12-19
---

# Web Frontend (`apps/web`)

- Công nghệ lõi: React 19, TypeScript, Vite 8 (`apps/web/vite.config.ts`), Three.js, HanziWriter, Lenis, Phosphor Icons
- Cổng phát triển mặc định: `5173` (proxy `/api/*` sang Gateway `4100`)
- Điểm vào chính: `apps/web/src/main.tsx`, `apps/web/src/api.ts`, `apps/web/src/context.tsx`, `apps/web/src/i18n.ts`

## 1. Kiến trúc tổng thể và Ranh giới phụ thuộc

`apps/web` là ứng dụng SPA chạy hoàn toàn trên trình duyệt, giao tiếp với backend duy nhất qua **API Gateway** (`/api/v1/*`, cookie phiên `HttpOnly` và cơ chế kiểm tra `Origin`/CSRF):

- **Ranh giới tuyệt đối (kiểm soát bởi `scripts/ci-guardrails.mjs`):** mọi tệp trong `apps/web/src/` bị cấm import giá trị (runtime import) từ các backend service (`apps/gateway`, `apps/identity`, `apps/learning`, `apps/community`, `apps/tutor`) hoặc `packages/runtime/`. Frontend chỉ được phép chia sẻ kiểu dữ liệu và hợp đồng thuần từ `packages/contracts/`.
- **An toàn hiển thị:** mọi nội dung Markdown/bài học/trợ lý AI đều đi qua bộ lọc an toàn `apps/web/src/safe-markdown.tsx` (không dùng `dangerouslySetInnerHTML` thô); kiểm tra tĩnh tự động bằng `scripts/audit-security-config.mjs` (`web-xss-scan`).
- **Trạng thái & Vận chuyển (`api.ts`, `context.tsx`, `error-boundary.tsx`):** quản lý phiên người dùng, hủy request bằng `AbortController` khi chuyển tài khoản/trang và bản địa hóa thông báo lỗi theo ngôn ngữ giao diện (`Accept-Language`).

## 2. Hai chế độ trình bày song song (Basic 2D và Cinematic3D)

Theo [ADR 0004](../adr/0004-basic-vs-cinematic3d-threejs.md), người học có thể chuyển đổi tức thời giữa hai chế độ trình bày mà không mất vị trí bài học, bản nháp hay bộ đếm giờ:

1. **Chế độ Basic 2D (`style.css`, `layout-repairs.css`, `learning-tools.css`, `impeccable-polish.css`, `physics-320px-hardening.css`):**
   - Ưu tiên tốc độ, độ tương phản cao, hỗ trợ 3 chủ đề (Sáng / Tối / Hệ thống qua `theme.ts`, `theme-picker.tsx`, `theme-preset-picker.tsx`) và tối ưu responsive từ màn hình di động `320px`.
   - Quy chuẩn thiết kế chi tiết tại [Design System](../../design/design-system.md).

2. **Chế độ Cinematic3D (`cinematic-scene.tsx`, `spatial-world.tsx`, `spatial-language-hub.tsx`, `spatial-dock.tsx`, `spatial-portal.tsx`, `cinematic.css`):**
   - Kết xuất quả địa cầu 3D và các trạm ngôn ngữ không gian bằng Three.js (`cinematic-earth.ts`, `geo-borders.ts`, `scene-particles.ts`, `spatial-orchestrator.ts`, `spatial-tilt.ts`).
   - Tối ưu hiệu năng và quản lý bộ nhớ GPU qua vòng lặp `scene-loop.ts` (hỗ trợ `prefers-reduced-motion` và `IntersectionObserver`), nạp lười (`deferred-scenes.tsx`) và giải phóng tài nguyên triệt để (`dispose-scene.ts`).

## 3. Các phân hệ chức năng chính trong `apps/web/src/`

| Phân hệ | Tệp nguồn tiêu biểu | Mô tả |
|---|---|---|
| Học tập & Lộ trình | `study.tsx`, `lesson.tsx`, `learning-unit.tsx`, `course-curriculum.tsx`, `daily-study-plan.tsx`, `wayfinding-dashboard.tsx`, `onboarding-wizard.tsx` | Trang tổng quan, bài học đa phương tiện, phiên học thích ứng hằng ngày và bảng điều hướng lộ trình. |
| TaiLieu Vault & Đọc chủ động | `library.tsx`, `vault-active-reader.tsx`, `vault-display.ts`, `click-to-mine.tsx`, `global-lookup-palette.tsx` | Kho học liệu TaiLieu Vault, trình đọc chủ động, tra cứu nhanh (`Ctrl+K`) và đào thẻ từ ngữ cảnh. |
| Ôn tập FSRS-5 & Mistake Clinic | `fsrs-retention-panel.tsx`, `offline-srs-queue.ts`, `mistake-clinic.tsx`, `micro-drill-modal.tsx`, `mini-quiz-modal.tsx`, `morpheme-knowledge-graph.tsx` | Luyện tập SRS có hàng đợi offline, đồ thị hình vị và trạm khắc phục lỗi sai. |
| Đánh giá, Placement & Mock Exam | `assessment-workspace.tsx`, `assessment-passage.tsx`, `assessment-result.tsx`, `mock-exams.tsx`, `course-checkpoint.tsx`, `exam-observer.ts`, `exam-devtools-guard.ts`, `exam-outbox.ts` | Không gian thi tập trung (`exam-focus.css`), autosave theo revision, chế độ toàn màn hình và giám sát bài thi. |
| Luyện nói, Nghe & Chữ Hán | `local-speaking.tsx`, `shadowing-studio.tsx`, `dictation-studio.tsx`, `roleplay-studio.tsx`, `handwriting.tsx`, `writing-pad.tsx`, `freehand-pad.tsx`, `chinese-input.tsx`, `phonetic-visualizers.tsx`, `pitch-analysis-worker.ts` | Thu âm/phát lại cục bộ (IndexedDB), Web Worker phân tích cao độ, luyện viết nét chữ Hán (`HanziWriter`) và bộ gõ Pinyin. |
| Cộng đồng & WebRTC | `community.tsx`, `room-call.ts`, `room-peer.ts`, `room-capture.ts`, `room-recorder.ts`, `media-preflight.tsx`, `use-room-captions.tsx`, `matchmaking-safety-and-cooldown.tsx` | Ghép đôi 1:1, gọi thoại/video WebRTC, phụ đề trực tiếp và luồng đồng thuận ghi âm hai chiều. |
| Trợ lý AI & Pet 3D | `global-assistant.tsx`, `lesson-assistant.tsx`, `pet.tsx`, `pet-companion-3d.tsx`, `pet-3d-stage.ts`, `pet-3d-loader.ts`, `pet-3d-motion.ts`, `pet-3d-shader.ts`, `pet-2d-stage.tsx` | Trợ lý Mam trong bài/toàn cục và hệ thống thú cưng 2D/3D (xem [Tài nguyên 3D & Pet](../../design/3d-and-pet-assets.md)). |
| Quản trị & Cài đặt | `admin.tsx`, `admin-curriculum.tsx`, `admin-exam-reviews.tsx`, `timezone-settings.tsx`, `private-history.tsx`, `data-export.ts`, `pwa-register.ts` | Cổng quản trị giáo trình/tài khoản, cài đặt múi giờ, xuất dữ liệu cá nhân và đăng ký PWA Service Worker (`public/sw.js`). |

## 4. Đa ngôn ngữ, Tài nguyên tĩnh và Kiểm thử

- **3 trục ngôn ngữ độc lập ([ADR 0003](../adr/0003-independent-language-axes.md)):** ngôn ngữ giao diện (`uiLocale` trong `i18n.ts`: `vi`, `en`, `zh`), ngôn ngữ mục tiêu đang học và ngôn ngữ giải thích hoàn toàn độc lập; đổi ngôn ngữ giao diện không làm mất dữ liệu đang nhập.
- **Tài nguyên tĩnh (`apps/web/public/`):** đồng bộ tự động qua `npm run assets:sync`, `npm run prepare:strokes` và `npm run audio:prepare`; hỗ trợ cấu hình CDN qua biến `VITE_CDN_BASE_URL` (`audio-data.ts`).
- **Kiểm thử:** kiểm tra kiểu TypeScript (`tsc -p apps/web/tsconfig.json --noEmit`), build production (`npm run build`), unit test giao diện và bộ E2E Playwright (`tests/e2e/*.spec.ts`). Xem chi tiết tại [Chiến lược kiểm thử](../../operations/testing.md).

## 5. Tài liệu liên quan

- [Quy chuẩn giao diện (Design System)](../../design/design-system.md)
- [Tài nguyên 3D, Pet & assets:sync](../../design/3d-and-pet-assets.md)
- [Quản lý Contracts và Runtime](../../api/contracts.md)
- [Đặc tả API tổng thể](../../api/README.md)
- [Kiến trúc Dữ liệu phía Client (IndexedDB, localStorage & Offline Sync)](../data/client-storage.md)
