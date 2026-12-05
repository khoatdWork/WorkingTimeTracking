# P13 — Khôi phục ca quên chấm giờ về

Ngày 05/12/2026. Ca chưa kết thúc được lưu với `end: null`. Sau 24 giờ, thao tác chấm giờ về theo đồng hồ hiện tại bị từ chối vì ca đã đóng có giới hạn 24 giờ. Ca vẫn mở và chặn bắt đầu ca mới.

Màn Hôm nay hiển thị nút Sửa giờ về của ca trước, kể cả ngày nghỉ hôm nay. Nút mở trình sửa của ngày bắt đầu ca. Ca mở quá 24 giờ hiển thị trạng thái Cần bổ sung giờ về và tạm loại khỏi tổng giờ. Lưu giờ về thực tế khôi phục phép tính từ hai mốc giờ đã ghi và cho phép vào ca mới. Ca qua nửa đêm chưa quá 24 giờ vẫn có thể kết thúc theo giờ hiện tại.

Kiểm tra trên bản build local và Firestore emulator. Hosted Firebase, thiết bị vật lý và triển khai bản sửa nằm ngoài phạm vi kiểm tra này.
