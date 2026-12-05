# Kiểm thử P15

- Lint, typecheck, build tĩnh, 70 unit test và 4 bài Firestore Rules/SDK qua emulator.
- Worker đã triển khai với Cron mỗi phút. Endpoint HTTPS trả 204 cho preflight đúng origin, 401 khi thiếu token và 404 khi origin khác. Xác thực token đúng/sai dự án, lập và huỷ lịch, bỏ qua phiên bản cũ, thử lại khi lỗi tạm thời và tránh gửi lặp cùng ca đã được kiểm thử với fixture.
- Playwright Chromium mô phỏng sự kiện Web Push và xác nhận thông báo 8 tiếng do service worker hiển thị. Chromium và WebKit đã qua hồi quy PWA, chấm công, WFH, lịch nghỉ và cài đặt trên build guest.
- CI ban đầu timeout khi chờ networkidle với Firebase thật. CI dùng build guest riêng cho các bài Playwright, vẫn chạy fixture đồng bộ và emulator rồi dựng lại bản production với cấu hình Firebase và Web Push trước khi xuất bản.
- WebKit có thể kẹt thao tác khi đồng hồ Playwright tạm dừng cả animation frame. Test chấm công đặt mốc giờ cố định và để timer giao diện chạy. Mô phỏng Web Push đã được chạy thêm ở scope GitHub Pages với cấu hình Web Push.
- CI cuối PASS toàn bộ verify-build và deploy. Cron production và RPC `OfficeReminders.sendDue` chạy thành công. URL GitHub Pages trả service worker mới với cache `du-gio-pwa-%2FWorkingTimeTracking%2F-e5efccf8a54ba86a`. [GitHub Actions](https://github.com/khoatdWork/WorkingTimeTracking/actions/runs/47483787458)
- Hosted Chromium PASS mục Nhắc giờ rời công ty, service worker đang điều khiển trang và hiển thị thông báo mô phỏng. Bundle production trỏ đúng Cloudflare Worker.
- Hosted WebKit trả HTTP 200 nhưng phiên Playwright bị timeout khi mở sổ hoặc điều hướng Settings. Chưa nghiệm thu giao diện hosted WebKit; hồi quy WebKit build guest PASS trên CI.
- Nhận Web Push từ nhà cung cấp trên điện thoại vật lý và đồng bộ Firebase của tài khoản thật — NOT RUN.
