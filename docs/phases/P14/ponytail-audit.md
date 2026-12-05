# Audit phạm vi P14

Tính năng đọc sổ và không tạo thao tác ghi hay hàng đợi riêng. Việc tìm ca đang mở chỉ chạy lại khi state sổ thay đổi. Khi trình duyệt tạm dừng trang, lần mở lại kiểm tra bằng giờ hiện tại. Phạm vi audit là luồng nhắc giờ về.
