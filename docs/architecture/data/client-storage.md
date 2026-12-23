---
status: active
owner: architecture
last_verified: 2026-12-21
---

# Kiến trúc Dữ liệu phía Client (Browser Persistence & Offline Sync)

> Quay lại: [Tổng quan Kiến trúc Dữ liệu](overview.md) | [Cổng Data Model](../data-model.md) | [Vòng đời, Retention & PII](lifecycle-pii-retention.md)

Ngoài 4 cơ sở dữ liệu PostgreSQL 18 (129 bảng) và kho tài nguyên tĩnh/Object Storage, `apps/web` hiện lưu trữ dữ liệu cục bộ trên trình duyệt tại **33 tệp nguồn** (32 tệp trong `apps/web/src/` + `apps/web/public/theme-init.js`) thông qua 4 cơ chế: **IndexedDB (2 DB)**, **Service Worker `CacheStorage`**, **`localStorage`** và **`sessionStorage`**. Tài liệu này chốt danh mục lưu trữ, phân loại PII, hợp đồng đồng bộ offline và khoảng trống bảo mật trên thiết bị dùng chung.

## 1. Danh mục Cơ sở dữ liệu IndexedDB & CacheStorage

| Cơ chế | Tên DB / Cache & Phiên bản | Tệp nguồn chính | Dữ liệu lưu trữ & Ràng buộc dung lượng | Phân loại PII |
|---|---|---|---|---|
| **IndexedDB** | `polyglot.local-speaking` (v2) | `apps/web/src/local-recordings.ts` | Bản ghi âm luyện nói (`Blob` audio, `owner`, `lessonId`, `version`, `taskId`, `practiceMode`, `durationSeconds`, `createdAt`) và clip phòng học tạm (`PendingRoomClip`). Giới hạn cứng: **3 MB/clip**, **50 MB/tài khoản**, tối đa **180 giây/clip** (`LOCAL_RECORDING_LIMITS`). | **Biometric / Voice PII** (giọng nói thô của người học, không tự tải lên server trừ khi người học chủ động gửi chấm phát âm). |
| **IndexedDB** | `polyglot-offline-srs` (v1, store `kv`) | `apps/web/src/offline-srs-queue.ts` | Hàng đợi mutation ôn tập FSRS-5 khi mất mạng và bản sao cache bộ thẻ SRS (`SrsCard`, `SrsDeck`, `SrsReview`) theo `userId`; fallback sang `Map` trong RAM nếu trình duyệt chặn `indexedDB`. | **Pseudonymous Learning Telemetry** (gắn `userId` UUID + tiến độ ôn tập). |
| **CacheStorage** | `polyglot-shell-v3` | `apps/web/public/sw.js` | Chỉ cache App Shell tĩnh (`STATIC_FILES`: manifest, favicons, icons, `og-cover.svg`, `theme-init.js`) theo chiến lược stale-while-revalidate. **Bất biến bảo mật cứng:** bỏ qua mọi request không phải `GET`, mọi request có header `authorization`, mọi đường dẫn `/api/*`, testbank, vault và PII. Tự xóa cache phiên bản cũ ở sự kiện `activate`. | **Public Static Assets** (0 PII). |

## 2. Danh mục nhóm khóa `localStorage` & `sessionStorage`

Toàn bộ khóa lưu trữ web được gom thành 4 nhóm rõ ranh giới sở hữu:

