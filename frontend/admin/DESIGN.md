# DESIGN.md — Hệ Thống Thiết Kế Trang Quản Trị LTW3

Xây dựng theo phương pháp **`pbakaus/impeccable` — Chế độ `Operate`**.

## 1. Triết lý thẩm mỹ
- **Chế độ**: `Operate` — công cụ quản lý lớp học và thi trắc nghiệm ưu tiên khả năng quét dữ liệu nhanh, bố cục nhất quán, sự quen thuộc tạo tin cậy (*earned familiarity*) và giảm mỏi mắt khi làm việc lâu.
- **Bản sắc đề tài**: *Học thuật hiện đại* — nền giấy sáng dịu mắt (Academic Ivory), thanh điều hướng xanh than đậm (Slate-Navy), điểm nhấn xanh cô-ban học thuật (Oxford Cobalt) và xanh ngọc tiến độ (Chalk Teal).

## 2. Hệ màu OKLCH (Phân bổ 60-30-10)
- **60% Tinted Neutrals**: canvas `oklch(0.982 0.005 245)`, surface `oklch(0.996 0.002 245)`, subtle `oklch(0.954 0.009 245)`, hairline border `oklch(0.895 0.012 245)`, primary ink `oklch(0.205 0.028 252)`.
- **30% Structural Secondary**: sidebar `oklch(0.225 0.036 252)` với chữ `oklch(0.920 0.010 245)`.
- **10% Brand Accent**: `--brand-primary: oklch(0.485 0.148 255)` (Oxford Cobalt) và `--brand-secondary: oklch(0.535 0.112 195)` (Chalk Teal).
- **Trạng thái ngữ nghĩa**: `success` (`155°`), `warning` (`72°`), `danger` (`25°`), `info` (`232°`) kèm biến thể nền mềm và tương phản WCAG AA (`>= 4.5:1` chữ thường, `>= 3:1` chữ lớn & điều khiển).
- Hỗ trợ chuyển đổi **Light Mode / Dark Mode** với tinted dark-slate surfaces (không dùng `#000000`).

## 3. Typography & Khoảng cách
- **Font chữ**: `Be Vietnam Pro` (hỗ trợ chuẩn dấu tiếng Việt) cho toàn bộ giao diện, kết hợp `JetBrains Mono` cho `joinCode`, ID, điểm số, mốc giờ.
- **Thang đo `rem` cố định**: `0.75rem`, `0.8125rem`, `0.875rem`, `1rem`, `1.25rem`, `1.5rem`.
- **Số liệu thẳng hàng**: `font-variant-numeric: tabular-nums` bắt buộc cho toàn bộ số liệu, bảng điểm, tỷ lệ phần trăm, đếm số lượng.
- **Lưới khoảng cách 4px / 8px**: sử dụng `gap` và viền `1px` thay cho bóng đổ nặng hoặc lồng card trong card.

## 4. Rào chắn chống "AI Slop"
- Cấm gradient tím-xanh, chữ gradient (`background-clip: text`), glassmorphism tràn lan.
- Cấm lồng card trong card, cấm lưới KPI giống hệt nhau có viền màu dày `border-left > 1px`, cấm ô icon vuông nổi lặp lại phía trên mọi tiêu đề.
- Bắt buộc đủ trạng thái `loading` (skeleton), `empty`, `error`, `disabled`, `focus-visible` và xác nhận an toàn cho thao tác xóa.
