---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Ranh giới đồng hồ xác thực nội bộ (Internal Assertion Clock Boundary)

## 1. Bối cảnh sự cố

Trong hai lượt chạy kiểm thử trình duyệt, hệ thống trả về `SESSION_EXPIRED` mặc dù phiên QA vẫn đang hoạt động, chưa bị thu hồi và còn hạn khoảng 30 ngày. Lượt gọi sau bắt đầu lúc `2026-10-17T16:45:25.995Z` và hoàn tất trong khoảng `6ms`. Bản ghi trace được lưu riêng tư; cookie, thông tin đăng nhập và nội dung assertion không xuất hiện trong báo cáo này.

Lượt thăm dò đầu tiên gồm `732` request đều thành công. Một lượt thăm dò dài hơn trên cùng phiên hợp lệ đã tái hiện `10` lỗi trong `1.452` request đi qua trực tiếp Identity, luồng Learning → Identity và Gateway → Learning → Identity. Mã chẩn đoán tạm thời chỉ chạy sau khi xác minh chữ ký và ghi lại mốc thời gian số học (không ghi token hay principal). Cả `10` lần từ chối đều có giây cấp phát (`issued-at`) đi trước 1 giây so với giây mà bộ xác minh ghi nhận: ở `8` quan sát, đồng hồ mili-giây của bộ xác minh chậm hơn ranh giới giây đó đúng `1ms`; `2` quan sát vượt ranh giới ngay trong quá trình xác minh.

## 2. Nguyên nhân kỹ thuật

Bản cài đặt Node `24.16.0` trên Windows sử dụng đồng hồ nội suy cục bộ theo từng tiến trình với chu kỳ lấy mẫu lại định kỳ (xem [triển khai đồng hồ Windows](https://raw.githubusercontent.com/nodejs/node/v24.16.0/deps/v8/src/base/platform/time.cc) và [điểm vào current-time](https://raw.githubusercontent.com/nodejs/node/v24.16.0/deps/v8/src/base/platform/platform-win32.cc)). Cơ chế này tạo ra độ lệch nhỏ vài mili-giây giữa các tiến trình Node chạy song song trên cùng máy, đủ để khiến mốc giây nguyên của bên cấp phát nằm trước bên xác minh tại ranh giới giây.

## 3. Quy tắc thiết kế đã áp dụng

- **Bù ranh giới cấp phát 1 giây:** Mặc định khi phát hành assertion nội bộ, mốc `iat` bắt đầu sớm hơn `1` giây so với giây nguyên hiện tại của bên cấp phát. Bộ xác minh vẫn giữ nguyên tính nghiêm ngặt: từ chối claim ở tương lai, claim hết hạn, chữ ký sai và khoảng hiệu lực lớn hơn `60` giây (không nới lỏng dung sai phía verifier).
- **Không thay đổi đồng hồ nghiệp vụ:** Tham số thời gian truyền tường minh giữ nguyên hành vi cũ. Identity vẫn kiểm tra phiên thực và vai trò hiện tại trên từng request. Thời hạn phiên tài khoản, hạn nộp bài thi và đồng hồ ngày tính streak hoàn toàn không đổi. Độ lệch đồng hồ lớn hơn ngưỡng nhỏ này vẫn fail-closed; đồng bộ thời gian (NTP) ở môi trường triển khai vẫn bắt buộc.
- **Tách bạch mã lỗi:** Bộ xác minh Identity phân biệt rõ assertion nội bộ không hợp lệ với phiên tài khoản hết hạn: lỗi assertion nội bộ trả về `503 AUTHORITY_UNAVAILABLE`, còn phiên thực sự hết hạn hoặc bị thu hồi giữ nguyên `401 SESSION_EXPIRED`.

## 4. Kết quả xác minh

Bài kiểm thử hồi quy ranh giới `1ms` thất bại trước khi sửa và đạt sau khi áp dụng bản vá. Các kiểm tra native xác nhận truy cập hợp lệ trả `200`, chữ ký sai/claim tương lai/hết hạn trả `401`, lỗi authority trả `503`, và assertion bị chụp lại lập tức bị từ chối `401` ngay sau đăng xuất. Lượt chạy ranh giới 2 phút đạt `7.212/7.212` request và bộ hồi quy trình duyệt mở rộng đạt `32/32`. Mã chẩn đoán tạm thời đã được hoàn nguyên byte-for-byte trước khi chốt bản sửa; không còn bất kỳ log token chẩn đoán nào trong mã nguồn.