| Nhóm dữ liệu | Tiền tố / Khóa thực tế trong `apps/web/src/` | Cơ chế | Ví dụ tệp nguồn | Mức độ nhạy cảm |
|---|---|---|---|---|
| **Bản nháp bài học, bài thi, viết tự do & góp ý** | `polyglot.draft.<userId>:<attemptId>`, `polyglot.mock-draft:<userId>:<id>`, `polyglot.placement.<userId>:<attemptId>`, `polyglot.course-checkpoint.<draftKey>.<releaseId>`, `polyglot.checkpoint-issue.[userId,courseId]`, `polyglot.work.[userId,...]`, `polyglot.workshop.[user,kind,target]`, `polyglot.free-writing.<userId>.<lessonId>`, `polyglot.vault.note.<userId>.<resourceId>` *(chuỗi văn bản ghi chú đọc chủ động Vault; `userId` mặc định `guest`; không TTL, xóa khi nội dung trống/khoảng trắng và các khóa thuộc tài khoản đăng xuất `polyglot.vault.note.<userId>.*` được dọn trong `handleLogout` tại `apps/web/src/main.tsx`)*, `polyglot.hanzi.<owner>.<char>`, `polyglot.hanzi-draft.<owner>.<char>`, `polyglot.writing-target.[...]`, `polyglot.exam-review.<userId>:<prefix>:<resourceId>:<ownerId>`, `polyglot.feedback.<id>` *(lưu ý: gắn theo `feedback id`, **không** chứa `userId`)* | `localStorage` / `sessionStorage` | `lesson.tsx`, `mock-exam-state.ts`, `placement-state.ts`, `checkpoint-pending.ts`, `learning-unit.tsx`, `productive-work.tsx`, `workshop.tsx`, `vault-active-reader.tsx`, `handwriting.tsx`, `exam-review-pending.ts`, `product-feedback.tsx` | **Confidential User Content** (bài viết/câu trả lời tự do, ghi chú đọc chủ động Vault, bản vẽ nét Hán, yêu cầu phúc khảo tối đa 2000 ký tự & góp ý người dùng). |
| **Hàng đợi giám sát thi (Exam Outbox)** | `polyglot.exam-observation.<ownerId>.<prefix>.<resourceId>.*` | `localStorage` | `apps/web/src/exam-outbox.ts`, `apps/web/src/use-exam-observation.ts` | **Exam Integrity Telemetry** (`sessionEpoch`, `events`, `nextSequence`, `dropped`). |
| **Trạng thái học tập, trò chơi & tùy chọn gắn tài khoản** | `polyglot.catalog.<userId>`, `polyglot.enrollment_focus.<userId>.*`, `polyglot.lesson.section.<userId>.<lessonId>`, `polyglot.hanzi-active.<userId>`, `polyglot.mined-cards.<userId>`, `polyglot.mined-fsrs.<userId>`, `polyglot.speaking-mode.[userId,locale]`, `polyglot.vault.progress.<userId>`, `polyglot.vault.tags.<userId>`, `polyglot.pinyin.<userId>`, `polyglot.arena.v1.<userId>`, `polyglot.media.device:<owner>`, `polyglot.last_placement_grade` & `polyglot.last_placement_grade:<userId>`, `polyglot.presentation.account.<owner>`, `polyglot.theme.account.<owner>`, `polyglot.themePreset.account.<owner>`, cùng 3 khóa tiền tố gạch dưới `polyglot_mini_quiz_passed:*`, `polyglot_onboarding_mode:*`, `polyglot_tour_state:*` | `localStorage` / `sessionStorage` | `click-to-mine.tsx`, `daily-study-plan.tsx`, `lesson-navigation.tsx`, `local-speaking.tsx`, `workshop.tsx`, `library.tsx`, `study.tsx`, `game-engine.ts`, `media-preflight.tsx`, `assessment-result.tsx`, `theme.ts`, `presentation.ts`, `learner-level-bar.tsx`, `onboarding-state.ts`, `tour-state.ts` | **Pseudonymous State** (gắn `userId` / `owner` hoặc trạng thái phiên học). |
| **Tùy chọn giao diện toàn thiết bị (không gắn tài khoản)** | `polyglot.locale`, `polyglot.theme.active`, `polyglot.theme.guest`, `polyglot.themePreset.active`, `polyglot.themePreset.guest`, `polyglot.presentation.active`, `polyglot.presentation.guest`, `polyglot.activeLanguage`, `polyglot.chinese-script-variant`, `polyglot.motion3d`, `polyglot.sidebar_open`, `polyglot.spatial-audio.muted`, `polyglot.srs.autoplay`, `polyglot.cursor-trail`, `polyglot.boot.hydrated.v1` | `localStorage` / `sessionStorage` | `theme.ts`, `theme-init.js`, `presentation.ts`, `scene-loop.ts`, `spatial-audio.ts`, `study.tsx`, `loading-progress.ts` | **Non-PII UI Preferences**. |

## 3. Hợp đồng Đồng bộ Offline & Xử lý Xung đột (Offline-to-Server Sync)

1. **SRS Offline Queue (`offline-srs-queue.ts`):**
   - Mỗi lượt ôn tập offline gắn `requestId` (UUIDv4) để khi có mạng trở lại, client replay lên `POST /api/v1/srs/review` đi qua bảng idempotency `learning.learning_srs_commands(user_id, request_id)` — chống cộng đúp review hoặc lệch `intervalDays`.
   - **Quy tắc chống gian lận thời gian:** Server luôn tính ngày streak theo đồng hồ UTC + IANA timezone của server (`architecture/auth-clock-boundary.md`); lượt ôn offline đồng bộ muộn không được tự tạo ngược `daily_credits` cho ngày quá khứ.
