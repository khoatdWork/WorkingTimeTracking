# CONTEXT — Quy tắc giờ và ngày

P14: `needsOfficeCheckoutReminder` dựa trên ca văn phòng đang mở và ngưỡng 8 tiếng kể từ lúc bắt đầu ca, tính theo thời gian thực kể cả khi qua nửa đêm. Tạm dừng đóng ca theo cơ chế hiện tại, và tiếp tục làm việc bắt đầu một ca mới. Quy tắc nhắc độc lập với số giờ làm ròng và mục tiêu trong Cài đặt.

P13, 05/12/2026: `isOverdueSession` nhận diện ca mở quá 24 giờ. `grossSeconds` tạm loại ca đó khỏi tổng trong lúc chờ giờ về thực tế. `stopWork` hướng người dùng sửa ngày trước khi ghi giờ kết thúc vượt giới hạn. Dữ liệu ca mở cũ vẫn đọc được, ca đã kết thúc hợp lệ tiếp tục được tính như trước.

Implemented 09/11/2026, P1. `domain.ts` là nguồn duy nhất tính giờ, ngày VN, chỉ tiêu, bù giờ, WFH, validation và start/stop.

Contract: TrackerState schema 1, version integer, settings dailyMinutes/lunchMinutes/wfhLimit; days map YYYY-MM-DD, WorkDay có mode/request/kind/sessions/note. Timestamp epoch milliseconds, tổng giây nguyên. Không cộng giờ tương lai. Một ca đang chạy toàn sổ, ca không overlap, ca đã kết thúc <=24 giờ. Sessions theo ngày bắt đầu; phép tính gross chia qua nửa đêm. Nghỉ trưa trừ một lần trên mỗi ngày, pause là nghỉ thêm. Week Monday–Sunday, target weekdays trừ leave/holiday. Dư thiếu chỉ trong tập ngày caller truyền; reports truyền đúng tháng, không kéo tháng trước vào.

16 unit tests gồm domain + repository đã PASS, chi tiết docs/phases/P1/test-results.md. Phụ thuộc pure TS/Intl, không gọi Firebase/React. Callers overview/history/reports/editor/data; đổi contract phải cập nhật tất cả và rules nếu đổi shape.

Giới hạn: đồng hồ thiết bị, timezone VN cố định, ngày lễ tự đánh dấu, config tính lại toàn lịch sử. Storage cap 850 KB. Đã dùng Ponytail full/review/audit đọc snapshot tham chiếu, không cài plugin hệ thống.

P6: `addHolidays(state, fromDate, toDate, note, now)` tạo ngày lễ văn phòng cho khoảng ngày bao gồm cả hai đầu, cho phép tương lai và cùng ghi chú. Kiểm ngày thật trong 2000–2100 và thứ tự trước khi duyệt; clone một lần, validateState một lần. Từ chối nguyên thao tác nếu bất kỳ ngày nào đã có dữ liệu, báo rõ ngày và hướng tới Chỉnh sửa ngày, không ghi đè hoặc lưu dở dang. `removeHoliday` chỉ xóa khi ngày hiện vẫn là lễ. Cả hai clone state và dùng validateState (ngày, ghi chú tối đa 1000 ký tự, storage cap); schema không đổi. Unit tests bao phủ mục tiêu tuần/tháng, cuối tuần, xung đột dữ liệu, validation và khôi phục mục tiêu sau xóa.

P7, 10/11/2026: hai hàm trên được thay bằng `addTimeOff(state, kind, fromDate, toDate, note, now)` và `removeTimeOff(state, kind, date, now)` với kind=leave|holiday. Giữ nguyên kiểm ngày, tính nguyên khoảng, clone/validate và giới hạn; thông báo theo loại nghỉ. Mục Nghỉ phép dùng cùng đường lưu với lễ. targetSeconds/summarize đã loại leave/holiday nên không sửa phép tính, không cộng giờ tương lai hoặc thay schema. Thêm 4 unit tests cho nghỉ ngày mai, chỉ tiêu tuần/tháng, cuối tuần, trùng ca/kế hoạch/nghỉ/lễ, xóa đúng loại, validation và JSON/CSV. Tổng 44 unit PASS; chi tiết P7.

P4 additive contract: WorkDay.wfhHours?:8|10. Chỉ có trên kind=work/mode=wfh, sessions rỗng, ngày <= hôm nay VN. Thiếu field vẫn đọc/tính dữ liệu cũ đúng như trước; không có migration tự làm tròn ca WFH. workedSeconds trả đúng wfhHours*3600, bỏ qua lunch settings; tương lai không được cộng. startWork từ chối WFH mới. setWfhHours giữ request/note, thay mức cũ, không tự thay ngày có sessions. validateState từ chối ca qua nửa đêm chạm ngày fixed WFH để không cộng trùng/bỏ qua giờ. Trước khi dùng field mới trên nhiều thiết bị, cập nhật các app/tab PWA cũ; code cũ không hiểu giờ WFH cố định.
