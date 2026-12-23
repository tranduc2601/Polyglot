# Changelog

Mọi thay đổi quan trọng của Polyglot Platform được ghi nhận tại tệp này theo chuẩn [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) và Semantic Versioning.

## [Unreleased]

### Documentation
- Hợp nhất toàn bộ tài liệu về một thư mục duy nhất `docs/` trong Git repo chính, phân loại gọn vào các nhóm `getting-started/`, `architecture/`, `api/`, `features/`, `design/`, `operations/`, `runbooks/`, `evidence/` và `archive/`.
- Bổ sung đầy đủ bộ tài liệu nhập môn (`README.md`, `getting-started.md`, `env-variables.md`, `glossary.md`), kiến trúc (`adr/`, `services/`, `data-model.md`, `diagrams/core-flows.md`), hợp đồng API (`api/README.md`, `error-codes.md`, `contracts.md`), vận hành (`deployment.md`, `observability.md`, `backup-and-recovery.md`, 4 runbook sự cố cụ thể) và bảo mật/CI-CD/phát hành (`security.md`, `testing.md`, `ci-cd.md`, `release-process.md`).

## [0.1.0] - 2026-12-17

### Security
- Hoàn thiện ma trận gia cố bảo mật 110/110 qua 9 pha hardening và kiểm định red-team.
- Triển khai Gateway Security Shield, Nginx WAF, rate limiting 7 nhóm, chống SQLi/XSS/CSRF/SSRF, CORS chặt và TLS/HSTS.
- Triển khai quản lý secret hỗ trợ `<NAME>_FILE`, xoay vòng khóa không gián đoạn (`INTERNAL_SECRET`, `JWT_SIGNING_KEY`, `DATA_ENCRYPTION_KEY`), RBAC/IDOR guards, OAuth PKCE và `postgres-least-privilege.sql`.

### Infrastructure & Operations
- Bổ sung CI/CD GitHub Actions (`ci.yml`, `security.yml`), `.githooks/pre-commit`, Docker multi-stage hardening (non-root, `read_only`, `cap_drop: ALL`), Helm Chart (`infra/helm/polyglot/`), Kustomize (`infra/k8s/`) và Terraform đa vùng (`infra/terraform/`).
- Bổ sung hệ thống sao lưu mã hóa AES-256-GCM (`PGENC1`), kiểm thử restore, rollback (`ops:rollback`), PostgreSQL 18 streaming replication (`infra/compose.replication.yaml`), Blue-Green và Canary scripts.
- Bổ sung giám sát Prometheus (`/metrics?format=prometheus`), 8 luật cảnh báo SLO (`alerts.yml`), Grafana dashboard, kiểm tra SLO (`check-slo-health.mjs`), gói chẩn đoán sạch (`collect-incident-bundle.mjs`) và chaos resilience tests.

### Added & Performance
- Hoàn thiện Master Upgrade v2: chế độ Basic mặc định tách biệt Cinematic3D, Pet/Dock UX, audio tốc độ chậm/micro, XP/mini-quiz, guided tour và DevTools guard trong chế độ thi.
- Bổ sung backpressure shedding, circuit breaker, dead-letter queue, caching/edge headers, Brotli/ETag, tối ưu hóa Vault bitmask facets + LRU cache và tối ưu đóng gói Vite (bỏ sao chép 3.8 GB audio khi build).
- Bổ sung cổng test PostgreSQL 18 native trên CI và quy trình `assets:sync` tải sẵn gói học liệu/audio từ GitHub Release.
