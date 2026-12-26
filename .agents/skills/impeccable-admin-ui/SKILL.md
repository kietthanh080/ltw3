---
name: impeccable-admin-ui
description: >-
  Use this skill when designing, scaffolding, auditing, or refining admin panels,
  teacher dashboards, or operational management interfaces using the
  pbakaus/impeccable design craft methodology (Operate mode) with themes and
  OKLCH color systems tailored to the website's specific domain.
---

# Impeccable Admin UI Design Workflow

Áp dụng phương pháp luận từ `https://github.com/pbakaus/impeccable` để thiết kế giao diện trang quản trị có chủ đích, phù hợp tuyệt đối với đề tài của trang web và loại bỏ hoàn toàn các mẫu "AI slop".

## 1. Xác định ngữ cảnh & chế độ `Operate`

1. Đọc tài liệu dự án (`README.md`, mô tả đề tài, vai trò người dùng, danh sách API/thực thể) để rút ra:
   - **Đề tài & bản sắc thương hiệu** (ví dụ trong dự án LTW3: *Hệ thống lớp học và thi trắc nghiệm* — bản sắc học thuật, rõ ràng, đáng tin cậy, giảm mỏi mắt khi chấm điểm/giám sát thi).
   - **Đối tượng vận hành trang quản trị** (ví dụ: `ADMIN` quản lý hệ thống/tài khoản/vai trò; `TEACHER` quản lý lớp, bài học, ngân hàng câu hỏi, đề thi, lịch thi, bảng điểm).
   - Nếu dự án frontend chưa có `DESIGN.md` / `PRODUCT.md`, tạo trước hai tài liệu ngắn này để khóa hướng thẩm mỹ và token dùng chung cho toàn bộ các phiên làm việc sau.
2. **Luôn chọn chế độ `Operate`** của Impeccable cho giao diện quản trị:
   - Ưu tiên *earned familiarity* (sự quen thuộc tạo tin cậy ngay lập tức), tốc độ thao tác, khả năng quét bảng/danh sách và sự tiết chế.
   - Bản sắc thương hiệu thể hiện ở độ sắc nét của lưới, màu nền trung tính có sắc độ (tinted neutrals), trạng thái ngữ nghĩa rõ ràng và chi tiết tương tác — không phải ở hiệu ứng màu mè.

## 2. Thiết kế hệ màu & chủ đề bám sát đề tài (OKLCH + 60-30-10)

1. Nếu đang làm việc trong dự án **LTW3**, đọc ngay bảng token chuẩn tại [ltw3-theme-tokens.md](./references/ltw3-theme-tokens.md).
2. Nếu áp dụng cho một đề tài web khác, suy dẫn hệ màu từ bản chất ngành hàng theo đúng nguyên tắc Impeccable:
   - **60% Nền trung tính có sắc độ (Tinted Neutrals)**: pha sắc độ rất nhẹ (`chroma 0.003–0.012`) theo tông màu chủ đạo vào nền canvas, bề mặt nổi, đường viền và chữ — tránh xám thuần vô hồn và tránh trắng/đen gắt (`#fff`/`#000`).
   - **30% Cấu trúc phụ (Structural Secondary)**: thanh điều hướng trái (sidebar/rail), tiêu đề bảng, vùng gom nhóm lọc dữ liệu.
   - **10% Màu nhấn thương hiệu (Brand Accent)**: chỉ dành cho CTA chính, mục menu đang chọn, trạng thái `focus` và điểm nhấn dữ liệu cốt lõi.
   - **Từ vựng màu trạng thái đầy đủ**: tách bạch `success`, `warning`, `danger`, `info` cùng các biến thể mềm (soft badge/tint) và đảm bảo tương phản **WCAG AA** (`>= 4.5:1` chữ thường, `>= 3:1` chữ lớn & thành phần UI) ở cả Light Mode lẫn Dark Mode (nếu có).

## 3. Typography & Nhịp không gian (Operate Mode)

