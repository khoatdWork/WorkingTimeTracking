# Review P15

Firebase ID token quyết định chủ lịch. Phiên bản cloud chặn cập nhật lịch cũ khi nhiều thiết bị đồng bộ. Cron chỉ gửi khi đến hạn, và ca đã gửi không được đặt lại khi cập nhật ghi chú. SQLite lease tránh gửi song song và cho phép thử lại lỗi tạm thời.
