-- Database part 1 of 2: auth-user-service (auth_db) and classroom-learning-service (learning_db)
-- MySQL 8.0+ / MariaDB 10.4+
-- Run this file on the first team member's MySQL server.

CREATE DATABASE IF NOT EXISTS auth_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS learning_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ============================================================================
-- 1. Authentication & User Service (auth_db - 3 tables)
-- ============================================================================
USE auth_db;

CREATE TABLE IF NOT EXISTS roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    avatar_url VARCHAR(500),
    role_id INT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id)
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    token VARCHAR(500) NOT NULL UNIQUE,
    expiry_date TIMESTAMP NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Seed data: roles & users (sample password for all accounts: "password")
INSERT IGNORE INTO roles (id, name) VALUES
    (1, 'ADMIN'),
    (2, 'TEACHER'),
    (3, 'STUDENT');

INSERT IGNORE INTO users (id, username, email, password_hash, full_name, avatar_url, role_id, is_active) VALUES
    (1, 'admin', 'admin@ltw3.edu.vn', '$2a$10$B4hcK8VYgrxYPcaJoN80KeBahlVjHT9tv0WncfYlIQHtyQQ86tKd2', 'Quản trị viên Hệ thống', 'https://example.com/avatars/admin.png', 1, TRUE),
    (2, 'gv_an', 'nguyenvanan@ltw3.edu.vn', '$2a$10$B4hcK8VYgrxYPcaJoN80KeBahlVjHT9tv0WncfYlIQHtyQQ86tKd2', 'Nguyễn Văn An', 'https://example.com/avatars/gv_an.png', 2, TRUE),
    (3, 'gv_binh', 'tranthibinh@ltw3.edu.vn', '$2a$10$B4hcK8VYgrxYPcaJoN80KeBahlVjHT9tv0WncfYlIQHtyQQ86tKd2', 'Trần Thị Bình', 'https://example.com/avatars/gv_binh.png', 2, TRUE),
    (4, 'sv_cuong', 'levancuong@ltw3.edu.vn', '$2a$10$B4hcK8VYgrxYPcaJoN80KeBahlVjHT9tv0WncfYlIQHtyQQ86tKd2', 'Lê Văn Cường', 'https://example.com/avatars/sv_cuong.png', 3, TRUE),
    (5, 'sv_dung', 'phamthidung@ltw3.edu.vn', '$2a$10$B4hcK8VYgrxYPcaJoN80KeBahlVjHT9tv0WncfYlIQHtyQQ86tKd2', 'Phạm Thị Dung', 'https://example.com/avatars/sv_dung.png', 3, TRUE),
    (6, 'sv_em', 'hoangvanem@ltw3.edu.vn', '$2a$10$B4hcK8VYgrxYPcaJoN80KeBahlVjHT9tv0WncfYlIQHtyQQ86tKd2', 'Hoàng Văn Em', 'https://example.com/avatars/sv_em.png', 3, TRUE);

INSERT IGNORE INTO refresh_tokens (id, user_id, token, expiry_date, revoked) VALUES
    (1, 4, 'rt_demo_sv_cuong_active_token_001', DATE_ADD(NOW(), INTERVAL 7 DAY), FALSE),
    (2, 2, 'rt_demo_gv_an_revoked_token_002', DATE_ADD(NOW(), INTERVAL 1 DAY), TRUE);

-- ============================================================================
-- 2. Classroom & Learning Service (learning_db - 8 tables)
-- ============================================================================
USE learning_db;

