---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Hợp đồng Object Storage, Dữ liệu Tĩnh & Phân loại Sự kiện Telemetry

> Quay lại: [Cổng Kiến trúc Dữ liệu](../data-model.md) | [Tổng quan Kiến trúc Dữ liệu](overview.md)

Bên cạnh 129 bảng PostgreSQL, kiến trúc dữ liệu của Polyglot Platform phụ thuộc trực tiếp vào 3 lớp dữ liệu cốt lõi khác: **(1) Tài sản nhị phân ngoài Git & Object Storage**, **(2) Kho dữ liệu tĩnh đã biên dịch (Static Compiled Data)** và **(3) Hệ phân loại sự kiện Telemetry & Analytics**. Tài liệu này chốt hợp đồng, cơ chế toàn vẹn và quy trình khôi phục cho cả 3 lớp.

## 1. Hợp đồng Object Storage & Tài sản Nhị phân (Binary Assets)

Toàn bộ tệp nhị phân dung lượng lớn (audio gốc WAV/MP3, audio nén Opus/AAC phục vụ web, mô hình 3D Pet `.glb`, bộ dữ liệu speech ONNX/VAD và học liệu đa phương tiện) **tuyệt đối không lưu trong Git và không lưu trong PostgreSQL** để tránh phình kho mã nguồn và TOAST bloat.

### 1.1. Nguồn sự thật toàn vẹn (Manifest SSOT) & Quy ước đường dẫn

| Tầng tài sản | Manifest SSOT trong Git | Script quản lý | Quy tắc bảo mật & toàn vẹn |
|---|---|---|---|
| **Gói học liệu & 3D/Pet (`vault`, `testbank`, `models`, `mfa`)** | `config/assets-manifest.json` | `scripts/sync-assets.mjs` (`npm run assets:sync`) | Chỉ chấp nhận URL `https://` hoặc `file://` (cho phép `http://` duy nhất với `localhost`/`127.0.0.1`/`::1`); từ chối đường dẫn tương đối thoát thư mục (`..`, ổ đĩa Windows); bắt buộc khớp SHA-256 64-hex (từ chối placeholder toàn số `0`). |
| **Audio bài học & bản nén Web** | `apps/web/public/audio/manifest.json` & `audio-compressed-manifest.json` | `scripts/optimize-media-assets.mjs`, `scripts/verify-audio-codec-parity.mjs` | Phục vụ qua `POLYGLOT_AUDIO_DIR` / `POLYGLOT_COMPRESSED_AUDIO_DIR` và Nginx `/audio-compressed/` với `Cache-Control: immutable`; mã băm `audioManifestSha256` được đóng băng vào `curriculum_releases.content` khi xuất bản. |
| **Dọn tài sản mồ côi** | Đối chiếu trực tiếp với manifest đang hoạt động | `scripts/prune-orphan-assets.mjs` | Kiểm tra `lstat()` chặt chẽ, từ chối mọi symlink (`SYMLINK_REJECTED`) và đường dẫn thoát thư mục gốc (`path escapes root`); luôn chạy `--dry-run` trước khi xóa thật để không ảnh hưởng phiên bản rollback gần nhất. |

### 1.2. Phân tầng Cloud Storage & Khôi phục thảm họa (DR)

- **Phân tầng lưu trữ mục tiêu:** Cloudflare R2 (CDN egress thấp, gắn sau `POLYGLOT_ASSETS_BASE_URL`) kết hợp Backblaze B2 (lưu trữ dự phòng tier-2 bất biến). `scripts/scheduled-backup.mjs` **chỉ sao lưu 4 DB PostgreSQL**, không kèm tệp nhị phân.
- **Quy trình khôi phục (DR):** Xem runbook chuẩn duy nhất tại [backup-and-recovery.md](../../operations/backup-and-recovery.md), sau đó chạy `npm run assets:sync` theo đúng tag Git phát hành và xác minh lại SHA-256 bằng `npm run audio:verify` + `node scripts/verify-audio-codec-parity.mjs`.
- **An toàn Rollback khi dọn rác:** Không chạy `scripts/prune-orphan-assets.mjs --apply` trong cửa sổ 7 ngày sau khi cắt bản phát hành mới nếu các tệp cũ vẫn đang được `previous-stable-tag` tham chiếu.

