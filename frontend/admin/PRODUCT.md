# PRODUCT.md — LTW3 Cổng Quản Trị Lớp Học & Thi Trắc Nghiệm

## Mục tiêu sản phẩm
Cổng quản trị nội bộ dành cho **Quản trị viên (`ADMIN`)** và **Giảng viên (`TEACHER`)** vận hành hệ thống **LTW3 — Lớp học và Thi trắc nghiệm**, kết nối trực tiếp 3 Spring Boot microservice:
- `auth-user-service` (`http://localhost:8081`): tài khoản, vai trò, phiên refresh token, hồ sơ cá nhân.
- `classroom-learning-service` (`http://localhost:8082`): môn học, lớp học, duyệt thành viên, chương, bài học, lịch học, bài tập.
- `exam-service` (`http://localhost:8083`): ngân hàng câu hỏi, đề mẫu, lịch thi, giám sát lượt thi, bảng xếp hạng, thống kê chuyên đề, thông báo.

## Đối tượng & Vai trò vận hành
- **`ADMIN`**: Toàn quyền hệ thống, bao gồm quản lý tài khoản, vai trò, thu hồi phiên đăng nhập và toàn bộ lớp học + thi trắc nghiệm.
- **`TEACHER`**: Vận hành môn học, lớp học, duyệt sinh viên vào lớp, biên soạn chương/bài học/lịch học/bài tập, quản lý ngân hàng câu hỏi, đề thi, lịch thi, giám sát lượt thi, bảng xếp hạng, thống kê chuyên đề và gửi thông báo. Mục quản trị tài khoản/vai trò hệ thống được ẩn khỏi giao diện giảng viên.
- **`STUDENT`**: Không có quyền truy cập trang quản trị (bị từ chối ngay sau bước kiểm tra vai trò).

## Kịch bản sử dụng cốt lõi
1. Duyệt nhanh yêu cầu sinh viên xin tham gia lớp (`PENDING` → `APPROVED` / `BLOCKED`).
2. Tạo lớp học, sao chép mã tham gia (`joinCode`), dựng cây `Chương → Bài học`, lên lịch học và giao bài tập.
3. Soạn câu hỏi trắc nghiệm (`SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `FILL_BLANK`) bằng trình tạo phương án trực quan, lắp ghép thành Đề mẫu và mở Lịch thi.
4. Giám sát lượt thi (`IN_PROGRESS`, `SUBMITTED`, `EXPIRED`), xem chi tiết bài làm đã chấm, theo dõi bảng xếp hạng, thống kê chuyên đề và gửi thông báo.
