# Chia database cho 2 người (3 database — 22 bảng)

Mỗi người chạy file SQL được giao trên MySQL của máy mình. Các database tạo ra độc lập; dữ liệu không tự đồng bộ giữa hai máy nhưng bộ dữ liệu mẫu (seed data) trong cả hai file đã dùng ID khớp nhau để kiểm thử đầy đủ mọi luồng nghiệp vụ.

| Người phụ trách | File SQL | Database | Phần việc | Số bảng |
|---|---|---|---|---:|
| Người 1 | `01_nguoi_1_tai_khoan_lop_hoc.sql` | `auth_db`, `learning_db` | Tài khoản, phân quyền, lớp học, bài học, tiến độ, lịch học và bài tập | 11 |
| Người 2 | `02_nguoi_2_cau_hoi_thi_thong_ke.sql` | `exam_db` | Ngân hàng câu hỏi, đề mẫu, lịch thi, lượt thi, phiên thi, xếp hạng, thống kê chuyên đề và thông báo | 11 |

Chạy bằng MySQL Workbench: mở file được giao, chọn **Execute**. Hoặc chạy từ terminal:

```sh
mysql -u root -p < 01_nguoi_1_tai_khoan_lop_hoc.sql
mysql -u root -p < 02_nguoi_2_cau_hoi_thi_thong_ke.sql
```

Các bảng trong cùng một database sử dụng khóa ngoại (`FOREIGN KEY`) nội bộ đầy đủ (kể cả giữa ngân hàng câu hỏi, đề thi và lượt thi trong `exam_db`); tham chiếu chéo giữa 3 database (`auth_db`, `learning_db`, `exam_db`) dùng ID logic.