## 2. Hợp đồng Dữ liệu Tĩnh đã Biên dịch (Static Compiled Data Contracts)

Các nguồn học liệu tĩnh được biên dịch từ kho gốc (`TaiLieu/`, nguồn giáo trình) và nạp read-only tại runtime của `apps/learning`:

| Kho dữ liệu tĩnh | Đường dẫn | Cấu trúc & Phiên bản hóa | Quy tắc tương thích ngược (Backward Compatibility) |
|---|---|---|---|
| **Giáo trình lõi & Survival** | `apps/learning/curriculum/*.ts` (+ `expansion/`) | **31 tệp TypeScript cấp gốc + 20 tệp trong `expansion/`** gồm 15 khóa lõi CEFR/HSK (EN A1–C2, ZH 1–9), **3 khóa A0/Survival** (`en-a0-survival.ts`, `vi-a0-survival.ts`, `zh-hsk0-survival.ts`), 3 tệp `zh-*-renditions.ts` và các module ngữ âm/nét chữ/`seed-revisions.ts`/`provenance.ts`. | Mọi bản xuất bản tạo bản ghi bất biến trong `curriculum_releases` và `lesson_revisions`; người học cũ giữ nguyên bản ghim cho tới khi nâng cấp qua `curriculum_upgrades`. |
| **Ngân hàng đề Checkpoint** | `apps/learning/checkpoint-banks/*.json` + `history/` | 17 tệp JSON (`en-*`, `zh-*`, gồm `en-everyday.json` & `zh-foundations.json`), nạp qua `checkpoint-bank-registry.ts` có `BoundedLruCache`. | Lưu phiên bản cũ trong `history/` theo `schemaVersion`; không sửa đè ID câu hỏi đã từng cấp cho `learning_attempts`. |
| **Kho đề Thi thử (Testbank)** | `data/testbank/` & `data/testbank-errata/` | JSON đề thi kèm `schemaVersion` và `sourceHash` (`testbank-store.ts`). | `sourceHash` được nhúng vào `learning_mock_attempts.content` (có expression index); sửa lỗi đề phải đi qua `data/testbank-errata/` thay vì đổi cấu trúc đề đang mở. |
| **TaiLieu Vault** | `data/vault/` | `.vault-index-v2.json`, `catalog.json`, `lessons.json` và thư mục `documents/`. | Chỉ lưu tiến độ người học trong PostgreSQL (`learning_vault_progress`, `vault_lesson_completions`); giữ ổn định khóa `documentId` và `lessonId` giữa các lần biên dịch lại. |
| **Từ điển Pinyin & Nét chữ (Nguồn + Đầu ra Web)** | `data/pinyin/` (`cedict.txt.gz`, `jieba.txt.gz`), `apps/learning/writing-character-index.json`, `apps/web/public/pinyin/` (`lexicon.tsv`, `manifest.json`), `apps/web/public/strokes/v2.0.1/` | Dữ liệu nguồn nén gzip + chỉ mục JSON tĩnh + đầu ra đã biên dịch cho trình duyệt (`scripts/compile-curriculum-dictionary.py`, `npm run prepare:strokes`). | Giải nén/đọc read-only; thay đổi bản ghi phải qua bộ kiểm định `tests/` và xác thực đường dẫn SVG `M` / `medians` để không làm lệch nét chữ hoặc tách từ. |

### 2.1. Hợp đồng Seed, Bootstrap & Đồng bộ Tĩnh → DB

