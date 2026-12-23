---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Architecture Decision Records (ADR)

Thư mục này lưu các quyết định kiến trúc quan trọng của Polyglot Platform, ghi rõ bối cảnh, lựa chọn đã chốt, lý do và hệ quả đánh đổi.

## Danh sách ADR

| Mã | Quyết định | Trạng thái |
|---|---|---|
| [ADR-0001](0001-fastify5-microservices.md) | Kiến trúc 5 microservices độc lập với Fastify 5 và API Gateway | Đang áp dụng |
| [ADR-0002](0002-pglite-local-postgres18-prod.md) | Hệ lưu trữ kép PGlite cho local và PostgreSQL 18 theo domain cho production | Đang áp dụng |
| [ADR-0003](0003-independent-language-axes.md) | Tách độc lập 3 trục ngôn ngữ: UI Locale, Explanation Locale và Course Language | Đang áp dụng |
| [ADR-0004](0004-basic-vs-cinematic3d-threejs.md) | Tách chế độ trình bày Basic (CSS) và Cinematic3D (Three.js) khỏi Light/Dark Theme | Đang áp dụng |
| [ADR-0005](0005-jsonb-vs-relational-boundaries.md) | Ranh giới sử dụng JSONB và bảng quan hệ chuẩn hóa | Đang áp dụng |
| [ADR-0006](0006-immutability-triggers-vs-erasure.md) | Xung đột giữa Immutability Triggers và Quyền xóa dữ liệu (Per-User Tombstone & Hold) | Đang áp dụng |
| [ADR-0007](0007-two-tier-idempotency.md) | Kiến trúc Idempotency 2 tầng (`api_idempotency_keys` và bảng `*_commands`/`*_receipts`) | Đang áp dụng |
| [ADR-0008](0008-single-replica-in-process-state.md) | Ranh giới trạng thái In-Process (Single-Replica Baseline) và Điều kiện Scale ngang | Đang áp dụng |

## Quy ước thêm ADR mới

1. Đặt tên theo mẫu `NNNN-ten-ngan-kebab-case.md` tăng dần số thứ tự.
2. Giữ đủ 4 mục: Bối cảnh, Quyết định, Hệ quả và Phương án đã loại.
3. Không sửa nội dung ADR cũ khi quyết định thay đổi; tạo ADR mới và đánh dấu ADR cũ là `Đã thay thế bởi ADR-XXXX`.
