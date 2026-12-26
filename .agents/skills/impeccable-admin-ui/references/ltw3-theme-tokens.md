# Hệ thống chủ đề & màu sắc trang quản trị LTW3

Tài liệu tham chiếu cụ thể cho đề tài **LTW3 — Hệ thống lớp học và thi trắc nghiệm** (Giáo dục đại học / LMS & Thi trắc nghiệm trực tuyến), xây dựng theo chế độ `Operate` của `pbakaus/impeccable`.

## 1. Định hướng thẩm mỹ theo đề tài

- **Bản sắc đề tài**: *Học thuật hiện đại — Tập trung, minh bạch và đáng tin cậy* (giống không gian làm việc của giảng viên & hệ thống thi trực tuyến: giấy sáng dịu mắt, mực xanh than sâu, điểm nhấn xanh cô-ban học thuật và xanh ngọc tiến độ).
- **Lý do chọn bảng màu này**:
  - Giảng viên và quản trị viên làm việc lâu với ngân hàng câu hỏi, đề thi và bảng điểm → nền **Warm Paper / Cool Academic Ivory** dịu mắt hơn trắng tinh `#FFFFFF`.
  - Tránh hoàn toàn cliché tím-xanh neon của SaaS AI; màu **Oxford Cobalt** tạo cảm giác chuẩn mực học vụ, còn **Chalk Teal** đại diện cho tiến độ học tập.

## 2. Bộ CSS Custom Properties chuẩn OKLCH (60-30-10)

```css
:root {
  /* === 60% Tinted Neutrals (Light Mode - Academic Paper) === */
  --bg-canvas: oklch(0.982 0.005 245);       /* Nền trang chính dịu mắt */
  --bg-surface: oklch(0.996 0.002 245);      /* Bề mặt bảng, panel chính */
  --bg-subtle: oklch(0.954 0.009 245);       /* Header bảng, ô lọc, hover nhẹ */
  --bg-muted: oklch(0.922 0.012 245);        /* Track progress, badge trung tính */

  --border-subtle: oklch(0.895 0.012 245);   /* Viền mảnh 1px chuẩn */
  --border-strong: oklch(0.805 0.018 245);   /* Viền input khi hover/active */

  --text-primary: oklch(0.205 0.028 252);    /* Mực xanh than đậm (tương phản > 13:1) */
  --text-secondary: oklch(0.425 0.024 250);  /* Mô tả phụ, metadata (> 6:1) */
  --text-muted: oklch(0.545 0.018 248);      /* Placeholder, nhãn phụ (>= 4.5:1) */

  /* === 30% Structural Secondary (Academic Slate-Navy) === */
  --nav-bg: oklch(0.225 0.036 252);          /* Sidebar quản trị sâu, tách bạch */
  --nav-surface-hover: oklch(0.285 0.040 252);
  --nav-text: oklch(0.920 0.010 245);
  --nav-text-muted: oklch(0.730 0.018 248);

  /* === 10% Brand Accent (Oxford Cobalt + Chalk Teal) === */
  --brand-primary: oklch(0.485 0.148 255);        /* CTA chính, focus ring, tab active */
  --brand-primary-hover: oklch(0.430 0.152 255);
  --brand-primary-soft: oklch(0.935 0.032 255);   /* Nền mục đang chọn / pill */
  --brand-secondary: oklch(0.535 0.112 195);      /* Tiến độ bài học / biểu đồ học tập */

  /* === State-Semantic Palette (Ánh xạ trực tiếp Enum nghiệp vụ LTW3) === */
  --status-success: oklch(0.505 0.138 155);       /* APPROVED, SUBMITTED, Đạt điểm */
  --status-success-soft: oklch(0.945 0.038 155);
  --status-warning: oklch(0.620 0.145 72);        /* PENDING, SCHEDULED, Gắn cờ */
  --status-warning-soft: oklch(0.958 0.042 78);
  --status-danger: oklch(0.535 0.188 25);         /* BLOCKED, EXPIRED, CANCELLED, Xóa */
  --status-danger-soft: oklch(0.948 0.036 24);
  --status-info: oklch(0.525 0.132 232);          /* LIVE, ONGOING, IN_PROGRESS */
  --status-info-soft: oklch(0.942 0.034 232);

  /* === Typography & Spacing (Fixed rem scale - Operate Mode) === */
  --font-sans: "Be Vietnam Pro", "Plus Jakarta Sans", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 12px;
}
```

## 3. Ánh xạ trạng thái dữ liệu LTW3 sang badge ngữ nghĩa

| Thực thể / API | Giá trị trạng thái | Token màu | Nhãn tiếng Việt gợi ý |
|---|---|---|---|
| `classroom_members.status` | `APPROVED` / `PENDING` / `BLOCKED` | `success` / `warning` / `danger` | Đã duyệt / Chờ duyệt / Đã chặn |
| `class_schedules.status` | `LIVE` / `UPCOMING` / `COMPLETED` / `CANCELLED` | `info` / `warning` / `success` / `danger` | Đang học / Sắp diễn ra / Hoàn thành / Đã hủy |
| `exam_schedules.status` | `ONGOING` / `SCHEDULED` / `CLOSED` | `info` / `warning` / `muted` | Đang mở thi / Đã lên lịch / Đã đóng |
| `exam_attempts.status` | `IN_PROGRESS` / `SUBMITTED` / `EXPIRED` | `info` / `success` / `danger` | Đang làm bài / Đã nộp / Hết giờ |
| `questions.difficulty` | `EASY` / `MEDIUM` / `HARD` / `VERY_HARD` | `success` / `info` / `warning` / `danger` | Dễ / Trung bình / Khó / Rất khó |

## 4. Kiến trúc điều hướng trang quản trị (phân quyền `ADMIN` vs `TEACHER`)

1. **Tổng quan vận hành**: thống kê lớp đang mở, yêu cầu chờ duyệt (`PENDING`), lịch thi `ONGOING`, lượt nộp bài gần đây.
2. **Quản trị hệ thống** *(chỉ hiển thị với `ADMIN` — `auth-user-service:8081`)*:
   - Người dùng (`/api/users`) & Vai trò (`/api/roles`) & Phiên đăng nhập (`/api/refresh-tokens`).
3. **Quản lý lớp học** *(`ADMIN` + `TEACHER` — `classroom-learning-service:8082`)*:
   - Môn học (`/api/subjects`), Lớp học (`/api/classrooms` + `joinCode` dạng monospace), Duyệt thành viên (`/api/classroom-members`), Cây chương & bài học (`/api/sections`, `/api/lessons`), Lịch học (`/api/class-schedules`), Bài tập (`/api/classroom-assignments`).
4. **Thi trắc nghiệm & Thống kê** *(`ADMIN` + `TEACHER` — `exam-service:8083`)*:
   - Ngân hàng câu hỏi (`/api/questions`), Đề thi mẫu (`/api/mock-exams`), Lịch thi (`/api/exam-schedules`), Giám sát lượt thi (`/api/exam-attempts`), Bảng xếp hạng (`/api/leaderboard`), Thống kê chuyên đề (`/api/topic-stats`), Thông báo (`/api/notifications`).
