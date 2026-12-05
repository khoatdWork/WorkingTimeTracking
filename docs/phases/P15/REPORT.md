# P15 — Web Push nhắc giờ rời công ty

GitHub Pages vẫn phục vụ app. Cloudflare Workers Free chạy lịch mỗi phút và giữ endpoint Web Push, giờ bắt đầu ca, phiên bản Firebase và thời điểm thử tiếp theo trong SQLite Durable Object. App gửi lịch khi sổ đã đồng bộ. Ca kết thúc, tạm dừng hoặc chuyển sang WFH sẽ hủy lịch sau khi đồng bộ.

Đăng nhập Google rồi mở **Cài đặt → Cài ứng dụng → Bật nhắc trên thiết bị này**. Trên iPhone/iPad từ 16.4, thêm app vào Màn hình chính rồi mở từ đó. Nếu bật trên thiết bị khác, lần bật mới thay đích nhận cho tài khoản.

Thông báo có thể đến sau mốc 8 tiếng do chu kỳ Cron hoặc thiết bị mất mạng. Nếu giờ về chỉ được lưu offline, lịch đã gửi vẫn có thể chạy trước lần đồng bộ tiếp theo.

## Triển khai

Ngày 05/12/2026, Cloudflare Worker `du-gio-office-reminders` chạy phiên bản `bb376059-fefe-494a-a5db-a12580f6124f` với Cron mỗi phút. GitHub Pages triển khai commit `7e3a427` lúc 12:32 (giờ Việt Nam). [GitHub Actions](https://github.com/khoatdWork/WorkingTimeTracking/actions/runs/47483787458)

Deploy Worker bằng Wrangler với `push/wrangler.jsonc`. Lưu JWK riêng P-256 và public key Web Push vào secret `VAPID_PRIVATE_JWK` và `VAPID_PUBLIC_KEY` của Worker. Giữ lại cùng khóa để các thiết bị đã đăng ký tiếp tục nhận. GitHub Actions dùng hai repository variables công khai `NEXT_PUBLIC_PUSH_WORKER_URL` và `NEXT_PUBLIC_PUSH_VAPID_KEY`.
