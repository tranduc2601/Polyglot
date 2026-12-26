---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Quy trình QA thiết bị Media vật lý (P10 Physical-Device Check)

Danh sách kiểm tra hướng người dùng hiện đặt tại **`<workspace-root>/Polyglot-kiem-tra-thu-cong.txt`** ngoài cây mã nguồn (tổng hợp hạng mục P09/P10 và các bước phụ thuộc thiết bị thật; thông tin đăng nhập QA cố ý không lưu trong kho Git). Đăng nhập UI A/B trên cổng `5196`/`5199` đã đạt; kết quả xác minh trên camera/micro vật lý cần thực hiện theo kịch bản bên dưới. Phạm vi bằng chứng hiện tại nằm trong `manual-qa-handoff-evidence.json` và `media-live-device-qa-evidence.json`.

Chỉ dùng URL QA P10 riêng (`http://127.0.0.1:5199` trên máy cục bộ) sau khi xác nhận dịch vụ đã sẵn sàng (tách biệt với P09 `5196` và dev frontend `5173`).

Các bước sau bắt buộc dùng **camera/micro vật lý thật** và hộp thoại cấp quyền thật của trình duyệt (bằng chứng thiết bị giả lập headless tại `media-full-app-qa-evidence.json` không thay thế bước nghiệm thu thiết bị vật lý):

1. Mở hai hồ sơ trình duyệt độc lập (hoặc một cửa sổ thường và một cửa sổ ẩn danh) để tách cookie phiên. Đăng ký hai tài khoản QA riêng có cùng ngôn ngữ luyện tập. Khi vào **Luyện cùng nhau (Practice together)**, xác nhận camera, micro và ghi hình đều mặc định **tắt**.
2. Trên một hồ sơ, bật camera/micro. Trước tiên từ chối quyền để kiểm tra trang xử lý lỗi sạch và không hiện trạng thái đang thu. Sau đó cấp quyền để kiểm tra bản xem trước thật và biểu tượng đang thu của hệ điều hành. Tắt thiết bị và xác nhận biểu tượng thu tắt theo.
3. Chủ động bật thiết bị, tìm đối tác và kiểm tra cảnh báo trước khi ghép với hai lựa chọn **Tắt (Turn off)** và **Giữ bật (Keep on)**. Thử chọn ẩn cảnh báo theo ngày một lần; chỉ báo thiết bị vẫn phải luôn hiển thị. Xác nhận sẵn sàng ở cả hai tài khoản để kết nối cuộc gọi và kiểm tra điều khiển nhận âm thanh/hình ảnh cục bộ.
4. Gửi yêu cầu ghi âm hoặc ghi hình từ tài khoản A. Xác nhận không có dữ liệu nào được ghi trước khi B đồng ý, và sau khi B đồng ý thì A vẫn phải bấm **Bắt đầu ghi (Start recording)**. Dừng và lưu tường minh trên trình duyệt A; phát lại để kiểm tra đủ cả hai người tham gia và xác nhận lịch sử đã lưu của B không chứa bản ghi của A.
5. Bắt đầu một phiên ghi có đồng thuận khác. Để B thu hồi đồng thuận ngay trong lúc đang ghi. Phiên ghi bên A phải dừng ngay lập tức và không hiển thị tùy chọn lưu đoạn chưa hoàn tất. Xóa các bản ghi trước đó của A.
6. Rời phòng, đăng xuất và chuyển tài khoản. Xác nhận chỉ báo thu đã tắt, âm thanh đã dừng và tài khoản mới không thấy bản ghi đã lưu của tài khoản cũ. Nếu điều kiện cho phép, thử ngắt thiết bị hoặc mạng giữa cuộc gọi và ghi nhận thông báo lỗi/phục hồi hiển thị.

Khi báo cáo kết quả: ghi rõ trình duyệt/phiên bản, hệ điều hành, thiết bị vật lý đã dùng, từng bước đạt/chưa đạt và nguyên văn thông báo lỗi (không cần tải tệp ghi hình lên). URL loopback này không phục vụ truy cập từ điện thoại hoặc thiết bị ở mạng khác.
