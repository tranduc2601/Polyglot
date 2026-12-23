---
status: active
owner: architecture
last_verified: 2026-12-19
---

# ADR-0001: Kiến trúc 5 microservices độc lập với Fastify 5 và API Gateway

- Trạng thái: Đang áp dụng
- Phạm vi: `apps/gateway`, `apps/identity`, `apps/learning`, `apps/community`, `apps/tutor`, `packages/contracts`, `packages/runtime`

## Bối cảnh

Polyglot Platform kết hợp nhiều tải công việc có đặc tính hoàn toàn khác nhau: xác thực nhạy cảm (`identity`), học tập + SRS + thi thử (`learning`), ghép đôi thời gian thực + WebRTC signaling (`community`) và suy luận AI/STT có độ trễ cao (`tutor`). Nếu gộp chung một tiến trình monolithic, một đợt nghẽn từ AI Tutor hoặc WebRTC sẽ ảnh hưởng trực tiếp tới luồng đăng nhập và thi thử.

## Quyết định

Tách backend thành 5 dịch vụ Fastify 5 chạy độc lập trong cùng monorepo TypeScript (Node 24+, NodeNext):
1. `gateway` (cổng `4100`): điểm vào duy nhất `/api/v1`, chạy Gateway Security Shield, rate limit, giới hạn payload, gắn dấu vân tay thiết bị/IP và định tuyến.
2. `identity` (cổng `4101`): tài khoản, phiên đăng nhập, JWT + refresh token rotation, OAuth, khóa ngày sinh và phản hồi sản phẩm.
3. `learning` (cổng `4102`): giáo trình, placement 4 kỹ năng, mock exam, checkpoint, FSRS-5, mistake clinic, vault và pet.
4. `community` (cổng `4103`): ghép đôi 1:1, chống churn, an toàn phòng chat, xếp hạng và WebRTC signaling.
5. `tutor` (cổng `4104`): trợ lý học tập, lập lịch công bằng (`FairScheduler`), chuỗi AI/STT providers và bộ lọc PII.

Các service dùng chung schema tại `packages/contracts/` và lớp tiện ích HTTP/DB/bảo mật tại `packages/runtime/`, giao tiếp nội bộ qua `x-internal-key` (so sánh thời gian hằng).

## Hệ quả

Tích cực:
- Cô lập lỗi rõ ràng: nếu `tutor` quá tải hoặc provider AI bên ngoài chậm, các luồng `identity`, `learning` và `community` vẫn hoạt động bình thường.
- Cho phép đặt chính sách rate limit, kích thước body và giới hạn kết nối đồng thời riêng theo từng nhóm route tại Gateway.
- Tách cơ sở dữ liệu theo từng domain giúp phân quyền role PostgreSQL tối thiểu (`postgres-least-privilege.sql`).

Đánh đổi:
- Tăng độ phức tạp khi khởi chạy local (được xử lý bằng `scripts/dev.mjs` và `scripts/dev-preflight.ts`).
- Không thể join SQL trực tiếp giữa các domain; dữ liệu liên service đi qua hợp đồng API hoặc định danh chuẩn hóa (`userId`, `sessionId`).

## Phương án đã loại

- Modular Monolith trong một tiến trình duy nhất: dễ khởi chạy hơn nhưng không cô lập được tải AI/media và quyền truy cập DB theo role ở mức tiến trình.
- Express 4/5: hiệu năng phân tích JSON/schema và hệ sinh thái plugin TypeScript/hook vòng đời request yếu hơn Fastify 5.