CREATE TABLE IF NOT EXISTS subjects (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    thumbnail_url VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS classrooms (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    subject_id BIGINT NOT NULL,
    teacher_id BIGINT NOT NULL COMMENT 'References auth_db.users.id',
    name VARCHAR(255) NOT NULL,
    join_code VARCHAR(10) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_classrooms_subject FOREIGN KEY (subject_id) REFERENCES subjects(id)
);

CREATE TABLE IF NOT EXISTS classroom_members (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    classroom_id BIGINT NOT NULL,
    student_id BIGINT NOT NULL COMMENT 'References auth_db.users.id',
    status ENUM('PENDING', 'APPROVED', 'BLOCKED') NOT NULL DEFAULT 'APPROVED',
    progress_percent DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_class_student (classroom_id, student_id),
    CONSTRAINT fk_classroom_members_classroom FOREIGN KEY (classroom_id) REFERENCES classrooms(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sections (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    classroom_id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    order_index INT NOT NULL DEFAULT 0,
    CONSTRAINT fk_sections_classroom FOREIGN KEY (classroom_id) REFERENCES classrooms(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lessons (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    section_id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    content_html LONGTEXT,
    video_url VARCHAR(500),
    attachment_pdf_url VARCHAR(500),
    order_index INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_lessons_section FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lesson_progress (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL COMMENT 'References auth_db.users.id',
    lesson_id BIGINT NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMP NULL,
    UNIQUE KEY uk_student_lesson (student_id, lesson_id),
    CONSTRAINT fk_lesson_progress_lesson FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS class_schedules (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    classroom_id BIGINT NOT NULL,
    section_id BIGINT NULL,
    title VARCHAR(255) NOT NULL,
    schedule_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    meeting_url VARCHAR(500),
    status ENUM('UPCOMING', 'LIVE', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'UPCOMING',
    note TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_class_schedules_classroom FOREIGN KEY (classroom_id) REFERENCES classrooms(id) ON DELETE CASCADE,
    CONSTRAINT fk_class_schedules_section FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS classroom_assignments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    classroom_id BIGINT NOT NULL,
    section_id BIGINT NULL,
    mock_exam_id CHAR(36) NOT NULL COMMENT 'References exam_db.mock_exams.id',
    title VARCHAR(255) NOT NULL,
    start_time TIMESTAMP NULL,
    deadline TIMESTAMP NULL,
    max_attempts INT NOT NULL DEFAULT 3,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_assignments_classroom FOREIGN KEY (classroom_id) REFERENCES classrooms(id) ON DELETE CASCADE,
    CONSTRAINT fk_assignments_section FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE SET NULL
);

-- Seed data: subjects, classrooms, members, sections, lessons, progress, schedules, assignments
INSERT IGNORE INTO subjects (id, code, name, description, thumbnail_url) VALUES
    (1, 'WEB301', 'Lập trình Web Nâng cao (Spring Boot)', 'Xây dựng hệ thống backend Spring Boot, REST API, JPA và bảo mật JWT.', 'https://example.com/thumbs/web301.png'),
    (2, 'DB201', 'Hệ quản trị Cơ sở dữ liệu MySQL', 'Thiết kế lược đồ quan hệ, chuẩn hóa dữ liệu, khóa ngoại và tối ưu chỉ mục.', 'https://example.com/thumbs/db201.png'),
    (3, 'ENG101', 'Tiếng Anh Chuyên ngành CNTT', 'Từ vựng và kỹ năng đọc hiểu tài liệu kỹ thuật phần mềm.', 'https://example.com/thumbs/eng101.png');

INSERT IGNORE INTO classrooms (id, subject_id, teacher_id, name, join_code, description, is_active) VALUES
    (1, 1, 2, 'LTW3 - Nhóm 01', 'LTW301', 'Lớp học phần Lập trình Web 3 học kỳ chính quy.', TRUE),
    (2, 2, 2, 'CSDL MySQL - Nhóm 02', 'CSDL02', 'Lớp thực hành thiết kế và tối ưu MySQL.', TRUE),
    (3, 3, 3, 'Tiếng Anh CNTT - K24', 'ENGK24', 'Lớp bồi dưỡng tiếng Anh chuyên ngành công nghệ thông tin.', TRUE);

INSERT IGNORE INTO classroom_members (id, classroom_id, student_id, status, progress_percent) VALUES
    (1, 1, 4, 'APPROVED', 66.67),
    (2, 1, 5, 'APPROVED', 33.33),
    (3, 1, 6, 'PENDING', 0.00),
    (4, 2, 4, 'APPROVED', 50.00),
    (5, 2, 5, 'APPROVED', 100.00),
    (6, 3, 5, 'APPROVED', 0.00),
    (7, 3, 6, 'BLOCKED', 0.00);

INSERT IGNORE INTO sections (id, classroom_id, title, order_index) VALUES
    (1, 1, 'Chương 1: Kiến trúc Service & Spring Boot', 1),
    (2, 1, 'Chương 2: RESTful API & Bảo mật JWT', 2),
    (3, 2, 'Chương 1: Chuẩn hóa dữ liệu & Khóa ngoại', 1),
    (4, 3, 'Unit 1: Software Engineering Vocabulary', 1);

INSERT IGNORE INTO lessons (id, section_id, title, content_html, video_url, attachment_pdf_url, order_index) VALUES
    (1, 1, 'Bài 1: Tổng quan Spring Boot 4', '<h2>Tổng quan Spring Boot</h2><p>Cấu trúc project Maven đa module và khởi chạy service.</p>', 'https://example.com/videos/ltw3-b1.mp4', 'https://example.com/docs/ltw3-b1.pdf', 1),
    (2, 1, 'Bài 2: Cấu hình Application YAML & JPA', '<h2>Cấu hình DataSource</h2><p>Kết nối MySQL với Spring Data JPA và HikariCP.</p>', 'https://example.com/videos/ltw3-b2.mp4', 'https://example.com/docs/ltw3-b2.pdf', 2),
    (3, 2, 'Bài 3: Xây dựng Controller & Service', '<h2>REST Controller</h2><p>Thiết kế endpoint chuẩn REST và xử lý ngoại lệ.</p>', 'https://example.com/videos/ltw3-b3.mp4', 'https://example.com/docs/ltw3-b3.pdf', 1),
    (4, 3, 'Bài 1: Thiết kế bảng & Khóa chính/Khóa ngoại', '<h2>Khóa ngoại trong MySQL</h2><p>Ràng buộc toàn vẹn dữ liệu giữa các bảng trong cùng schema.</p>', 'https://example.com/videos/db-b1.mp4', 'https://example.com/docs/db-b1.pdf', 1),
    (5, 3, 'Bài 2: Tối ưu Index trong MySQL', '<h2>B-Tree Index</h2><p>Cách đánh index cho truy vấn lọc và sắp xếp.</p>', 'https://example.com/videos/db-b2.mp4', 'https://example.com/docs/db-b2.pdf', 2),
    (6, 4, 'Lesson 1: Cloud & API Terminology', '<h2>Technical Terms</h2><p>Microservice, endpoint, latency, throughput, idempotency.</p>', 'https://example.com/videos/eng-l1.mp4', 'https://example.com/docs/eng-l1.pdf', 1);

INSERT IGNORE INTO lesson_progress (id, student_id, lesson_id, is_completed, completed_at) VALUES
    (1, 4, 1, TRUE, DATE_SUB(NOW(), INTERVAL 3 DAY)),
    (2, 4, 2, TRUE, DATE_SUB(NOW(), INTERVAL 2 DAY)),
    (3, 4, 3, FALSE, NULL),
    (4, 4, 4, TRUE, DATE_SUB(NOW(), INTERVAL 1 DAY)),
    (5, 5, 1, TRUE, DATE_SUB(NOW(), INTERVAL 2 DAY)),
    (6, 5, 4, TRUE, DATE_SUB(NOW(), INTERVAL 1 DAY)),
    (7, 5, 5, TRUE, NOW());

INSERT IGNORE INTO class_schedules (id, classroom_id, section_id, title, schedule_date, start_time, end_time, meeting_url, status, note) VALUES
    (1, 1, 1, 'Buổi 1: Khởi tạo dự án Spring Boot', DATE_SUB(CURDATE(), INTERVAL 2 DAY), '08:00:00', '10:00:00', 'https://meet.example.com/ltw3-01', 'COMPLETED', 'Đã hoàn thành hướng dẫn cài đặt môi trường.'),
    (2, 1, 2, 'Buổi 2: Thực hành REST API & Thi thử', CURDATE(), '13:30:00', '15:30:00', 'https://meet.example.com/ltw3-02', 'LIVE', 'Đang học trực tuyến và mở bài kiểm tra giữa kỳ.'),
    (3, 2, 3, 'Buổi 1: Thiết kế và tối ưu MySQL', DATE_ADD(CURDATE(), INTERVAL 2 DAY), '09:00:00', '11:00:00', 'https://meet.example.com/db-01', 'UPCOMING', 'Sinh viên xem trước tài liệu bài 1 và bài 2.'),
    (4, 3, 4, 'Buổi bổ trợ Tiếng Anh chuyên ngành', DATE_ADD(CURDATE(), INTERVAL 5 DAY), '14:00:00', '16:00:00', 'https://meet.example.com/eng-01', 'CANCELLED', 'Dời sang tuần sau theo lịch nghỉ lễ.');

INSERT IGNORE INTO classroom_assignments (id, classroom_id, section_id, mock_exam_id, title, start_time, deadline, max_attempts) VALUES
    (1, 1, 1, '10000000-0000-0000-0000-000000000001', 'Bài tập Chương 1: Spring Boot Cơ bản', DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_ADD(NOW(), INTERVAL 5 DAY), 3),
    (2, 1, 2, '10000000-0000-0000-0000-000000000002', 'Bài kiểm tra giữa kỳ LTW3', DATE_SUB(NOW(), INTERVAL 1 HOUR), DATE_ADD(NOW(), INTERVAL 2 HOUR), 1),
    (3, 2, 3, '10000000-0000-0000-0000-000000000003', 'Bài tập Thực hành MySQL', DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_ADD(NOW(), INTERVAL 7 DAY), 2);
