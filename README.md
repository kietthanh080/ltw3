# LTW3 — Hệ thống lớp học và thi trắc nghiệm

Backend được gộp thành **3 Spring Boot service chính**, mỗi service kết nối một database MySQL riêng (tổng cộng 22 bảng). Cấu hình đang dùng Java 25, Maven và Spring Boot 4.2.

## Chia phần cho hai người

| Người | Service | Cổng | Database | Bảng |
|---|---|---:|---|---:|
| 1 | `auth-user-service` | `8081` | `auth_db` | Tài khoản, vai trò, refresh token (3 bảng) |
| 1 | `classroom-learning-service` | `8082` | `learning_db` | Môn học, lớp, thành viên, chương, bài học, tiến độ, lịch học, bài tập (8 bảng) |
| 2 | `exam-service` | `8083` | `exam_db` | Ngân hàng câu hỏi, đề mẫu, lịch thi, lượt thi, câu trả lời, câu sai, đánh dấu, phiên thi, xếp hạng, thống kê chuyên đề, thông báo (11 bảng) |

Mỗi người có thể làm phần mình trên máy riêng. Cơ sở dữ liệu không tự đồng bộ giữa hai máy; mỗi người chạy script SQL được giao trong [`database/`](database/README.md). Cả hai script đã kèm bộ dữ liệu mẫu đồng bộ ID chéo để chạy thử đầy đủ các luồng.

## Cấu trúc thư mục

```text
database/                         # SQL chia theo người (kèm dữ liệu mẫu)
services/
  auth-user-service/              # API tài khoản & phân quyền (port 8081)
  classroom-learning-service/     # API lớp học, bài học & bài tập (port 8082)
  exam-service/                   # API ngân hàng câu hỏi, thi, thống kê & thông báo (port 8083)
```

Mỗi service có `pom.xml`, class `*Application.java` để khởi động và `src/main/resources/application.yml` để cấu hình MySQL. Các phần triển khai tiếp theo có thể đặt theo các package `controller`, `service`, `repository`, `entity`, `dto` trong package Java của service.

## Chuẩn bị và chạy

1. Cài Java 25 trở lên, Maven 3.6.3 trở lên và MySQL 8.0+ / MariaDB 10.4+.
2. Chạy file SQL của người phụ trách trong MySQL Workbench (hoặc CLI).
3. Từ thư mục gốc, chạy từng service bằng Maven:

```sh
mvn -pl services/auth-user-service spring-boot:run
mvn -pl services/classroom-learning-service spring-boot:run
mvn -pl services/exam-service spring-boot:run
```

Các service mặc định dùng MySQL ở `localhost:3306`, user `root`, password rỗng; ghi đè bằng biến môi trường `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`. Cổng mặc định lần lượt là `8081`, `8082`, `8083` và có thể đổi bằng `SERVER_PORT`.

## Tài khoản mẫu (Seed Data)

Mật khẩu mẫu dùng chung cho toàn bộ tài khoản test trong `auth_db.users` là `password` (BCrypt hash):

| ID | Username | Vai trò |
|---:|---|---|
| `1` | `admin` | `ADMIN` |
| `2` | `gv_an` | `TEACHER` |
| `3` | `gv_binh` | `TEACHER` |
| `4` | `sv_cuong` | `STUDENT` |
| `5` | `sv_dung` | `STUDENT` |
| `6` | `sv_em` | `STUDENT` |

## Danh sách API chính

Mỗi nhóm tài nguyên bên dưới đều hỗ trợ chuẩn REST (`GET`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}`) trừ các endpoint chuyên biệt được ghi chú riêng:

- **`auth-user-service` (`http://localhost:8081`)**:
  - `/api/auth`: `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`, `GET /me` (`Bearer <accessToken>`)
  - `/api/roles`, `/api/users` (`?roleId=`, `?active=`), `/api/refresh-tokens` (`GET`, `GET /{id}`, `PATCH /{id}/revoke`, `DELETE /{id}`)
- **`classroom-learning-service` (`http://localhost:8082`)**:
  - `/api/subjects`, `/api/classrooms` (`?subjectId=&teacherId=&joinCode=`), `/api/classroom-members` (`?classroomId=&studentId=&status=`), `/api/sections` (`?classroomId=`)
  - `/api/lessons` (`?sectionId=`), `/api/lesson-progress` (`?studentId=&lessonId=`), `/api/class-schedules` (`?classroomId=&status=`), `/api/classroom-assignments` (`?classroomId=&sectionId=`)
- **`exam-service` (`http://localhost:8083`)**:
  - `/api/questions` (`?subjectId=&sectionTag=&difficulty=&type=`), `/api/mock-exams` (`?subjectId=&examType=&isPublic=`), `/api/exam-schedules` (`?classroomId=&subjectId=&status=`)
  - `/api/exam-attempts` (`?studentId=&mockExamId=&subjectId=&status=`), `/api/attempt-answers` (`?attemptId=`), `/api/wrong-questions` (`?studentId=&subjectId=`), `/api/bookmarks` (`?studentId=&subjectId=`), `/api/exam-sessions` (`?studentId=`, dùng `/{attemptId}`)
  - `/api/leaderboard` (`?mockExamId=&studentId=`), `/api/topic-stats` (`?studentId=&subjectId=`), `/api/notifications` (`?userId=&isRead=`, kèm `PATCH /{id}/read`)