2. **Exam Observation Outbox (`exam-outbox.ts`):**
   - Lưu snapshot phiên bản `version: 1` gồm `sessionEpoch`, `nextSequence`, `dropped`, `events[]` trong `localStorage` để chống mất sự kiện khi F5 hoặc rớt mạng ngắn.
   - Khi gửi lên server, `packages/runtime/observation-store.ts` kiểm tra `UNIQUE (resource_id, user_id, event_id)` và `PRIMARY KEY (resource_id, user_id, session_epoch, sequence)` để đảm bảo idempotent tuyệt đối.
3. **Bản nháp bài thi (`mock-exam-state.ts`, `course-checkpoint.tsx`):**
   - Autosave lên server kèm `answer_revision` (optimistic locking). Nếu trả `409`, bản ghi trên server thắng — client bắt buộc tải lại bản mới nhất thay vì ghi đè mù.

## 4. Chính sách Dọn dẹp khi Đăng xuất & Lỗ hổng Thiết bị dùng chung (P0 Gap)

> **Cảnh báo nợ kỹ thuật (P0 — Shared-Device PII Leak):** Kiểm tra trực tiếp hàm `handleLogout` tại `apps/web/src/main.tsx` cho thấy khi người dùng đăng xuất, ứng dụng **chỉ xóa 4 mục**:
> - `discardAccountObservations(localStorage, activeUserId)` (`polyglot.exam-observation.<userId>.*`)
> - `discardAccountReviewRequests(localStorage, activeUserId)`
> - `discardAccountVaultNotes(localStorage, activeUserId)` (`polyglot.vault.note.<userId>.*`)
> - `sessionStorage.removeItem("polyglot.last_placement_grade")` và `polyglot.last_placement_grade:<userId>`
>
> **Những dữ liệu KHÔNG bị xóa khi đăng xuất hiện tại:**
> 1. **IndexedDB `polyglot.local-speaking`** (chứa bản ghi âm giọng nói thô `Blob` của tài khoản cũ — chỉ lọc theo `owner` khi hiển thị nhưng vẫn nằm nguyên trong ổ đĩa trình duyệt).
> 2. **IndexedDB `polyglot-offline-srs`** (chứa hàng đợi SRS offline chưa đồng bộ của tài khoản cũ).
> 3. **~32 họ khóa `localStorage` gắn `userId` còn lại và ghi chú `polyglot.vault.note.guest.*`** (bản nháp bài viết tự do, bản nháp bài thi, `polyglot.hanzi-draft.`, `polyglot.hanzi-active.`, `polyglot.workshop.`, `polyglot.mined-cards.`, `polyglot.lesson.section.`, `polyglot.speaking-mode.`, `polyglot.checkpoint-issue.`, tiến độ vault, từ vựng đã đào, cấu hình thiết bị media).

**Yêu cầu khắc phục trước khi mở public (đặc biệt môi trường máy tính dùng chung / lớp học):**
- Bổ sung hàm `clearUserClientStorage(userId)` gọi trong `handleLogout` (và khi phát hiện đổi `userId` tại `handleAuthenticatedUser`):
  1. Xóa toàn bộ bản ghi thuộc `owner === userId` trong IndexedDB `polyglot.local-speaking` và xóa/flush hàng đợi thuộc `userId` trong `polyglot-offline-srs`.
  2. Quét và xóa theo **danh sách tiền tố tường minh** trên cả `localStorage` và `sessionStorage` (không chỉ lọc chuỗi `<userId>` vì dễ bỏ sót khóa không nhúng `userId` hoặc có `encodeURIComponent`/`JSON.stringify`): (a) mọi khóa chứa `<userId>` hoặc `encodeURIComponent(userId)`, (b) mọi khóa bắt đầu bằng `polyglot.feedback.` (nháp góp ý gắn theo `id`), `polyglot.last_placement_grade`, `polyglot.vault.note.`, `polyglot.hanzi.`, `polyglot.hanzi-active.`, `polyglot.hanzi-draft.`, `polyglot.workshop.`, `polyglot.mined-cards.`, `polyglot.lesson.section.`, `polyglot.speaking-mode.`, `polyglot.checkpoint-issue.`, `polyglot.exam-review.`, `polyglot.course-checkpoint.`, và (c) cả 3 nhóm tiền tố gạch dưới `polyglot_mini_quiz_passed:`, `polyglot_onboarding_mode:`, `polyglot_tour_state:` — chỉ giữ lại danh sách allowlist tùy chọn giao diện toàn thiết bị (`polyglot.theme.active`, `polyglot.themePreset.active`, `polyglot.presentation.active`, `polyglot.locale`, `polyglot.motion3d`, `polyglot.sidebar_open`, `polyglot.spatial-audio.muted`).
- Không bao giờ lưu JWT, session token hay OAuth token vào `localStorage`/`IndexedDB` (hiện đã tuân thủ: phiên dùng cookie `HttpOnly`).
