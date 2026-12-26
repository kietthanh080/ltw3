# LTW3 — Giao diện Cổng Quản Trị (React + Vite / Node.js)

Giao diện trang quản trị dành cho **`ADMIN`** và **`TEACHER`**, xây dựng bằng **React 19 + Vite 6** theo chuẩn **`pbakaus/impeccable` (chế độ `Operate`)** với hệ màu **OKLCH 60-30-10** học thuật.

## Yêu cầu & Cách chạy

Yêu cầu: **Node.js 18.19+** (dự án đang dùng Node.js 24).

```powershell
cd frontend/admin
npm install
npm run dev
```

Mở trình duyệt tại **`http://localhost:3000`** *(hoặc chạy `npm run build` để đóng gói bản production vào thư mục `dist/`)*.

> Muốn khởi chạy nhanh cả MySQL + 3 Spring Boot service + React Admin UI bằng 1 lệnh từ thư mục gốc `D:\ltw3`:
> ```powershell
> powershell -ExecutionPolicy Bypass -File .\scripts\start-all.ps1
> ```

## Hai chế độ sử dụng

1. **Kết nối trực tiếp 3 Spring Boot backend (mặc định)**:
   - Khởi chạy 3 service ở `8081` (`auth-user-service`), `8082` (`classroom-learning-service`), `8083` (`exam-service`).
   - Đăng nhập bằng `admin` / `password` hoặc `gv_an` / `password`.
   - Tự động đính kèm `Authorization: Bearer <accessToken>`, tự làm mới token qua `/api/auth/refresh` khi hết hạn và chặn vai trò `STUDENT`.
2. **Chế độ Xem trước (Seed LTW3)**:
   - Bấm **Xem trước (ADMIN)** hoặc **Xem trước (TEACHER)** ngay trên màn hình đăng nhập để xem và thao tác CRUD trên dữ liệu mẫu mà không cần bật backend.

## Cấu trúc dự án

```text
frontend/admin/
├── package.json              # Dự án Node.js (React 19 + Vite 6)
├── vite.config.js            # Cấu hình Vite dev/preview trên cổng 3000
├── index.html                # Trang gốc tải Be Vietnam Pro & JetBrains Mono
├── PRODUCT.md                # Đặc tả sản phẩm & vai trò vận hành (Impeccable)
├── DESIGN.md                 # Quy chuẩn OKLCH, typography & chống AI slop
└── src/
    ├── main.jsx              # Điểm khởi chạy React
    ├── App.jsx               # Shell ứng dụng, Sidebar phân quyền, Topbar, O(1) lookup Map
    ├── styles/
    │   ├── tokens.css        # Hệ màu OKLCH Light/Dark Mode (60-30-10)
    │   ├── layout.css        # Login, Sidebar Slate-Navy, Topbar & Responsive
    │   └── components.css    # Bảng dữ liệu, Metric Strip, Drawer, Modal, Badge, Skeleton
    ├── lib/
    │   ├── api.js            # Client kết nối 3 service + tự refresh JWT + Preview mode
    │   ├── formatters.js     # Định dạng ngày giờ, ánh xạ trạng thái LTW3
    │   └── seedData.js       # Bộ dữ liệu seed đồng bộ 2 file SQL trong database/
    ├── components/
    │   ├── Icons.jsx         # Bộ icon SVG 1.75px nhẹ (không kéo barrel nặng)
    │   └── Primitives.jsx    # StatusBadge, ProgressBar, Drawer, ConfirmModal, ToastStack
    └── views/
        ├── LoginView.jsx     # Đăng nhập & cấu hình URL 3 service
        ├── OverviewView.jsx  # Tổng quan vận hành & hàng đợi duyệt lớp 1 chạm
        ├── UsersView.jsx     # Người dùng, Vai trò, Refresh Token (chỉ ADMIN)
        ├── ClassroomsView.jsx# Lớp học, Môn học, Thành viên & Drawer Tổng quan lớp
        ├── CurriculumView.jsx# Cây Chương -> Bài học, Lịch học, Bài tập lớp
        ├── ExamsView.jsx     # Ngân hàng câu hỏi (Option Builder) & Đề thi mẫu
        ├── SchedulesView.jsx # Lịch thi & Giám sát lượt thi / Chi tiết kết quả
        └── InsightsView.jsx  # Bảng xếp hạng, Thống kê chuyên đề & Thông báo
```
