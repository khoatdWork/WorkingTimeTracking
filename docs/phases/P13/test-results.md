# Kiểm thử P13

- Lint, typecheck, production build và 66 unit test PASS.
- Firestore emulator với Java 21, 4 bài kiểm tra Rules/SDK PASS.
- Playwright Today trên build cuối PASS với Chromium và WebKit. Kiểm tra ca quá hạn khi màn hình đang mở và sau tải lại, tổng giờ tạm loại ca, lưu giờ về rồi vào ca mới. Kiểm tra ca WFH cũ trên ngày nghỉ, giữ nguyên timestamp giờ vào, loại ca và trạng thái request. Axe PASS ở 320px cho ca quá hạn.
- Bộ Playwright đầy đủ PASS trên Chromium và WebKit, gồm chấm công, WFH, lễ, nghỉ phép, cài đặt, PWA và fixture đồng bộ/an toàn dữ liệu. Chạy lại Today riêng trên build cuối sau khi điều chỉnh bố cục thông báo.
- Firebase hosted và thiết bị vật lý — NOT RUN.