- **Khởi tạo 4 DB (`infra/init-databases.sh`):** Chạy 1 lần khi dựng volume PostgreSQL mới để tạo 4 database (`identity`, `learning`, `community`, `tutor`). Lưu ý nợ `D-10`: runtime hiện vẫn kết nối bằng role `OWNER` thay vì `<svc>_app`.
- **Seed giáo trình & phát hiện xung đột (`apps/learning/curriculum/seed-revisions.ts`):** Toàn bộ **31 tệp cấp gốc + 20 tệp `expansion/`** là nguồn hạt giống ban đầu. Khi khởi động (`ZERO_START_BOOT_ENABLED` cho chế độ sạch), migration/seed nạp idempotent vào `languages`, `courses`, `lessons`, `lesson_revisions` và `curriculum_releases`. **Quy tắc bất biến khi sửa giáo trình:** tuyệt đối không ghi đè nội dung đã đóng băng trong `lesson_revisions` của `curriculum_releases` đã phát hành; thay đổi nội dung phải tạo bản phát hành mới (`revision + 1`) để người học cũ vẫn ghim bản cũ cho tới khi tự nâng cấp qua `curriculum_upgrades`.
- **Hợp đồng tối thiểu của 3 kho JSON tĩnh lớn:**
  - `config/assets-manifest.json`: danh sách asset gồm đường dẫn tương đối an toàn (cấm `..`/symlink), URL gốc hợp lệ và `sha256` 64-hex (cấm placeholder toàn `0`).
  - `data/vault/.vault-index-v2.json`: chỉ mục tìm kiếm/tra cứu dẫn xuất từ `data/vault/catalog.json` và `documents/`; khóa định danh (`documentId`, `lessonId`) phải giữ ổn định để không làm mồ côi `learning_vault_progress`.
  - `data/testbank/`: mỗi form đề gắn `schemaVersion` và `sourceHash` SHA-256 (khóa bởi expression index `mock_attempts_open_source_hash_idx`); mọi bản vá lỗi đề sau phát hành đi qua `data/testbank-errata/`.

## 3. Phân loại Sự kiện Telemetry & Analytics (Event Taxonomy)

Toàn bộ dữ liệu sự kiện học tập và chất lượng nội dung được lưu có cấu trúc trong DB `learning`, tách biệt rạch ròi giữa **sự kiện học tập giả danh (pseudonymous)** và **phản hồi có thể chứa văn bản tự do**:

| Bảng sự kiện | Mục đích & Tác nhân ghi | Khóa thời gian & Tốc độ tăng trưởng | Biên giới PII & Retention |
|---|---|---|---|
| `activity_events` | Ghi nhận sự kiện hoạt động hợp lệ phục vụ tính streak, nhật ký tiến độ và phân tích tần suất học. | `server_time` (`TIMESTAMPTZ`) — Bảng nóng, tăng trưởng nhanh nhất cùng `learning_srs_review_log`. | Chỉ gắn `user_id` (UUID giả danh), không lưu email/tên thật. Thuộc diện bắt buộc triển khai `PARTITION BY RANGE` theo tháng trước ngưỡng 5 triệu dòng (xem [overview.md §5](overview.md)). |
| `learning_recommender_events` | Nhật ký quyết định và phần thưởng của bộ gợi ý bài học thích ứng (contextual bandit / recommender policy). | `created_at` (`TIMESTAMPTZ`) — Bảng nóng theo mỗi phiên gợi ý/tương tác. | Chỉ chứa `user_id` UUID và metadata ngữ cảnh JSONB (không chứa nội dung bài viết tự do). Bắt buộc partition theo tháng cùng nhóm bảng nóng. |
| `learning_skill_signals` | Chuỗi tín hiệu năng lực theo kỹ năng (đọc, viết, gõ phím, nghe, nói) cập nhật sau bài học/kiểm tra. | `created_at` / `observed_at` — Tăng trưởng tuyến tính theo số lượt nộp bài. | Pseudonymous theo `user_id`; xóa toàn bộ trong Bước 4 của Saga xóa tài khoản ([lifecycle-pii-retention.md §3](lifecycle-pii-retention.md)). |
| `content_quality_flags` & `content_quality_user_reports` | Tín hiệu kiểm duyệt chất lượng học liệu (báo lỗi câu hỏi, bản dịch, audio) và trạng thái xử lý của biên tập viên (`reviewed_by`). | `created_at` — Tăng trưởng thấp. | `content_quality_user_reports` có thể chứa văn bản tự do do người học nhập (cần lọc ownership và xóa khi xóa tài khoản); `content_quality_flags.reviewed_by` giữ ở chế độ Audit Hold nếu là tài khoản biên tập viên. |
| `learning_exam_devtools_flags` | Ghi nhận cờ tín hiệu kỹ thuật trong bài thi (độc lập với kết quả chấm điểm, không tự động cấm người dùng). | `created_at` — Tăng trưởng thấp đến trung bình. | Gắn `user_id` + `attempt_id`; không lưu ảnh chụp màn hình hay dữ liệu thiết bị nhạy cảm ngoài cờ sự kiện đã định nghĩa. |
