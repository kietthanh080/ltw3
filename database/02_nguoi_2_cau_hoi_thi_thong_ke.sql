-- Database part 2 of 2: exam-service (exam_db - merged question bank, exams, analytics, notifications)
-- MySQL 8.0+ / MariaDB 10.4+
-- Run this file on the second team member's MySQL server.

CREATE DATABASE IF NOT EXISTS exam_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE exam_db;

-- ============================================================================
-- 1. Question Bank & Mock Exams (2 tables)
-- ============================================================================
CREATE TABLE IF NOT EXISTS questions (
    id CHAR(36) PRIMARY KEY,
    subject_id BIGINT NOT NULL COMMENT 'References learning_db.subjects.id',
    section_tag VARCHAR(150),
    type ENUM('SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'FILL_BLANK') NOT NULL,
    difficulty ENUM('EASY', 'MEDIUM', 'HARD', 'VERY_HARD') NOT NULL DEFAULT 'MEDIUM',
    content_html LONGTEXT NOT NULL,
    image_url VARCHAR(500),
    options_json JSON NULL COMMENT 'Array of options; may include correctness for authoring/review',
    explanation_html LONGTEXT,
    source_file VARCHAR(255),
    created_by BIGINT NULL COMMENT 'References auth_db.users.id',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_questions_subject_section (subject_id, section_tag),
    INDEX idx_questions_subject_difficulty (subject_id, difficulty)
);

CREATE TABLE IF NOT EXISTS mock_exams (
    id CHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    subject_id BIGINT NOT NULL COMMENT 'References learning_db.subjects.id',
    exam_type ENUM('PRACTICE', 'SIMULATION') NOT NULL DEFAULT 'PRACTICE',
    duration_minutes INT NOT NULL,
    total_questions INT NOT NULL,
    pass_score DECIMAL(5,2) NOT NULL DEFAULT 5.00,
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    question_ids JSON NOT NULL COMMENT 'Ordered array of questions.id values',
    created_by BIGINT NULL COMMENT 'References auth_db.users.id',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_mock_exams_subject (subject_id),
    INDEX idx_mock_exams_type_public (exam_type, is_public)
);

-- ============================================================================
-- 2. Exam Schedules, Attempts, Answers, Sessions & Leaderboard (7 tables)
-- ============================================================================
CREATE TABLE IF NOT EXISTS exam_schedules (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    mock_exam_id CHAR(36) NOT NULL,
    classroom_id BIGINT NULL COMMENT 'References learning_db.classrooms.id; NULL for public exams',
    subject_id BIGINT NOT NULL COMMENT 'References learning_db.subjects.id',
    title VARCHAR(255) NOT NULL,
    start_at DATETIME NOT NULL,
    end_at DATETIME NOT NULL,
    late_entry_minutes INT NOT NULL DEFAULT 15,
    max_attempts INT NOT NULL DEFAULT 1,
    status ENUM('SCHEDULED', 'ONGOING', 'CLOSED') NOT NULL DEFAULT 'SCHEDULED',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_exam_schedules_mock_exam FOREIGN KEY (mock_exam_id) REFERENCES mock_exams(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS exam_attempts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL COMMENT 'References auth_db.users.id',
    mock_exam_id CHAR(36) NOT NULL,
    schedule_id BIGINT NULL,
    assignment_id BIGINT NULL COMMENT 'References learning_db.classroom_assignments.id',
    subject_id BIGINT NOT NULL COMMENT 'References learning_db.subjects.id',
    mode ENUM('PRACTICE', 'SIMULATION') NOT NULL,
    status ENUM('IN_PROGRESS', 'SUBMITTED', 'EXPIRED') NOT NULL DEFAULT 'IN_PROGRESS',
    score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    total_correct INT NOT NULL DEFAULT 0,
    total_questions INT NOT NULL,
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    submitted_at TIMESTAMP NULL,
    duration_seconds INT NOT NULL DEFAULT 0,
    INDEX idx_exam_attempts_student (student_id),
    INDEX idx_exam_attempts_subject (subject_id),
    CONSTRAINT fk_exam_attempts_mock_exam FOREIGN KEY (mock_exam_id) REFERENCES mock_exams(id) ON DELETE CASCADE,
    CONSTRAINT fk_exam_attempts_schedule FOREIGN KEY (schedule_id) REFERENCES exam_schedules(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS attempt_answers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    attempt_id BIGINT NOT NULL,
    question_id CHAR(36) NOT NULL,
    section_tag VARCHAR(150),
    selected_option VARCHAR(50),
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE KEY uk_attempt_question (attempt_id, question_id),
    CONSTRAINT fk_attempt_answers_attempt FOREIGN KEY (attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE,
    CONSTRAINT fk_attempt_answers_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_wrong_questions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL COMMENT 'References auth_db.users.id',
    subject_id BIGINT NOT NULL COMMENT 'References learning_db.subjects.id',
    section_tag VARCHAR(150),
    question_id CHAR(36) NOT NULL,
    wrong_count INT NOT NULL DEFAULT 1,
    consecutive_correct INT NOT NULL DEFAULT 0,
    last_wrong_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_student_wrong_q (student_id, question_id),
    CONSTRAINT fk_wrong_questions_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS bookmarked_questions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL COMMENT 'References auth_db.users.id',
    subject_id BIGINT NOT NULL COMMENT 'References learning_db.subjects.id',
    question_id CHAR(36) NOT NULL,
    personal_note TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_student_bookmark (student_id, question_id),
    CONSTRAINT fk_bookmarked_questions_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

-- MySQL replacements for Redis exam session state and leaderboard
CREATE TABLE IF NOT EXISTS exam_sessions (
    attempt_id BIGINT PRIMARY KEY,
    student_id BIGINT NOT NULL COMMENT 'References auth_db.users.id',
    end_time DATETIME NOT NULL,
    answers_json JSON NOT NULL,
    expires_at DATETIME NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_exam_sessions_expiry (expires_at),
    CONSTRAINT fk_exam_sessions_attempt FOREIGN KEY (attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS exam_leaderboard (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    mock_exam_id CHAR(36) NOT NULL,
    student_id BIGINT NOT NULL COMMENT 'References auth_db.users.id',
    best_score DECIMAL(5,2) NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_leaderboard_exam_student (mock_exam_id, student_id),
    INDEX idx_leaderboard_exam_score (mock_exam_id, best_score DESC),
    CONSTRAINT fk_leaderboard_mock_exam FOREIGN KEY (mock_exam_id) REFERENCES mock_exams(id) ON DELETE CASCADE
);

-- ============================================================================
-- 3. Analytics & Notifications (2 tables)
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_topic_stats (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL COMMENT 'References auth_db.users.id',
    subject_id BIGINT NOT NULL COMMENT 'References learning_db.subjects.id',
    section_tag VARCHAR(150) NOT NULL,
    total_attempted INT NOT NULL DEFAULT 0,
    total_correct INT NOT NULL DEFAULT 0,
    accuracy_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_student_topic (student_id, subject_id, section_tag)
);

CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL COMMENT 'References auth_db.users.id',
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('SCHEDULE', 'ASSIGNMENT', 'EXAM_RESULT', 'SYSTEM') NOT NULL DEFAULT 'SYSTEM',
    reference_id VARCHAR(50) NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_notifications_user_read (user_id, is_read, created_at)
);

-- ============================================================================
-- Seed data for all flows (IDs match 01_nguoi_1_tai_khoan_lop_hoc.sql)
-- ============================================================================
INSERT IGNORE INTO questions (id, subject_id, section_tag, type, difficulty, content_html, image_url, options_json, explanation_html, source_file, created_by) VALUES
    ('20000000-0000-0000-0000-000000000001', 1, 'Spring Boot Core', 'SINGLE_CHOICE', 'EASY', '<p>Annotation nào đánh dấu một class là điểm khởi chạy chính của ứng dụng Spring Boot?</p>', NULL, '[{"key":"A","text":"@RestController","correct":false},{"key":"B","text":"@SpringBootApplication","correct":true},{"key":"C","text":"@EnableJpaRepositories","correct":false},{"key":"D","text":"@ConfigurationProperties","correct":false}]', '<p>@SpringBootApplication gộp @Configuration, @EnableAutoConfiguration và @ComponentScan.</p>', 'spring-core.docx', 2),
    ('20000000-0000-0000-0000-000000000002', 1, 'Spring Boot Core', 'MULTIPLE_CHOICE', 'MEDIUM', '<p>Chọn các annotation tạo ra HTTP endpoint trả về JSON trực tiếp trong Spring MVC:</p>', NULL, '[{"key":"A","text":"@RestController","correct":true},{"key":"B","text":"@Entity","correct":false},{"key":"C","text":"@ResponseBody","correct":true},{"key":"D","text":"@Repository","correct":false}]', '<p>@RestController đã bao gồm @Controller và @ResponseBody.</p>', 'spring-core.docx', 2),
    ('20000000-0000-0000-0000-000000000003', 1, 'REST & Security', 'SINGLE_CHOICE', 'HARD', '<p>Trong Spring Security với JWT, bước xác thực token thường được đặt ở thành phần nào?</p>', NULL, '[{"key":"A","text":"JpaRepository","correct":false},{"key":"B","text":"HibernateDialect","correct":false},{"key":"C","text":"OncePerRequestFilter","correct":true},{"key":"D","text":"ViewResolver","correct":false}]', '<p>Filter kế thừa OncePerRequestFilter kiểm tra JWT trước khi vào Controller.</p>', 'spring-security.docx', 2),
    ('20000000-0000-0000-0000-000000000004', 1, 'REST & Security', 'FILL_BLANK', 'MEDIUM', '<p>Mã trạng thái HTTP trả về khi client chưa xác thực (Unauthorized) là bao nhiêu?</p>', NULL, '[{"key":"ANSWER","text":"401","correct":true}]', '<p>HTTP 401 Unauthorized dùng khi thiếu hoặc sai thông tin xác thực.</p>', 'spring-security.docx', 2),
    ('20000000-0000-0000-0000-000000000005', 2, 'SQL & Foreign Key', 'SINGLE_CHOICE', 'EASY', '<p>Mệnh đề nào dùng để tạo ràng buộc khóa ngoại giữa hai bảng trong MySQL?</p>', NULL, '[{"key":"A","text":"FOREIGN KEY ... REFERENCES","correct":true},{"key":"B","text":"PRIMARY KEY ... LINK","correct":false},{"key":"C","text":"UNIQUE KEY ... JOIN","correct":false},{"key":"D","text":"INDEX ... CONNECT","correct":false}]', '<p>Dùng FOREIGN KEY (col) REFERENCES parent_table(id) để đảm bảo toàn vẹn tham chiếu.</p>', 'mysql-fk.pdf', 2),
    ('20000000-0000-0000-0000-000000000006', 2, 'SQL & Indexing', 'MULTIPLE_CHOICE', 'VERY_HARD', '<p>Những cột nào thường nên được đánh Index trong bảng giao dịch lớn?</p>', NULL, '[{"key":"A","text":"Cột khóa ngoại thường xuyên JOIN","correct":true},{"key":"B","text":"Cột xuất hiện thường xuyên trong WHERE và ORDER BY","correct":true},{"key":"C","text":"Cột kiểu BOOLEAN chỉ có 2 giá trị phân bố đều","correct":false},{"key":"D","text":"Mọi cột LONGTEXT mô tả dài","correct":false}]', '<p>Index hiệu quả với khóa ngoại, cột chọn lọc cao dùng trong WHERE/ORDER BY.</p>', 'mysql-index.pdf', 2),
    ('20000000-0000-0000-0000-000000000007', 2, 'SQL & Indexing', 'FILL_BLANK', 'MEDIUM', '<p>Từ khóa trong MySQL dùng để tạo chỉ mục tăng tốc truy vấn tìm kiếm là gì (viết hoa)?</p>', NULL, '[{"key":"ANSWER","text":"INDEX","correct":true}]', '<p>CREATE INDEX idx_name ON table_name(column_name).</p>', 'mysql-index.pdf', 2),
    ('20000000-0000-0000-0000-000000000008', 3, 'IT Vocabulary', 'SINGLE_CHOICE', 'EASY', '<p>Thuật ngữ nào mô tả một API gọi nhiều lần vẫn cho kết quả trạng thái như nhau?</p>', NULL, '[{"key":"A","text":"Latency","correct":false},{"key":"B","text":"Throughput","correct":false},{"key":"C","text":"Serialization","correct":false},{"key":"D","text":"Idempotency","correct":true}]', '<p>Idempotency đảm bảo thực hiện lặp lại một thao tác không làm sai lệch kết quả cuối.</p>', 'eng-it.pdf', 3);

INSERT IGNORE INTO mock_exams (id, title, subject_id, exam_type, duration_minutes, total_questions, pass_score, is_public, question_ids, created_by) VALUES
    ('10000000-0000-0000-0000-000000000001', 'Đề ôn tập Spring Boot Cơ bản', 1, 'PRACTICE', 15, 2, 5.00, TRUE, '["20000000-0000-0000-0000-000000000001","20000000-0000-0000-0000-000000000002"]', 2),
    ('10000000-0000-0000-0000-000000000002', 'Đề thi thử Giữa kỳ LTW3', 1, 'SIMULATION', 30, 4, 5.00, FALSE, '["20000000-0000-0000-0000-000000000001","20000000-0000-0000-0000-000000000002","20000000-0000-0000-0000-000000000003","20000000-0000-0000-0000-000000000004"]', 2),
    ('10000000-0000-0000-0000-000000000003', 'Đề kiểm tra CSDL MySQL', 2, 'SIMULATION', 20, 3, 5.00, TRUE, '["20000000-0000-0000-0000-000000000005","20000000-0000-0000-0000-000000000006","20000000-0000-0000-0000-000000000007"]', 2);

INSERT IGNORE INTO exam_schedules (id, mock_exam_id, classroom_id, subject_id, title, start_at, end_at, late_entry_minutes, max_attempts, status) VALUES
    (1, '10000000-0000-0000-0000-000000000002', 1, 1, 'Thi giữa kỳ LTW3 - Nhóm 01', DATE_SUB(NOW(), INTERVAL 1 HOUR), DATE_ADD(NOW(), INTERVAL 2 HOUR), 15, 1, 'ONGOING'),
    (2, '10000000-0000-0000-0000-000000000003', NULL, 2, 'Thi thử MySQL toàn trường (Công khai)', DATE_ADD(NOW(), INTERVAL 2 DAY), DATE_ADD(NOW(), INTERVAL 3 DAY), 15, 2, 'SCHEDULED'),
    (3, '10000000-0000-0000-0000-000000000001', 1, 1, 'Ôn tập Chương 1 LTW3 (Đợt 1)', DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_SUB(NOW(), INTERVAL 4 DAY), 15, 3, 'CLOSED');

INSERT IGNORE INTO exam_attempts (id, student_id, mock_exam_id, schedule_id, assignment_id, subject_id, mode, status, score, total_correct, total_questions, started_at, submitted_at, duration_seconds) VALUES
    (1, 4, '10000000-0000-0000-0000-000000000001', 3, 1, 1, 'PRACTICE', 'SUBMITTED', 5.00, 1, 2, DATE_SUB(NOW(), INTERVAL 4 DAY), DATE_SUB(NOW(), INTERVAL 4 DAY), 320),
    (2, 5, '10000000-0000-0000-0000-000000000001', 3, 1, 1, 'PRACTICE', 'SUBMITTED', 10.00, 2, 2, DATE_SUB(NOW(), INTERVAL 4 DAY), DATE_SUB(NOW(), INTERVAL 4 DAY), 240),
    (3, 4, '10000000-0000-0000-0000-000000000002', 1, 2, 1, 'SIMULATION', 'IN_PROGRESS', 0.00, 0, 4, DATE_SUB(NOW(), INTERVAL 5 MINUTE), NULL, 0),
    (4, 4, '10000000-0000-0000-0000-000000000003', NULL, 3, 2, 'SIMULATION', 'SUBMITTED', 6.67, 2, 3, DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY), 780),
    (5, 5, '10000000-0000-0000-0000-000000000003', NULL, 3, 2, 'SIMULATION', 'EXPIRED', 3.33, 1, 3, DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY), 1200);

INSERT IGNORE INTO attempt_answers (id, attempt_id, question_id, section_tag, selected_option, is_correct, is_flagged) VALUES
    (1, 1, '20000000-0000-0000-0000-000000000001', 'Spring Boot Core', 'B', TRUE, FALSE),
    (2, 1, '20000000-0000-0000-0000-000000000002', 'Spring Boot Core', 'A', FALSE, TRUE),
    (3, 2, '20000000-0000-0000-0000-000000000001', 'Spring Boot Core', 'B', TRUE, FALSE),
    (4, 2, '20000000-0000-0000-0000-000000000002', 'Spring Boot Core', 'A,C', TRUE, FALSE),
    (5, 4, '20000000-0000-0000-0000-000000000005', 'SQL & Foreign Key', 'A', TRUE, FALSE),
    (6, 4, '20000000-0000-0000-0000-000000000006', 'SQL & Indexing', 'A', FALSE, TRUE),
    (7, 4, '20000000-0000-0000-0000-000000000007', 'SQL & Indexing', 'INDEX', TRUE, FALSE),
    (8, 5, '20000000-0000-0000-0000-000000000005', 'SQL & Foreign Key', 'A', TRUE, FALSE),
    (9, 5, '20000000-0000-0000-0000-000000000006', 'SQL & Indexing', 'C', FALSE, FALSE),
    (10, 5, '20000000-0000-0000-0000-000000000007', 'SQL & Indexing', NULL, FALSE, FALSE);

INSERT IGNORE INTO user_wrong_questions (id, student_id, subject_id, section_tag, question_id, wrong_count, consecutive_correct) VALUES
    (1, 4, 1, 'Spring Boot Core', '20000000-0000-0000-0000-000000000002', 1, 0),
    (2, 4, 2, 'SQL & Indexing', '20000000-0000-0000-0000-000000000006', 1, 0),
    (3, 5, 2, 'SQL & Indexing', '20000000-0000-0000-0000-000000000006', 1, 0),
    (4, 5, 2, 'SQL & Indexing', '20000000-0000-0000-0000-000000000007', 1, 0);

INSERT IGNORE INTO bookmarked_questions (id, student_id, subject_id, question_id, personal_note) VALUES
    (1, 4, 1, '20000000-0000-0000-0000-000000000002', 'Ôn kỹ sự khác biệt giữa @Controller và @RestController'),
    (2, 4, 2, '20000000-0000-0000-0000-000000000006', 'Xem lại khi nào nên đánh Composite Index'),
    (3, 5, 1, '20000000-0000-0000-0000-000000000003', 'Ghi nhớ luồng xác thực JWT Filter');

INSERT IGNORE INTO exam_sessions (attempt_id, student_id, end_time, answers_json, expires_at) VALUES
    (3, 4, DATE_ADD(NOW(), INTERVAL 25 MINUTE), '{"20000000-0000-0000-0000-000000000001":"B","20000000-0000-0000-0000-000000000002":"A,C"}', DATE_ADD(NOW(), INTERVAL 30 MINUTE));

INSERT IGNORE INTO exam_leaderboard (id, mock_exam_id, student_id, best_score) VALUES
    (1, '10000000-0000-0000-0000-000000000001', 5, 10.00),
    (2, '10000000-0000-0000-0000-000000000001', 4, 5.00),
    (3, '10000000-0000-0000-0000-000000000003', 4, 6.67),
    (4, '10000000-0000-0000-0000-000000000003', 5, 3.33);

INSERT IGNORE INTO user_topic_stats (id, student_id, subject_id, section_tag, total_attempted, total_correct, accuracy_rate) VALUES
    (1, 4, 1, 'Spring Boot Core', 2, 1, 50.00),
    (2, 4, 2, 'SQL & Foreign Key', 1, 1, 100.00),
    (3, 4, 2, 'SQL & Indexing', 2, 1, 50.00),
    (4, 5, 1, 'Spring Boot Core', 2, 2, 100.00),
    (5, 5, 2, 'SQL & Foreign Key', 1, 1, 100.00),
    (6, 5, 2, 'SQL & Indexing', 2, 0, 0.00);

INSERT IGNORE INTO notifications (id, user_id, title, message, type, reference_id, is_read) VALUES
    (1, 4, 'Lịch thi giữa kỳ LTW3 đang diễn ra', 'Bài thi thử Giữa kỳ LTW3 của lớp LTW3 - Nhóm 01 đã mở, bạn có thể tiếp tục làm bài.', 'SCHEDULE', '1', FALSE),
    (2, 4, 'Bài tập mới: Chương 1 Spring Boot', 'Giảng viên Nguyễn Văn An đã giao bài tập mới cho lớp LTW3 - Nhóm 01.', 'ASSIGNMENT', '1', TRUE),
    (3, 5, 'Kết quả Đề ôn tập Spring Boot Cơ bản', 'Bạn đạt 10.00 điểm (2/2 câu đúng) ở lượt thi ôn tập.', 'EXAM_RESULT', '2', FALSE),
    (4, 2, 'Yêu cầu tham gia lớp học mới', 'Sinh viên Hoàng Văn Em đang chờ duyệt vào lớp LTW3 - Nhóm 01.', 'SYSTEM', '1', FALSE);
