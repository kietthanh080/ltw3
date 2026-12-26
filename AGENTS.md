---
description: Quy tắc thiết kế giao diện trang quản trị LTW3 theo chuẩn pbakaus/impeccable
---

# Quy tắc thiết kế UI quản trị (LTW3)

Khi thiết kế, xây dựng mới hoặc chỉnh sửa bất kỳ màn hình giao diện quản trị (Admin / Teacher dashboard) nào trong dự án này:

1. **Bắt buộc đọc và tuân thủ skill `impeccable-admin-ui`** (`.agents/skills/impeccable-admin-ui/SKILL.md`) cùng bảng token tại `references/ltw3-theme-tokens.md`.
2. **Chế độ thiết kế `Operate` (theo `pbakaus/impeccable`)**: ưu tiên khả năng quét dữ liệu nhanh, tính nhất quán, mật độ thông tin hợp lý và các mẫu quen thuộc cho công cụ quản trị — không thiết kế theo kiểu landing page phô trương.
3. **Màu sắc & chủ đề bám sát đề tài Giáo dục / Lớp học & Thi trắc nghiệm**:
   - Dùng hệ màu **OKLCH**, phân bổ **60-30-10** với **tinted neutrals** (tuyệt đối không dùng đen tuyền `#000` / xám chết và không dùng gradient tím-xanh mặc định).
   - Đạt tương phản **WCAG AA** (`>= 4.5:1` cho chữ thường, `>= 3:1` cho chữ lớn/biểu tượng/viền điều khiển).
4. **Cấm các anti-pattern "AI slop"**:
   - Không dùng gradient tím-xanh, chữ gradient (`background-clip: text`), hiệu ứng glassmorphism tràn lan.
   - Không dùng mặc định `Inter` cho mọi thứ; chọn font hỗ trợ đầy đủ dấu tiếng Việt và bật `font-variant-numeric: tabular-nums` cho mọi bảng số liệu, điểm thi, tỷ lệ phần trăm, đồng hồ đếm ngược.
   - Không lồng card trong card vô nghĩa, không rải lưới card KPI giống hệt nhau kèm viền màu dày bên trái (`border-left > 1px`) hay ô icon vuông nổi phía trên mọi tiêu đề.
5. **Đủ trạng thái & kiểm chứng thực tế**: mọi màn hình phải có đầy đủ trạng thái `loading`, `empty`, `error`, `disabled`, `focus-visible`, tương thích bàn phím và được kiểm tra lại ở viewport thực tế trước khi hoàn tất.
