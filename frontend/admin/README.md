# LTW3 — Giao diện Cổng Quản Trị (`ADMIN` & `TEACHER`)

Giao diện trang quản trị xây dựng theo chuẩn **`pbakaus/impeccable` (chế độ `Operate`)** với hệ màu **OKLCH 60-30-10** học thuật, không cần bước build phức tạp (`node_modules` = 0).

## Cách chạy nhanh

Mở terminal tại thư mục gốc `D:\ltw3` và chạy:

```powershell
node frontend/admin/server.mjs
```

Sau đó mở trình duyệt tại: **`http://localhost:3000`** *(có thể đổi cổng bằng biến môi trường `ADMIN_UI_PORT`)*.

## Hai chế độ sử dụng

1. **Kết nối trực tiếp 3 Spring Boot backend (mặc định)**:
   - Đảm bảo 3 service đang chạy ở `8081` (`auth-user-service`), `8082` (`classroom-learning-service`), `8083` (`exam-service`).
   - Đăng nhập bằng tài khoản seed: `admin` / `password` hoặc `gv_an` / `password`.
   - Giao diện tự động gửi `Authorization: Bearer <accessToken>`, tự làm mới token qua `/api/auth/refresh` khi hết hạn và chặn tài khoản `STUDENT`.
2. **Chế độ Xem trước (Seed LTW3)**:
   - Bấm **Xem trước (ADMIN)** hoặc **Xem trước (TEACHER)** ngay trên màn hình đăng nhập để kiểm thử toàn bộ giao diện, phân quyền RBAC và thao tác CRUD trên bộ dữ liệu mẫu mà không cần bật backend.

## Cấu trúc thư mục

```text
frontend/admin/
├── PRODUCT.md           # Mô tả sản phẩm & vai trò vận hành (Impeccable)
├── DESIGN.md            # Quy chuẩn màu OKLCH, typography & chống AI slop
├── server.mjs           # Máy chủ tĩnh Node.js siêu nhẹ (mặc định cổng 3000)
├── index.html           # Trang gốc tải font Be Vietnam Pro & JetBrains Mono
├── css/
│   ├── tokens.css       # Bảng token OKLCH Light/Dark Mode (60-30-10)
│   ├── layout.css       # Khung Login, Sidebar Slate-Navy, Topbar & Responsive
│   └── components.css   # Bảng dữ liệu, Metric Strip, Drawer, Modal, Badge, Skeleton
└── js/
    ├── app.js           # Điều phối shell, phân quyền sidebar, theme & routing
    ├── api.js           # Client gọi 3 service + tự refresh JWT + Preview router
    ├── store.js         # Trạng thái phiên, cấu hình URL và hàm tra cứu ID chéo
    ├── seedData.js      # Dữ liệu seed khớp 100% 2 file SQL trong database/
    ├── ui.js            # Icon SVG, Badge ngữ nghĩa, Drawer, Modal xác nhận, Toast
    └── views/
        ├── login.js     # Màn hình đăng nhập & cấu hình URL 3 service
        ├── overview.js  # Tổng quan vận hành & hàng đợi duyệt lớp 1 chạm
        ├── users.js     # Người dùng, Vai trò, Refresh Token (chỉ ADMIN)
        ├── classrooms.js# Lớp học, Môn học, Thành viên & Drawer Tổng quan lớp
        ├── curriculum.js# Cây Chương -> Bài học, Lịch học, Bài tập lớp
        ├── exams.js     # Ngân hàng câu hỏi (Option Builder) & Đề thi mẫu
        ├── schedules.js # Lịch thi & Giám sát lượt thi / Chi tiết kết quả
        └── insights.js  # Bảng xếp hạng, Thống kê chuyên đề & Thông báo
```