- **Font chữ**: dùng **1 họ sans-serif duy nhất** được tinh chỉnh tốt, hỗ trợ đầy đủ dấu tiếng Việt (ví dụ `Be Vietnam Pro`, `Plus Jakarta Sans` hoặc `IBM Plex Sans`), kết hợp 1 font monospace (`JetBrains Mono`) cho mã lớp (`joinCode`), ID, thời gian thi và mã lỗi. Tránh mặc định `Inter` vô thức.
- **Thang đo `rem` cố định**: không dùng `clamp()` phóng đại thất thường trong bảng dữ liệu và sidebar quản trị.
- **Số liệu thẳng hàng**: bật `font-variant-numeric: tabular-nums` cho mọi cột số, điểm thi, tỷ lệ phần trăm, đếm ngược, phân trang.
- **Hệ khoảng cách 4px / 8px**: ưu tiên `gap` và semantic spacing token thay vì margin tùy tiện; dùng đường viền mảnh (`1px`) và chênh lệch sắc độ nền nhẹ để phân tách vùng thay vì bóng đổ nặng hay card lồng card.

## 4. Kiến trúc màn hình quản trị & Trạng thái tương tác

- **Phân cấp rõ ràng trên từng trang**:
  1. Thanh tiêu đề ngữ cảnh (breadcrumb + tiêu đề trang + 1 hành động chính rõ ràng).
  2. Dải chỉ số vận hành gọn (tối đa 3–4 chỉ số có ý nghĩa hành động, không lặp mẫu hero-metric phát sáng).
  3. Thanh tìm kiếm/lọc liền mạch gắn trực tiếp với bảng hoặc danh sách chính.
  4. Chi tiết/chỉnh sửa bằng Drawer trượt hoặc Modal sạch (không bắt chuyển trang rối rắm cho thao tác nhỏ).
- **Bắt buộc xử lý đủ 8 trạng thái**: `default`, `hover`, `focus-visible`, `active`, `selected`, `disabled`, `loading` (skeleton khớp cấu trúc thật), `empty` (có hướng dẫn/CTA tạo mới) và `error` (thông báo tiếng Việt rõ cách khắc phục).
- **Phân quyền hiển thị theo vai trò (RBAC-aware UI)**: ẩn/vô hiệu hóa chức năng vượt quyền (ví dụ `TEACHER` không thấy mục quản trị `roles` hay xóa tài khoản chỉ dành cho `ADMIN`).

## 5. Vòng rà soát chất lượng theo từ vựng Impeccable

Trước khi kết thúc, chạy lần lượt các bước tự kiểm tra tương ứng bộ lệnh của Impeccable:

1. **Anti-slop check (`/audit` + `/distill`)**: loại bỏ mọi dấu hiệu gradient tím-xanh, `background-clip: text`, card lồng card, viền nhấn `border-left/right > 1px`, ô icon nổi lặp lại trên mọi tiêu đề, chữ xám mờ trên nền màu.
2. **Typography & Layout pass (`/typeset` + `/layout`)**: kiểm tra lỗi rớt chữ mồ côi, tràn chữ tiếng Việt dài (nút bấm, nhãn cột, badge trạng thái), căn thẳng hàng số liệu và chiều rộng bảng trên desktop (`1440px`, `1280px`) lẫn tablet/mobile (`768px`, `390px`).
3. **Hardening & Copy pass (`/harden` + `/clarify`)**: đảm bảo nhãn hành động cụ thể bằng tiếng Việt tự nhiên (ví dụ *"Duyệt vào lớp"* thay vì *"Xác nhận"* chung chung), có xác nhận an toàn trước thao tác xóa.
4. **Kiểm chứng trực quan (`/polish`)**: mở trang đã render thật bằng trình duyệt/công cụ xem trước để kiểm tra màu sắc, tương phản và bố cục thực tế.

> **Tùy chọn CLI khi dự án frontend đã cài Node.js 18.19+**: có thể cài thêm bộ công cụ gốc của Impeccable bằng `npx impeccable install` để dùng thêm bộ kiểm tra tĩnh (60+ rule) và Live Mode.