### API luồng nghiệp vụ (Giai đoạn 2)

- **`auth-user-service` (`http://localhost:8081`)**:
  - `PUT /api/auth/me` — cập nhật hồ sơ cá nhân của user đang đăng nhập.
  - `PUT /api/auth/change-password` — đổi mật khẩu và thu hồi toàn bộ refresh token cũ.
  - `POST /api/auth/logout-all` — đăng xuất khỏi mọi thiết bị (thu hồi tất cả refresh token đang hoạt động).
- **`classroom-learning-service` (`http://localhost:8082`)**:
  - `POST /api/classrooms/join` — sinh viên gửi yêu cầu tham gia lớp bằng `joinCode` (`PENDING`).
  - `PATCH /api/classroom-members/{id}/status` — giảng viên/ADMIN duyệt hoặc chặn thành viên.
  - `POST /api/lessons/{id}/complete` — đánh dấu hoàn thành bài học và tự động tính lại `progress_percent` của lớp.
  - `GET /api/classrooms/{id}/overview` — trả dữ liệu tổng quan lớp học (môn, thành viên đã duyệt, cây `sections → lessons`, lịch học, bài tập).
- **`exam-service` (`http://localhost:8083`)**:
  - `POST /api/exam-attempts/start` — bắt đầu hoặc khôi phục lượt thi (lọc bỏ cờ `"correct"` khỏi `optionsJson`).
  - `PUT /api/exam-sessions/{attemptId}/save` — lưu nháp đáp án tự động trong phiên thi.
  - `POST /api/exam-attempts/{id}/submit` — nộp bài, tự chấm điểm (`SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `FILL_BLANK`) và tự động cập nhật `user_wrong_questions`, `exam_leaderboard`, `user_topic_stats`, `notifications` rồi xóa `exam_sessions`.
  - `GET /api/exam-attempts/{id}/result` — xem kết quả chi tiết kèm đáp án đúng và giải thích.
  - `POST /api/mock-exams/review-wrong` — tạo nhanh đề ôn tập từ danh sách câu làm sai của sinh viên.
  - `PATCH /api/notifications/read-all` — đánh dấu đã đọc toàn bộ thông báo của user hiện tại.

### Giao tiếp nối chéo giữa 3 service (`RestClient` — Giai đoạn 3)

3 service gọi qua lại qua các endpoint nội bộ `/internal/**` (xác thực bằng header `X-Internal-Service-Key`):

- **`auth-user-service` (`8081`)**: `GET /internal/users/{id}`, `GET /internal/users/batch?ids=...`.
- **`classroom-learning-service` (`8082`)**:
  - `GET /internal/classrooms/{classroomId}/members/{studentId}/approved` (cho `exam-service` kiểm tra quyền thi).
  - Gọi `8081`: tự ghép `teacherName`/`teacherEmail` vào `/api/classrooms`, `studentName`/`studentEmail`/`studentAvatarUrl` vào `/api/classroom-members`, và trả kèm `teacher` + `members` trong `/api/classrooms/{id}/overview`.
  - Gọi `8083`: khi tạo/sửa `classroom_assignments`, kiểm tra `mockExamId` tồn tại và tự động bắn thông báo `ASSIGNMENT` cho các sinh viên `APPROVED` trong lớp.
- **`exam-service` (`8083`)**:
  - `GET /internal/exams/mock-exams/{id}`, `POST /internal/exams/notifications/bulk`.
  - Gọi `8082`: khi sinh viên gọi `POST /api/exam-attempts/start` cho lịch thi có `classroomId`, chặn `403` nếu sinh viên chưa `APPROVED`.
  - Gọi `8081`: tự ghép `studentName`/`studentEmail`/`studentAvatarUrl` vào `/api/leaderboard`.

Biến môi trường cấu hình (đã có giá trị mặc định cho máy local): `INTERNAL_API_KEY`, `AUTH_SERVICE_URL` (`http://localhost:8081`), `LEARNING_SERVICE_URL` (`http://localhost:8082`), `EXAM_SERVICE_URL` (`http://localhost:8083`).

## Bảo mật & Phân quyền (JWT + RBAC)

- **Public endpoints** (không cần token): `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`.
- **Protected endpoints**: Mọi API `/api/**` còn lại trên cả 3 service đều yêu cầu header `Authorization: Bearer <accessToken>` (ký bằng HS256 với cùng biến môi trường `JWT_SECRET`). Thiếu hoặc sai token trả về `401 Unauthorized`.
- **Phân quyền vai trò (`ADMIN` / `TEACHER` / `STUDENT`)**:
  - `POST /api/auth/register` luôn gán vai trò mặc định `STUDENT` (chống leo thang đặc quyền).
  - `ADMIN` toàn quyền trên tài khoản, vai trò (`roles`), tạo/xóa user và toàn bộ tài nguyên hệ thống.
  - `TEACHER` được tạo/sửa/xóa môn học, lớp học, chương, bài học, lịch học, bài tập, ngân hàng câu hỏi, đề mẫu, lịch thi, bảng xếp hạng, thống kê chuyên đề và thông báo.
  - `STUDENT` chỉ được xem nội dung công khai/học tập, tự gửi yêu cầu vào lớp (`PENDING`), cập nhật tiến độ học của chính mình, làm bài/ôn câu sai/đánh dấu của chính mình và đánh dấu đã đọc thông báo của chính mình (truy cập trái quyền trả `403 Forbidden`).
