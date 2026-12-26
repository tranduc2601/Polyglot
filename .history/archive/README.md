# Kho lưu trữ tài liệu lịch sử (`docs/archive/`)

Thư mục này lưu giữ các tài liệu **đã đóng băng (frozen)**, hết vòng đời (`deprecated`), biên bản chụp thời điểm (`historical-snapshot`), kế hoạch triển khai cũ và nhật ký review trong quá trình xây dựng Polyglot Platform. Không chỉnh sửa nội dung các tệp lịch sử để giữ nguyên tính đối chiếu kiểm toán.

## 1. Cấu trúc thư mục

| Thư mục / Nhóm tệp | Nội dung | Trạng thái |
|---|---|---|
| `deprecated/` (4 tệp) | Tài liệu đã có bản thay thế chính thức: `database-migrations.md` (thay bằng [data-model.md](../architecture/data-model.md)), `pet-redesign-v8-bible.md` (thay bằng [3d-and-pet-assets.md](../design/3d-and-pet-assets.md)), `operations.md` (thay bằng [deployment.md](../operations/deployment.md) và [observability.md](../operations/observability.md)), `five-pillar-hardening-and-rollback.md` (thay bằng [backup-and-recovery.md](../operations/backup-and-recovery.md) và [security.md](../operations/security.md)). | Đóng băng (`deprecated`) |
| `snapshots/` (9 tệp + `curriculum/` 12 tệp) | Biên bản chốt thời điểm và nhật ký điều tra cũ: `audio-alignment.md`, `ui-agent-sync.md`, `backend-frontend-handoff.md`, `tutor-production-policy.md`, `local-audio.md`, `pronunciation-production.md`, `saved-speaking-production.md`, `launch-readiness.md`, `script-voice-coverage.md` và 12 nhật ký biên tập giáo trình tháng 10/2026 tại `snapshots/curriculum/` (thay bằng [docs/curriculum/README.md](../../docs/curriculum/README.md)). | Đóng băng (`historical-snapshot`) |
| `curriculum-expansions/` (18 tệp JSON) | Bản nháp mở rộng giáo trình lịch sử không được code/test runtime nạp trực tiếp; giữ lại làm tư liệu đối chiếu biên tập. | Đóng băng (read-only) |
| `plans/` (9 tệp) | Kế hoạch triển khai theo từng mốc thời gian (2026-10). | Đóng băng |
| `reviews/` (11 tệp) | Biên bản review mã nguồn và kiến trúc theo từng đợt. | Đóng băng |
| `superpowers/` (8 tệp) | Spec thiết kế và kế hoạch triển khai từ các phiên làm việc tự chủ trước đây. | Đóng băng |
| Tệp gốc `archive/*.md` (35 tệp) | Báo cáo tiến độ (`progress.md`, `delivery-report.md`, `stabilization-report.md`), kế hoạch v2–v5a và audit từng giai đoạn. | Đóng băng |

## 2. Chính sách đóng băng, lưu giữ và dọn dẹp

- **Đóng băng (Freeze):** Không cập nhật `last_verified` lên các tệp trong `docs/archive/`. Mọi tài liệu mới hết vòng đời từ nhóm active phải được chuyển về `docs/archive/deprecated/` hoặc `docs/archive/snapshots/` thay vì để lẫn trong thư mục active.
- **Lưu giữ (Retention):** Lưu giữ trong Git history tối thiểu 12 tháng sau khi tính năng tương ứng ổn định trên production để phục vụ truy vết ADR và sự cố.
- **Dọn dẹp (Pruning):** Khi tổng dung lượng `docs/archive/` vượt 2 MB hoặc sau 2 chu kỳ phát hành lớn không còn tham chiếu từ tài liệu active, chỉ xóa tệp JSON/báo cáo nháp sau khi gắn tag phát hành (`git tag`) để vẫn truy xuất được từ lịch sử Git.
- **Phạm vi `npm run docs:check`:** Script kiểm tra tự động bỏ qua kiểm tra liên kết và quy ước active bên trong `docs/archive/`, nhưng vẫn kiểm tra các liên kết từ tài liệu active trỏ tới `docs/archive/`.
