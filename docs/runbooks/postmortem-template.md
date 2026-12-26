---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Mẫu báo cáo Postmortem không đổ lỗi (Blameless Postmortem)

- **Tiêu đề sự cố:** `<Tóm tắt ngắn gọn>`
- **Mức độ nghiêm trọng:** `SEV1 | SEV2 | SEV3 | SEV4`
- **Thời điểm / Thời lượng:** `<YYYY-MM-DD HH:MM UTC>` (`<thời lượng>`)
- **Tác giả / Người điều phối sự cố (Incident Commander):** `<họ tên>`

## 1. Tác động tới người dùng và Error-Budget
- Tuyến/service bị ảnh hưởng:
- Availability SLI / tốc độ đốt error-budget ghi nhận được:
- Đỉnh độ trễ P99 (`ms`):
- Kiểm tra mất mát / sai lệch dữ liệu:

## 2. Phát hiện và dòng thời gian (UTC)
- `HH:MM` Cảnh báo kích hoạt / nhận báo cáo từ người dùng:
- `HH:MM` On-call tiếp nhận và thu thập gói chẩn đoán đã ẩn bí mật:
- `HH:MM` Cô lập được nguyên nhân gốc rễ:
- `HH:MM` Áp dụng biện pháp giảm thiểu (rollback / failover / rate limit):
- `HH:MM` SLO phục hồi (`node scripts/check-slo-health.mjs` = `ok: true`):

## 3. Phân tích nguyên nhân gốc rễ (Root Cause Analysis — Blameless)
- Tác nhân kích hoạt trực tiếp:
- Các yếu tố cộng hưởng (5 Whys):
- Lý do các lớp bảo vệ hiện có (Circuit Breaker / Rate Limit / Backpressure) đã hoặc chưa khoanh vùng được phạm vi ảnh hưởng:

## 4. Rút kinh nghiệm
- Điểm làm tốt:
- Điểm làm chậm quá trình phát hiện hoặc xử lý:

## 5. Hạng mục hành động khắc phục (Corrective Action Items)
| Hành động | Người phụ trách | Loại (`Prevent \| Detect \| Mitigate`) | Hạn hoàn thành | Trạng thái |
|---|---|---|---|---|
| `<hành động>` | `<người phụ trách>` | `Prevent` | `<ngày>` | `pending` |
