# Kiểm thử P14

- Lint, typecheck, production build và 67 unit test PASS. Unit test bao phủ mốc trước 8 tiếng 1ms, đúng 8 tiếng, ca qua ngày, ca đã kết thúc và WFH.
- Firestore emulator với Java 21 PASS, gồm 4 bài kiểm tra Rules/SDK.
- Fixture đồng bộ và an toàn dữ liệu PASS trên Chromium và WebKit.
- Lần chạy browser với cấu hình Firebase có sẵn: Chromium Today PASS. WebKit dừng khi chờ networkidle ở lần mở đầu tiên. Chạy lại browser với build guest cô lập và kiểm tra Firebase bằng fixture riêng.
- Build guest: Playwright Today PASS trên Chromium và WebKit. Kiểm tra chưa nhắc trước ngưỡng, hiện ở Lịch sử sau ngưỡng, nút Về Hôm nay, tải lại, ẩn khi lưu giờ về và axe ở 320px.
- Toàn bộ Playwright trên build guest PASS, gồm chấm công, WFH, lễ, nghỉ phép, cài đặt và PWA.
- Firebase hosted và thiết bị vật lý — NOT RUN.
