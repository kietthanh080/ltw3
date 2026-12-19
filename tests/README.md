# Hướng dẫn kiểm thử hệ thống LTW3

Thư mục này chứa 2 bộ kiểm thử sẵn dùng cho toàn bộ 3 service (`auth-user-service`, `classroom-learning-service`, `exam-service`) và 22 bảng dữ liệu:

- **`tests/test-api.ps1`**: Script PowerShell tự động chạy hơn 70 test case (JWT `401`, RBAC `403`, Validation `400`, CRUD đầy đủ 22 bảng và tự động dọn sạch dữ liệu test sau khi chạy).
- **`tests/api-requests.http`**: Bộ request test thủ công từng bước (dùng trong VS Code extension **REST Client** hoặc **IntelliJ HTTP Client**).

---

## Bước 1: Chuẩn bị MySQL & nạp dữ liệu mẫu

1. Mở **XAMPP Control Panel** và bật **MySQL** (cổng mặc định `3306`, user `root`, mật khẩu rỗng).
2. Nạp 2 file SQL mẫu (nếu chưa nạp):

```powershell
cmd /c "C:\xampp\mysql\bin\mysql.exe -u root --default-character-set=utf8mb4 < D:\ltw3\database\01_nguoi_1_tai_khoan_lop_hoc.sql"
cmd /c "C:\xampp\mysql\bin\mysql.exe -u root --default-character-set=utf8mb4 < D:\ltw3\database\02_nguoi_2_cau_hoi_thi_thong_ke.sql"
```

Kiểm tra nhanh đã đủ 3 database (tổng 22 bảng):

```powershell
& "C:\xampp\mysql\bin\mysql.exe" -u root -e "SELECT table_schema, COUNT(*) AS tables FROM information_schema.tables WHERE table_schema IN ('auth_db','learning_db','exam_db') GROUP BY table_schema;"
```

Kết quả đúng: `auth_db` = `3`, `learning_db` = `8`, `exam_db` = `11`.

---

## Bước 2: Khởi chạy 3 Spring Boot service

### Cách 1 (Nhanh nhất — khuyến nghị): Chạy trực tiếp trong VS Code / IntelliJ

Mở lần lượt 3 file main class và bấm nút **Run** (trên hàm `main`):

1. `services/auth-user-service/src/main/java/vn/edu/ltw3/auth/AuthUserServiceApplication.java` → cổng **8081**
2. `services/classroom-learning-service/src/main/java/vn/edu/ltw3/learning/ClassroomLearningServiceApplication.java` → cổng **8082**
3. `services/exam-service/src/main/java/vn/edu/ltw3/exam/ExamServiceApplication.java` → cổng **8083**

> Chạy qua IDE dùng trực tiếp class đã biên dịch nên khởi động trong vài giây, không bị chờ tải plugin Maven.

### Cách 2: Chạy bằng Maven CLI (mở 3 cửa sổ Terminal riêng)

```powershell
mvn -pl services/auth-user-service spring-boot:run
mvn -pl services/classroom-learning-service spring-boot:run
mvn -pl services/exam-service spring-boot:run
```

*(Nếu máy chưa thêm `mvn` vào `PATH`, thay `mvn` bằng đường dẫn `mvn.cmd` trên máy hoặc chạy theo Cách 1 trong IDE.)*

---

## Bước 3: Chạy kiểm thử

### Cách A: Chạy test tự động toàn bộ hệ thống (`test-api.ps1`)

Mở PowerShell tại `D:\ltw3` và chạy:

```powershell
# Test đầy đủ cả 3 service (yêu cầu 8081, 8082, 8083 đều đang chạy)
powershell -ExecutionPolicy Bypass -File .\tests\test-api.ps1
```

Hoặc chỉ test riêng từng service (luôn cần `auth-user-service` ở cổng 8081 để lấy JWT token):

```powershell
# Chỉ test auth-user-service (8081)
powershell -ExecutionPolicy Bypass -File .\tests\test-api.ps1 -Service auth

# Chỉ test classroom-learning-service (8081 + 8082)
powershell -ExecutionPolicy Bypass -File .\tests\test-api.ps1 -Service learning

# Chỉ test exam-service (8081 + 8083)
powershell -ExecutionPolicy Bypass -File .\tests\test-api.ps1 -Service exam
```

Khi tất cả thành công, dòng cuối sẽ hiển thị:
`KET QUA KIEM THU: PASS = ... | FAIL = 0`

### Cách B: Test thủ công từng API (`api-requests.http`)

1. Cài extension **REST Client** (`humao.rest-client`) trong VS Code (hoặc mở trực tiếp trong IntelliJ).
2. Mở file `tests/api-requests.http`.
3. Bấm **Send Request** lần lượt các mục đăng nhập (`1.2`, `1.3`, `1.4`) để tự động lưu `adminToken`, `teacherToken`, `studentToken`.
4. Bấm **Send Request** các mục còn lại để kiểm tra chi tiết phản hồi JSON và mã HTTP (`200`, `201`, `204`, `400`, `401`, `403`).

---

## Tài khoản mẫu dùng để test

Mật khẩu chung cho tất cả tài khoản seed là **`password`**:

| ID | Username | Email | Vai trò |
|---:|---|---|---|
| `1` | `admin` | `admin@ltw3.edu.vn` | `ADMIN` |
| `2` | `gv_an` | `nguyenvanan@ltw3.edu.vn` | `TEACHER` |
| `3` | `gv_binh` | `tranthibinh@ltw3.edu.vn` | `TEACHER` |
| `4` | `sv_cuong` | `levancuong@ltw3.edu.vn` | `STUDENT` |
| `5` | `sv_dung` | `phamthidung@ltw3.edu.vn` | `STUDENT` |
| `6` | `sv_em` | `hoangvanem@ltw3.edu.vn` | `STUDENT` |

---

## Danh mục kiểm thử chính trong `test-api.ps1`

| Nhóm | Nội dung kiểm tra |
|---|---|
| **Xác thực JWT** | Thiếu header `Authorization` hoặc token giả mạo trên cả 3 service → `401 Unauthorized` |
| **Auth Flow** | Login bằng username/email, sai mật khẩu (`401`), `/api/auth/me`, đăng ký tự ép vai trò `STUDENT` (`201`), refresh token (`200`), logout thu hồi token (`200`), refresh lại sau logout bị chặn (`401`) |
| **Phân quyền RBAC** | `STUDENT` không xem được danh sách user/dữ liệu sinh viên khác (`403`), không tự nâng `roleId` (`403`), xin vào lớp luôn bị ép `PENDING` + `progressPercent = 0`, không tạo được môn học/câu hỏi/thông báo (`403`); `TEACHER` không tạo được role (`403`) |
| **Validation** | Sai định dạng email/username/mật khẩu (`400`), mã môn/joinCode sai (`400`), `startTime >= endTime` (`400`), `maxAttempts < 1` (`400`), `passScore`/`score`/`bestScore` ngoài `[0, 10]` (`400`), `totalCorrect > totalAttempted` (`400`) |
| **CRUD 22 bảng** | Tạo (`201`), đọc/lọc (`200`), cập nhật (`200`), đánh dấu đã đọc (`PATCH`), xóa dọn sạch (`204`) trên toàn bộ 3 database |
