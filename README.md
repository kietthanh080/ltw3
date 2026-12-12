# LTW3 — Hệ thống lớp học và thi trắc nghiệm

Backend được chia thành các Spring Boot service, mỗi service kết nối một database MySQL riêng. Cấu hình đang dùng Java 25, Maven và Spring Boot 4.2.

## Chia phần cho hai người

| Người | Service | Database | Bảng |
|---|---|---|---:|
| 1 | `auth-user-service` | `auth_db` | Tài khoản, vai trò, refresh token |
| 1 | `classroom-learning-service` | `learning_db` | Môn học, lớp, bài học, lịch, bài tập |
| 2 | `question-bank-service` | `question_bank_db` | Ngân hàng câu hỏi, đề mẫu |
| 2 | `exam-service` | `exam_db` | Lịch thi, lượt thi, câu trả lời, câu sai, đánh dấu, phiên thi, xếp hạng |
| 2 | `analytics-notification-service` | `analytics_db` | Thống kê chuyên đề, thông báo |

Mỗi người có thể làm phần mình trên máy riêng. Cơ sở dữ liệu không tự đồng bộ giữa hai máy; mỗi người chạy script SQL được giao trong [`database/`](database/README.md).

## Cấu trúc thư mục

```text
database/                         # SQL chia theo người
services/
  auth-user-service/              # API tài khoản
  classroom-learning-service/     # API lớp học và bài học
  question-bank-service/          # API câu hỏi và đề mẫu
  exam-service/                   # API lịch thi và kết quả
  analytics-notification-service/ # API thống kê và thông báo
```

Mỗi service có `pom.xml`, class `*Application.java` để khởi động và `src/main/resources/application.yml` để cấu hình MySQL. Các phần triển khai tiếp theo có thể đặt theo các package `controller`, `service`, `repository`, `entity`, `dto` trong package Java của service.

## Chuẩn bị và chạy

1. Cài Java 25 trở lên, Maven 3.6.3 trở lên và MySQL/MariaDB.
2. Chạy file SQL của người phụ trách trong MySQL Workbench.
3. Từ thư mục gốc, chạy từng service bằng Maven:

```sh
mvn -pl services/auth-user-service spring-boot:run
mvn -pl services/classroom-learning-service spring-boot:run
mvn -pl services/question-bank-service spring-boot:run
mvn -pl services/exam-service spring-boot:run
mvn -pl services/analytics-notification-service spring-boot:run
```

Các service mặc định dùng MySQL ở `localhost:3306`, user `root`, password rỗng; ghi đè bằng biến môi trường `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`. Cổng lần lượt là `8081` đến `8085` và có thể đổi bằng `SERVER_PORT`.
