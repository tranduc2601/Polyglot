---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Thử trên laptop, iPhone và Android trong mạng nội bộ

Laptop dùng `http://localhost:5173/?view=basic` để mở Basic khi cần khôi phục. Lệnh `npm run dev` giờ kiểm tra phiên đã chạy trước khi mở dịch vụ mới; không tự dừng tiến trình đang hoạt động.

`localhost` trên điện thoại là chính điện thoại. Đợt kiểm tra 23/10 xác định IP LAN của laptop là `192.168.2.69`; địa chỉ VPN `26.127.54.207` không được dùng cho trình chạy LAN này.

## Mở môi trường

PowerShell, thư mục `<repo-root>`:

```powershell
npm run dev
```

Nếu lệnh đang phục vụ ứng dụng, giữ cửa sổ đó và mở PowerShell khác để chạy:

```powershell
npm run dev:lan -- 192.168.2.69
```

Trình chạy LAN phục vụ frontend HTTPS riêng ở cổng 5443, dùng lại backend 4100 hiện tại; không tạo thêm database hoặc sửa cấu hình backend. Cổng 5444 chỉ cho tải chứng chỉ CA công khai, không cho đọc key/password hay các file khác. Hai điện thoại cần cùng mạng nội bộ với laptop; không dùng dữ liệu di động ở bước này. Khi laptop đổi IP phải dùng IP mới và tạo lại chứng chỉ phù hợp.

## Tin cậy chứng chỉ trên máy thử

Camera/mic của trình duyệt cần secure context; HTTP qua IP LAN chưa đủ. Xem [MDN](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).

1. Trên điện thoại, tải chứng chỉ tại `http://192.168.2.69:5444/polyglot-local-qa.cer`.
2. iPhone: cài hồ sơ chứng chỉ vừa tải trong Settings; sau đó vào Settings → General → About → Certificate Trust Settings và bật tin cậy cho **Polyglot Local QA**. [Hướng dẫn Apple](https://support.apple.com/en-us/102390).
3. Android: dùng cài đặt bảo mật của máy để cài chứng chỉ CA vừa tải, rồi thử bằng Chrome. Đường dẫn/nút có thể khác theo hãng và phiên bản. [Hướng dẫn quản lý chứng chỉ Google](https://support.google.com/pixelphone/answer/2844832?hl=en).
4. Mở `https://192.168.2.69:5443/?view=basic`. Khi chứng chỉ đã được tin cậy đúng, trình duyệt không còn cảnh báo chứng chỉ. Không lấy việc bỏ qua cảnh báo HTTPS làm bằng chứng camera/mic hoạt động.

Việc cài/tin cậy trên điện thoại là thao tác người dùng; trình chạy không tự cài CA vào Windows hoặc điện thoại. Chứng chỉ này dùng cho QA nội bộ, hạn30ngày. Sau đợt thử có thể gỡ riêng **Polyglot Local QA** trong quản lý chứng chỉ/hồ sơ; không xóa toàn bộ chứng chỉ khác.

Nếu không tải được chứng chỉ, kiểm tra điện thoại/laptop cùng mạng, cửa sổ LAN còn chạy, Wi-Fi không cách ly thiết bị và Windows có cho phép ứng dụng trên mạng riêng. Không cần tắt toàn bộ firewall. Chưa có kiểm chứng kết nối từ điện thoại thật trong lượt triển khai này.

## Hai tài khoản và phạm vi được thử

- iPhone đăng nhập tài khoản A, Android đăng nhập tài khoản B; hai thiết bị có cookie riêng. Có thể dùng laptop với một cửa sổ thường và một cửa sổ riêng tư để thử text/account trước.
- Kiểm tra đăng nhập, mở đúng khóa/bài, đổi Basic/Cinematic và bản nháp/tiến độ trước.
- Camera/mic đã được người dùng báo hoạt động ổn ở phạm vi chưa xác định. HTTPS không tự bật media backend, không tự cấp quyền thiết bị hoặc consent ghi.
- Chỉ thử gọi/ghi khi app báo capability media có sẵn: A yêu cầu ghi, B đồng ý, A bấm bắt đầu; B rút đồng ý thì phải dừng. Lưu/phát/xóa ở A; B không được thấy clip của A. Không gửi clip riêng tư vào chat.
- Nếu app báo media chưa được cấu hình, ghi đúng thông báo để executor chuẩn bị QA media riêng; không đổi flag/migration của runtime đang được bảo vệ để lấy kết quả đạt.
- Hai máy cùng LAN chưa chứng minh kết nối khác mạng hoặc TURN. Không mở router/public tunnel trong hướng dẫn này.

Kết quả người dùng ghi vào `<workspace-root>/Polyglot-kiem-tra-thu-cong.txt`. Môi trường LAN phụ thuộc tiến trình đang chạy; đây không phải dịch vụ được cài đặt hoặc triển khai công khai.

## Thi và chuyển tab

Ứng dụng đã có `visibilitychange`, trạng thái visible/hidden, fullscreen enter/exit, thời gian hoạt động từng câu, writer lease và chống replay/sequence collision. [Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) cho biết trang có hiển thị; blur đơn lẻ không đủ để kết luận chuyển tab/gian lận. Không tự trừ điểm hoặc ban chỉ vì một sự kiện.

Các bước còn cần người thật: fullscreen/Escape, chuyển tab/thu nhỏ, permission popup, bộ gõ IME và reload/submit. Deadline/chấm điểm do server quyết định; telemetry phía trình duyệt là bằng chứng có giới hạn, không chứng thực thiết bị thứ hai.
