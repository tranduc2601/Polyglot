---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Quy trình Cắt bản Phát hành (Release Process)

Tài liệu này quy định quy trình gắn phiên bản, kiểm định trước khi ra mắt, triển khai an toàn (Blue-Green / Canary), ghi nhận [CHANGELOG.md](../../CHANGELOG.md) và xử lý sau phát hành cho Polyglot Platform.

## 1. Quy ước đánh số phiên bản (Semantic Versioning)

Áp dụng SemVer `vMAJOR.MINOR.PATCH` (ví dụ `v0.2.0`):
- `MAJOR`: thay đổi phá vỡ tương thích API công khai hoặc kiến trúc triển khai.
- `MINOR`: thêm tính năng mới, endpoint mới hoặc bước migration Expand tương thích ngược.
- `PATCH`: sửa lỗi, vá bảo mật, tối ưu hiệu năng không thay đổi hợp đồng API.

Phiên bản hiện khai báo trong `package.json` (`version`) và `infra/helm/polyglot/values.yaml` (`image.tag`) phải đồng bộ khi cắt tag phát hành.

## 2. Danh sách kiểm tra trước khi cắt bản (Pre-Release Gate)

Chạy toàn bộ các kiểm định trên nhánh `main` sạch (`git status` không có thay đổi chưa commit):

1. **Cổng mã nguồn và kiểm thử:**
   ```powershell
   npm run verify
   npm run test:ci
   npm audit --omit=dev --audit-level=high
   ```
2. **Kiểm tra hạ tầng và ngân sách bộ nhớ:**
   ```powershell
   node scripts/audit-infra-blueprints.mjs
   node scripts/audit-memory-gc.mjs
   npx tsx scripts/introspect-schema.ts
   npm run db:migrations:status
   ```
3. **Đối chiếu sẵn sàng ra mắt:** rà soát [system-hardening-matrix.md](system-hardening-matrix.md) và các cổng phát hành bắt buộc tại [architecture.md §13](../architecture/architecture.md#13-vận-hành-triển-khai-kiểm-thử-và-phát-hành) (hoàn tất rà soát giáo trình/audio, diễn tập restore đạt RPO/RTO, diễn tập migration và kiểm thử bảo mật).
4. **Sao lưu bắt buộc trước khi đẩy production:**
   ```powershell
   npm run db:backup -- --encrypt --verify-restore
   ```
   Lưu lại tên bản sao lưu `.dump.enc` + `.sha256` và tag ổn định hiện tại (`<previous-stable-tag>`) để sẵn sàng rollback trong dưới 2 phút nếu phát sinh sự cố.

## 3. Các bước cắt bản phát hành

1. **Cập nhật phiên bản và nhật ký thay đổi:**
   - Cập nhật `version` trong `package.json` và `image.tag` trong `infra/helm/polyglot/values.yaml`.
   - Chuyển các mục từ phần `[Unreleased]` trong [CHANGELOG.md](../../CHANGELOG.md) sang mục `[x.y.z] - YYYY-MM-DD`, phân loại theo `Added`, `Changed`, `Fixed`, `Security`, `Infrastructure`.
2. **Tạo commit và gắn tag:**
   ```powershell
   git add package.json infra/helm/polyglot/values.yaml CHANGELOG.md
   git commit -m "chore(release): prepare v<x.y.z>"
   git tag -a v<x.y.z> -m "Release v<x.y.z>"
   git push origin main --follow-tags
   ```
3. **Build và gắn tag ảnh Docker:**
   ```powershell
   docker build -f infra/Dockerfile.service -t polyglot-service:<x.y.z> .
   docker build -f infra/Dockerfile.web -t polyglot-web:<x.y.z> .
   ```
4. **Cập nhật gói Assets (chỉ khi thay đổi Vault / Testbank / Audio / MFA):** đóng gói và tải lên GitHub Release tương ứng để người cộng tác chạy `npm run assets:sync` nhận đúng phiên bản mới.

## 4. Triển khai dần và Theo dõi sau phát hành (Post-Release)

1. **Migration Expand & Index online trước khi bật traffic mới:**
   - Tạo index online không khóa ghi trên PostgreSQL 18 bằng `node scripts/apply-indexes-concurrently.mjs --apply`.
   - Khởi động container bản mới để chạy migration Expand tự động trong advisory-locked transaction, sau đó đối soát sổ cái bằng `npm run db:migrations:status` (các giới hạn hiện hành về phạm vi index online và CLI `--migrate-only` xem tại [Sổ cái Nợ Dữ liệu `D-06`, `D-10`](../architecture/data/debt-and-readiness.md)).
2. **Chuyển lưu lượng an toàn:**
   - Với Nginx Canary (`infra/nginx/canary.upstream.conf.template`): kiểm tra bằng `node scripts/deploy/canary-rollout.mjs --weight=5 --error-ratio=0 --p99-ms=100` trước khi nâng dần tỷ lệ.
   - Với Blue-Green (`infra/nginx/blue-green.upstream.conf.template`): chạy dry-run `node scripts/deploy/blue-green-switch.mjs --target=green --dry-run`, kiểm tra `/health/ready` rồi mới cắt 100% lưu lượng.
   - Với Helm/Kubernetes: triển khai với cờ `--atomic --timeout 5m` (xem [deployment.md](deployment.md)).
3. **Giám sát cửa sổ 15 đến 30 phút sau phát hành:**
   - Theo dõi `GET /api/v1/status`, dashboard Grafana và 8 cảnh báo trong `infra/observability/alerts.yml`.
   - Chạy `node scripts/check-slo-health.mjs` xác nhận `errorRatio <= 0.01` và `worstP99Ms <= 1000`.
4. **Điều kiện kích hoạt Rollback ngay lập tức:**
   - Bùng phát `PolyglotErrorBudgetFastBurn`, `PolyglotCircuitBreakerOpen` hoặc `PolyglotDbPoolExhaustion` kéo dài quá 2 phút.
   - Chạy ngay `npm run ops:rollback -- --to-tag=<previous-stable-tag>` (xem chi tiết tại [backup-and-recovery.md](backup-and-recovery.md)) và lập báo cáo theo [postmortem-template.md](../runbooks/postmortem-template.md).
