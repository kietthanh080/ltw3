// Bộ dữ liệu mẫu đồng bộ 100% với database/01_nguoi_1_tai_khoan_lop_hoc.sql
// và database/02_nguoi_2_cau_hoi_thi_thong_ke.sql dùng cho chế độ Xem trước (Preview).

export function createSeedDatabase() {
  return {
    roles: [
      { id: 1, name: "ADMIN" },
      { id: 2, name: "TEACHER" },
      { id: 3, name: "STUDENT" },
    ],
    users: [
      { id: 1, username: "admin", email: "admin@ltw3.edu.vn", fullName: "Quản trị viên Hệ thống", avatarUrl: "", roleId: 1, roleName: "ADMIN", isActive: true, createdAt: "2026-12-01T08:00:00", updatedAt: "2026-12-18T10:00:00" },
      { id: 2, username: "gv_an", email: "nguyenvanan@ltw3.edu.vn", fullName: "Nguyễn Văn An", avatarUrl: "", roleId: 2, roleName: "TEACHER", isActive: true, createdAt: "2026-12-02T08:30:00", updatedAt: "2026-12-18T11:15:00" },
      { id: 3, username: "gv_binh", email: "tranthibinh@ltw3.edu.vn", fullName: "Trần Thị Bình", avatarUrl: "", roleId: 2, roleName: "TEACHER", isActive: true, createdAt: "2026-12-02T09:00:00", updatedAt: "2026-12-18T11:20:00" },
      { id: 4, username: "sv_cuong", email: "levancuong@ltw3.edu.vn", fullName: "Lê Văn Cường", avatarUrl: "", roleId: 3, roleName: "STUDENT", isActive: true, createdAt: "2026-12-03T09:15:00", updatedAt: "2026-12-18T14:00:00" },
      { id: 5, username: "sv_dung", email: "phamthidung@ltw3.edu.vn", fullName: "Phạm Thị Dung", avatarUrl: "", roleId: 3, roleName: "STUDENT", isActive: true, createdAt: "2026-12-03T09:20:00", updatedAt: "2026-12-18T14:05:00" },
      { id: 6, username: "sv_em", email: "hoangvanem@ltw3.edu.vn", fullName: "Hoàng Văn Em", avatarUrl: "", roleId: 3, roleName: "STUDENT", isActive: true, createdAt: "2026-12-04T10:00:00", updatedAt: "2026-12-18T14:10:00" },
    ],
    refreshTokens: [
      { id: 1, userId: 4, token: "rt_demo_sv_cuong_active_token_001", expiryDate: "2027-01-02T08:00:00", revoked: false },
      { id: 2, userId: 2, token: "rt_demo_gv_an_revoked_token_002", expiryDate: "2026-12-27T08:00:00", revoked: true },
    ],
    subjects: [
      { id: 1, code: "WEB301", name: "Lập trình Web Nâng cao (Spring Boot)", description: "Xây dựng hệ thống backend Spring Boot, REST API, JPA và bảo mật JWT.", thumbnailUrl: "", createdAt: "2026-12-05T08:00:00" },
      { id: 2, code: "DB201", name: "Hệ quản trị Cơ sở dữ liệu MySQL", description: "Thiết kế lược đồ quan hệ, chuẩn hóa dữ liệu, khóa ngoại và tối ưu chỉ mục.", thumbnailUrl: "", createdAt: "2026-12-05T08:10:00" },
      { id: 3, code: "ENG101", name: "Tiếng Anh Chuyên ngành CNTT", description: "Từ vựng và kỹ năng đọc hiểu tài liệu kỹ thuật phần mềm.", thumbnailUrl: "", createdAt: "2026-12-05T08:20:00" },
    ],
    classrooms: [
      { id: 1, subjectId: 1, teacherId: 2, name: "LTW3 - Nhóm 01", joinCode: "LTW301", description: "Lớp học phần Lập trình Web 3 học kỳ chính quy.", isActive: true, createdAt: "2026-12-06T08:00:00" },
      { id: 2, subjectId: 2, teacherId: 2, name: "CSDL MySQL - Nhóm 02", joinCode: "CSDL02", description: "Lớp thực hành thiết kế và tối ưu MySQL.", isActive: true, createdAt: "2026-12-06T08:15:00" },
      { id: 3, subjectId: 3, teacherId: 3, name: "Tiếng Anh CNTT - K24", joinCode: "ENGK24", description: "Lớp bồi dưỡng tiếng Anh chuyên ngành công nghệ thông tin.", isActive: true, createdAt: "2026-12-06T08:30:00" },
    ],
    classroomMembers: [
      { id: 1, classroomId: 1, studentId: 4, status: "APPROVED", progressPercent: 66.67, joinedAt: "2026-12-07T09:00:00" },
      { id: 2, classroomId: 1, studentId: 5, status: "APPROVED", progressPercent: 33.33, joinedAt: "2026-12-07T09:10:00" },
      { id: 3, classroomId: 1, studentId: 6, status: "PENDING", progressPercent: 0.0, joinedAt: "2026-12-25T16:40:00" },
      { id: 4, classroomId: 2, studentId: 4, status: "APPROVED", progressPercent: 50.0, joinedAt: "2026-12-08T10:00:00" },
      { id: 5, classroomId: 2, studentId: 5, status: "APPROVED", progressPercent: 100.0, joinedAt: "2026-12-08T10:05:00" },
      { id: 6, classroomId: 3, studentId: 5, status: "APPROVED", progressPercent: 0.0, joinedAt: "2026-12-09T14:00:00" },
      { id: 7, classroomId: 3, studentId: 6, status: "BLOCKED", progressPercent: 0.0, joinedAt: "2026-12-09T14:15:00" },
    ],
    sections: [
      { id: 1, classroomId: 1, title: "Chương 1: Kiến trúc Service & Spring Boot", orderIndex: 1 },
      { id: 2, classroomId: 1, title: "Chương 2: RESTful API & Bảo mật JWT", orderIndex: 2 },
      { id: 3, classroomId: 2, title: "Chương 1: Chuẩn hóa dữ liệu & Khóa ngoại", orderIndex: 1 },
      { id: 4, classroomId: 3, title: "Unit 1: Software Engineering Vocabulary", orderIndex: 1 },
    ],
    lessons: [
      { id: 1, sectionId: 1, title: "Bài 1: Tổng quan Spring Boot 4", contentHtml: "<p>Cấu trúc project Maven đa module và khởi chạy service.</p>", videoUrl: "https://example.com/videos/ltw3-b1.mp4", attachmentPdfUrl: "https://example.com/docs/ltw3-b1.pdf", orderIndex: 1 },
      { id: 2, sectionId: 1, title: "Bài 2: Cấu hình Application YAML & JPA", contentHtml: "<p>Kết nối MySQL với Spring Data JPA và HikariCP.</p>", videoUrl: "https://example.com/videos/ltw3-b2.mp4", attachmentPdfUrl: "https://example.com/docs/ltw3-b2.pdf", orderIndex: 2 },
      { id: 3, sectionId: 2, title: "Bài 3: Xây dựng Controller & Service", contentHtml: "<p>Thiết kế endpoint chuẩn REST và xử lý ngoại lệ.</p>", videoUrl: "https://example.com/videos/ltw3-b3.mp4", attachmentPdfUrl: "https://example.com/docs/ltw3-b3.pdf", orderIndex: 1 },
      { id: 4, sectionId: 3, title: "Bài 1: Thiết kế bảng & Khóa chính/Khóa ngoại", contentHtml: "<p>Ràng buộc toàn vẹn dữ liệu giữa các bảng trong cùng schema.</p>", videoUrl: "https://example.com/videos/db-b1.mp4", attachmentPdfUrl: "https://example.com/docs/db-b1.pdf", orderIndex: 1 },
      { id: 5, sectionId: 3, title: "Bài 2: Tối ưu Index trong MySQL", contentHtml: "<p>Cách đánh index cho truy vấn lọc và sắp xếp.</p>", videoUrl: "https://example.com/videos/db-b2.mp4", attachmentPdfUrl: "https://example.com/docs/db-b2.pdf", orderIndex: 2 },
      { id: 6, sectionId: 4, title: "Lesson 1: Cloud & API Terminology", contentHtml: "<p>Microservice, endpoint, latency, throughput, idempotency.</p>", videoUrl: "https://example.com/videos/eng-l1.mp4", attachmentPdfUrl: "https://example.com/docs/eng-l1.pdf", orderIndex: 1 },
    ],
    classSchedules: [
      { id: 1, classroomId: 1, sectionId: 1, title: "Buổi 1: Khởi tạo dự án Spring Boot", scheduleDate: "2026-12-24", startTime: "08:00:00", endTime: "10:00:00", meetingUrl: "https://meet.example.com/ltw3-01", status: "COMPLETED", note: "Đã hoàn thành hướng dẫn cài đặt môi trường." },
      { id: 2, classroomId: 1, sectionId: 2, title: "Buổi 2: Thực hành REST API & Thi thử", scheduleDate: "2026-12-26", startTime: "13:30:00", endTime: "15:30:00", meetingUrl: "https://meet.example.com/ltw3-02", status: "LIVE", note: "Đang học trực tuyến và mở bài kiểm tra giữa kỳ." },
      { id: 3, classroomId: 2, sectionId: 3, title: "Buổi 1: Thiết kế và tối ưu MySQL", scheduleDate: "2026-12-28", startTime: "09:00:00", endTime: "11:00:00", meetingUrl: "https://meet.example.com/db-01", status: "UPCOMING", note: "Sinh viên xem trước tài liệu bài 1 và bài 2." },
      { id: 4, classroomId: 3, sectionId: 4, title: "Buổi bổ trợ Tiếng Anh chuyên ngành", scheduleDate: "2026-12-31", startTime: "14:00:00", endTime: "16:00:00", meetingUrl: "https://meet.example.com/eng-01", status: "CANCELLED", note: "Dời sang tuần sau theo lịch nghỉ lễ." },
    ],
    classroomAssignments: [
      { id: 1, classroomId: 1, sectionId: 1, mockExamId: "10000000-0000-0000-0000-000000000001", title: "Bài tập Chương 1: Spring Boot Cơ bản", startTime: "2026-12-21T08:00:00", deadline: "2026-12-31T23:59:00", maxAttempts: 3 },
      { id: 2, classroomId: 1, sectionId: 2, mockExamId: "10000000-0000-0000-0000-000000000002", title: "Bài kiểm tra giữa kỳ LTW3", startTime: "2026-12-26T06:00:00", deadline: "2026-12-26T18:00:00", maxAttempts: 1 },
      { id: 3, classroomId: 2, sectionId: 3, mockExamId: "10000000-0000-0000-0000-000000000003", title: "Bài tập Thực hành MySQL", startTime: "2026-12-23T08:00:00", deadline: "2027-01-02T23:59:00", maxAttempts: 2 },
    ],
    questions: [
      { id: "20000000-0000-0000-0000-000000000001", subjectId: 1, sectionTag: "Spring Boot Core", type: "SINGLE_CHOICE", difficulty: "EASY", contentHtml: "Annotation nào đánh dấu một class là điểm khởi chạy chính của ứng dụng Spring Boot?", optionsJson: '[{"key":"A","text":"@RestController","correct":false},{"key":"B","text":"@SpringBootApplication","correct":true},{"key":"C","text":"@EnableJpaRepositories","correct":false},{"key":"D","text":"@ConfigurationProperties","correct":false}]', explanationHtml: "@SpringBootApplication gộp @Configuration, @EnableAutoConfiguration và @ComponentScan.", sourceFile: "spring-core.docx", createdBy: 2 },
      { id: "20000000-0000-0000-0000-000000000002", subjectId: 1, sectionTag: "Spring Boot Core", type: "MULTIPLE_CHOICE", difficulty: "MEDIUM", contentHtml: "Chọn các annotation tạo ra HTTP endpoint trả về JSON trực tiếp trong Spring MVC:", optionsJson: '[{"key":"A","text":"@RestController","correct":true},{"key":"B","text":"@Entity","correct":false},{"key":"C","text":"@ResponseBody","correct":true},{"key":"D","text":"@Repository","correct":false}]', explanationHtml: "@RestController đã bao gồm @Controller và @ResponseBody.", sourceFile: "spring-core.docx", createdBy: 2 },
      { id: "20000000-0000-0000-0000-000000000003", subjectId: 1, sectionTag: "REST & Security", type: "SINGLE_CHOICE", difficulty: "HARD", contentHtml: "Trong Spring Security với JWT, bước xác thực token thường được đặt ở thành phần nào?", optionsJson: '[{"key":"A","text":"JpaRepository","correct":false},{"key":"B","text":"HibernateDialect","correct":false},{"key":"C","text":"OncePerRequestFilter","correct":true},{"key":"D","text":"ViewResolver","correct":false}]', explanationHtml: "Filter kế thừa OncePerRequestFilter kiểm tra JWT trước khi vào Controller.", sourceFile: "spring-security.docx", createdBy: 2 },
      { id: "20000000-0000-0000-0000-000000000004", subjectId: 1, sectionTag: "REST & Security", type: "FILL_BLANK", difficulty: "MEDIUM", contentHtml: "Mã trạng thái HTTP trả về khi client chưa xác thực (Unauthorized) là bao nhiêu?", optionsJson: '[{"key":"ANSWER","text":"401","correct":true}]', explanationHtml: "HTTP 401 Unauthorized dùng khi thiếu hoặc sai thông tin xác thực.", sourceFile: "spring-security.docx", createdBy: 2 },
      { id: "20000000-0000-0000-0000-000000000005", subjectId: 2, sectionTag: "SQL & Foreign Key", type: "SINGLE_CHOICE", difficulty: "EASY", contentHtml: "Mệnh đề nào dùng để tạo ràng buộc khóa ngoại giữa hai bảng trong MySQL?", optionsJson: '[{"key":"A","text":"FOREIGN KEY ... REFERENCES","correct":true},{"key":"B","text":"PRIMARY KEY ... LINK","correct":false},{"key":"C","text":"UNIQUE KEY ... JOIN","correct":false},{"key":"D","text":"INDEX ... CONNECT","correct":false}]', explanationHtml: "Dùng FOREIGN KEY (col) REFERENCES parent_table(id) để đảm bảo toàn vẹn tham chiếu.", sourceFile: "mysql-fk.pdf", createdBy: 2 },
      { id: "20000000-0000-0000-0000-000000000006", subjectId: 2, sectionTag: "SQL & Indexing", type: "MULTIPLE_CHOICE", difficulty: "VERY_HARD", contentHtml: "Những cột nào thường nên được đánh Index trong bảng giao dịch lớn?", optionsJson: '[{"key":"A","text":"Cột khóa ngoại thường xuyên JOIN","correct":true},{"key":"B","text":"Cột xuất hiện thường xuyên trong WHERE và ORDER BY","correct":true},{"key":"C","text":"Cột kiểu BOOLEAN chỉ có 2 giá trị phân bố đều","correct":false},{"key":"D","text":"Mọi cột LONGTEXT mô tả dài","correct":false}]', explanationHtml: "Index hiệu quả với khóa ngoại, cột chọn lọc cao dùng trong WHERE/ORDER BY.", sourceFile: "mysql-index.pdf", createdBy: 2 },
      { id: "20000000-0000-0000-0000-000000000007", subjectId: 2, sectionTag: "SQL & Indexing", type: "FILL_BLANK", difficulty: "MEDIUM", contentHtml: "Từ khóa trong MySQL dùng để tạo chỉ mục tăng tốc truy vấn tìm kiếm là gì (viết hoa)?", optionsJson: '[{"key":"ANSWER","text":"INDEX","correct":true}]', explanationHtml: "CREATE INDEX idx_name ON table_name(column_name).", sourceFile: "mysql-index.pdf", createdBy: 2 },
      { id: "20000000-0000-0000-0000-000000000008", subjectId: 3, sectionTag: "IT Vocabulary", type: "SINGLE_CHOICE", difficulty: "EASY", contentHtml: "Thuật ngữ nào mô tả một API gọi nhiều lần vẫn cho kết quả trạng thái như nhau?", optionsJson: '[{"key":"A","text":"Latency","correct":false},{"key":"B","text":"Throughput","correct":false},{"key":"C","text":"Serialization","correct":false},{"key":"D","text":"Idempotency","correct":true}]', explanationHtml: "Idempotency đảm bảo thực hiện lặp lại một thao tác không làm sai lệch kết quả cuối.", sourceFile: "eng-it.pdf", createdBy: 3 },
    ],
    mockExams: [
      { id: "10000000-0000-0000-0000-000000000001", title: "Đề ôn tập Spring Boot Cơ bản", subjectId: 1, examType: "PRACTICE", durationMinutes: 15, totalQuestions: 2, passScore: 5.0, isPublic: true, questionIds: '["20000000-0000-0000-0000-000000000001","20000000-0000-0000-0000-000000000002"]', createdBy: 2 },
      { id: "10000000-0000-0000-0000-000000000002", title: "Đề thi thử Giữa kỳ LTW3", subjectId: 1, examType: "SIMULATION", durationMinutes: 30, totalQuestions: 4, passScore: 5.0, isPublic: false, questionIds: '["20000000-0000-0000-0000-000000000001","20000000-0000-0000-0000-000000000002","20000000-0000-0000-0000-000000000003","20000000-0000-0000-0000-000000000004"]', createdBy: 2 },
      { id: "10000000-0000-0000-0000-000000000003", title: "Đề kiểm tra CSDL MySQL", subjectId: 2, examType: "SIMULATION", durationMinutes: 20, totalQuestions: 3, passScore: 5.0, isPublic: true, questionIds: '["20000000-0000-0000-0000-000000000005","20000000-0000-0000-0000-000000000006","20000000-0000-0000-0000-000000000007"]', createdBy: 2 },
    ],
    examSchedules: [
      { id: 1, mockExamId: "10000000-0000-0000-0000-000000000002", classroomId: 1, subjectId: 1, title: "Thi giữa kỳ LTW3 - Nhóm 01", startAt: "2026-12-26T06:00:00", endAt: "2026-12-26T10:00:00", lateEntryMinutes: 15, maxAttempts: 1, status: "ONGOING" },
      { id: 2, mockExamId: "10000000-0000-0000-0000-000000000003", classroomId: null, subjectId: 2, title: "Thi thử MySQL toàn trường (Công khai)", startAt: "2026-12-28T08:00:00", endAt: "2026-12-29T20:00:00", lateEntryMinutes: 15, maxAttempts: 2, status: "SCHEDULED" },
      { id: 3, mockExamId: "10000000-0000-0000-0000-000000000001", classroomId: 1, subjectId: 1, title: "Ôn tập Chương 1 LTW3 (Đợt 1)", startAt: "2026-12-21T08:00:00", endAt: "2026-12-22T20:00:00", lateEntryMinutes: 15, maxAttempts: 3, status: "CLOSED" },
    ],
    examAttempts: [
      { id: 1, studentId: 4, mockExamId: "10000000-0000-0000-0000-000000000001", scheduleId: 3, assignmentId: 1, subjectId: 1, mode: "PRACTICE", status: "SUBMITTED", score: 5.0, totalCorrect: 1, totalQuestions: 2, startedAt: "2026-12-22T09:10:00", submittedAt: "2026-12-22T09:15:20", durationSeconds: 320 },
      { id: 2, studentId: 5, mockExamId: "10000000-0000-0000-0000-000000000001", scheduleId: 3, assignmentId: 1, subjectId: 1, mode: "PRACTICE", status: "SUBMITTED", score: 10.0, totalCorrect: 2, totalQuestions: 2, startedAt: "2026-12-22T09:30:00", submittedAt: "2026-12-22T09:34:00", durationSeconds: 240 },
      { id: 3, studentId: 4, mockExamId: "10000000-0000-0000-0000-000000000002", scheduleId: 1, assignmentId: 2, subjectId: 1, mode: "SIMULATION", status: "IN_PROGRESS", score: 0.0, totalCorrect: 0, totalQuestions: 4, startedAt: "2026-12-26T06:25:00", submittedAt: null, durationSeconds: 0 },
      { id: 4, studentId: 4, mockExamId: "10000000-0000-0000-0000-000000000003", scheduleId: null, assignmentId: 3, subjectId: 2, mode: "SIMULATION", status: "SUBMITTED", score: 6.67, totalCorrect: 2, totalQuestions: 3, startedAt: "2026-12-25T14:00:00", submittedAt: "2026-12-25T14:13:00", durationSeconds: 780 },
      { id: 5, studentId: 5, mockExamId: "10000000-0000-0000-0000-000000000003", scheduleId: null, assignmentId: 3, subjectId: 2, mode: "SIMULATION", status: "EXPIRED", score: 3.33, totalCorrect: 1, totalQuestions: 3, startedAt: "2026-12-25T15:00:00", submittedAt: "2026-12-25T15:20:00", durationSeconds: 1200 },
    ],
    attemptAnswers: [
      { id: 1, attemptId: 1, questionId: "20000000-0000-0000-0000-000000000001", sectionTag: "Spring Boot Core", selectedOption: "B", isCorrect: true, isFlagged: false },
      { id: 2, attemptId: 1, questionId: "20000000-0000-0000-0000-000000000002", sectionTag: "Spring Boot Core", selectedOption: "A", isCorrect: false, isFlagged: true },
      { id: 3, attemptId: 2, questionId: "20000000-0000-0000-0000-000000000001", sectionTag: "Spring Boot Core", selectedOption: "B", isCorrect: true, isFlagged: false },
      { id: 4, attemptId: 2, questionId: "20000000-0000-0000-0000-000000000002", sectionTag: "Spring Boot Core", selectedOption: "A,C", isCorrect: true, isFlagged: false },
      { id: 5, attemptId: 4, questionId: "20000000-0000-0000-0000-000000000005", sectionTag: "SQL & Foreign Key", selectedOption: "A", isCorrect: true, isFlagged: false },
      { id: 6, attemptId: 4, questionId: "20000000-0000-0000-0000-000000000006", sectionTag: "SQL & Indexing", selectedOption: "A", isCorrect: false, isFlagged: true },
      { id: 7, attemptId: 4, questionId: "20000000-0000-0000-0000-000000000007", sectionTag: "SQL & Indexing", selectedOption: "INDEX", isCorrect: true, isFlagged: false },
    ],
    leaderboard: [
      { id: 1, mockExamId: "10000000-0000-0000-0000-000000000001", studentId: 5, bestScore: 10.0, updatedAt: "2026-12-22T09:34:00" },
      { id: 2, mockExamId: "10000000-0000-0000-0000-000000000001", studentId: 4, bestScore: 5.0, updatedAt: "2026-12-22T09:15:20" },
      { id: 3, mockExamId: "10000000-0000-0000-0000-000000000003", studentId: 4, bestScore: 6.67, updatedAt: "2026-12-25T14:13:00" },
      { id: 4, mockExamId: "10000000-0000-0000-0000-000000000003", studentId: 5, bestScore: 3.33, updatedAt: "2026-12-25T15:20:00" },
    ],
    topicStats: [
      { id: 1, studentId: 4, subjectId: 1, sectionTag: "Spring Boot Core", totalAttempted: 2, totalCorrect: 1, accuracyRate: 50.0 },
      { id: 2, studentId: 4, subjectId: 2, sectionTag: "SQL & Foreign Key", totalAttempted: 1, totalCorrect: 1, accuracyRate: 100.0 },
      { id: 3, studentId: 4, subjectId: 2, sectionTag: "SQL & Indexing", totalAttempted: 2, totalCorrect: 1, accuracyRate: 50.0 },
      { id: 4, studentId: 5, subjectId: 1, sectionTag: "Spring Boot Core", totalAttempted: 2, totalCorrect: 2, accuracyRate: 100.0 },
      { id: 5, studentId: 5, subjectId: 2, sectionTag: "SQL & Foreign Key", totalAttempted: 1, totalCorrect: 1, accuracyRate: 100.0 },
      { id: 6, studentId: 5, subjectId: 2, sectionTag: "SQL & Indexing", totalAttempted: 2, totalCorrect: 0, accuracyRate: 0.0 },
    ],
    notifications: [
      { id: 1, userId: 4, title: "Lịch thi giữa kỳ LTW3 đang diễn ra", message: "Bài thi thử Giữa kỳ LTW3 của lớp LTW3 - Nhóm 01 đã mở, bạn có thể tiếp tục làm bài.", type: "SCHEDULE", referenceId: "1", isRead: false, createdAt: "2026-12-26T06:00:00" },
      { id: 2, userId: 4, title: "Bài tập mới: Chương 1 Spring Boot", message: "Giảng viên Nguyễn Văn An đã giao bài tập mới cho lớp LTW3 - Nhóm 01.", type: "ASSIGNMENT", referenceId: "1", isRead: true, createdAt: "2026-12-21T08:05:00" },
      { id: 3, userId: 5, title: "Kết quả Đề ôn tập Spring Boot Cơ bản", message: "Bạn đạt 10.00 điểm (2/2 câu đúng) ở lượt thi ôn tập.", type: "EXAM_RESULT", referenceId: "2", isRead: false, createdAt: "2026-12-22T09:35:00" },
      { id: 4, userId: 2, title: "Yêu cầu tham gia lớp học mới", message: "Sinh viên Hoàng Văn Em đang chờ duyệt vào lớp LTW3 - Nhóm 01.", type: "SYSTEM", referenceId: "1", isRead: false, createdAt: "2026-12-25T16:41:00" },
    ],
  };
}
