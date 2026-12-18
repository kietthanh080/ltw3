package vn.edu.ltw3.exam.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import vn.edu.ltw3.exam.config.AuthContext;
import vn.edu.ltw3.exam.config.ExamApiException;
import vn.edu.ltw3.exam.entity.*;
import vn.edu.ltw3.exam.repository.*;

// Dịch vụ CRUD cho Ngân hàng câu hỏi (questions), Đề mẫu (mock_exams) và Lịch thi (exam_schedules)
@Service
public class QuestionBankService {

    private final QuestionRepository questionRepo;
    private final MockExamRepository mockExamRepo;
    private final ExamScheduleRepository scheduleRepo;

    public QuestionBankService(
            QuestionRepository questionRepo,
            MockExamRepository mockExamRepo,
            ExamScheduleRepository scheduleRepo
    ) {
        this.questionRepo = questionRepo;
        this.mockExamRepo = mockExamRepo;
        this.scheduleRepo = scheduleRepo;
    }

    // --- Questions ---
    // Lấy danh sách câu hỏi (lọc theo môn học, chuyên đề, độ khó hoặc loại câu hỏi)
    public List<Question> listQuestions(Long subjectId, String sectionTag, Difficulty difficulty, QuestionType type) {
        if (subjectId != null && sectionTag != null && !sectionTag.isBlank()) {
            return questionRepo.findBySubjectIdAndSectionTag(subjectId, sectionTag.trim());
        }
        if (subjectId != null && difficulty != null) {
            return questionRepo.findBySubjectIdAndDifficulty(subjectId, difficulty);
        }
        if (subjectId != null) {
            return questionRepo.findBySubjectId(subjectId);
        }
        if (type != null) {
            return questionRepo.findByType(type);
        }
        return questionRepo.findAll();
    }

    // Lấy chi tiết một câu hỏi theo UUID
    public Question getQuestion(String id) {
        return questionRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy câu hỏi id=" + id));
    }

    // Tạo câu hỏi mới (chỉ TEACHER/ADMIN, tự sinh UUID ở @PrePersist nếu chưa truyền id)
    public Question createQuestion(Question payload) {
        AuthContext.requireTeacherOrAdmin();
        if (payload.getSubjectId() == null || payload.getType() == null
                || payload.getContentHtml() == null || payload.getContentHtml().isBlank()) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "subjectId, type và contentHtml là bắt buộc.");
        }
        return questionRepo.save(payload);
    }

    // Cập nhật nội dung, đáp án JSON, giải thích hoặc độ khó của câu hỏi (chỉ TEACHER/ADMIN)
    public Question updateQuestion(String id, Question payload) {
        AuthContext.requireTeacherOrAdmin();
        Question current = getQuestion(id);
        if (payload.getSubjectId() != null) {
            current.setSubjectId(payload.getSubjectId());
        }
        if (payload.getSectionTag() != null) {
            current.setSectionTag(payload.getSectionTag());
        }
        if (payload.getType() != null) {
            current.setType(payload.getType());
        }
        if (payload.getDifficulty() != null) {
            current.setDifficulty(payload.getDifficulty());
        }
        if (payload.getContentHtml() != null && !payload.getContentHtml().isBlank()) {
            current.setContentHtml(payload.getContentHtml());
        }
        if (payload.getImageUrl() != null) {
            current.setImageUrl(payload.getImageUrl());
        }
        if (payload.getOptionsJson() != null) {
            current.setOptionsJson(payload.getOptionsJson());
        }
        if (payload.getExplanationHtml() != null) {
            current.setExplanationHtml(payload.getExplanationHtml());
        }
        if (payload.getSourceFile() != null) {
            current.setSourceFile(payload.getSourceFile());
        }
        return questionRepo.save(current);
    }

    // Xóa câu hỏi theo UUID (chỉ TEACHER/ADMIN)
    public void deleteQuestion(String id) {
        AuthContext.requireTeacherOrAdmin();
        questionRepo.delete(getQuestion(id));
    }

    // --- Mock Exams ---
    // Lấy danh sách đề thi mẫu (lọc theo subjectId, examType hoặc isPublic)
    public List<MockExam> listMockExams(Long subjectId, ExamType examType, Boolean isPublic) {
        if (subjectId != null) {
            return mockExamRepo.findBySubjectId(subjectId);
        }
        if (examType != null) {
            return mockExamRepo.findByExamType(examType);
        }
        if (isPublic != null) {
            return mockExamRepo.findByIsPublic(isPublic);
        }
        return mockExamRepo.findAll();
    }

    // Lấy chi tiết một đề thi mẫu theo UUID
    public MockExam getMockExam(String id) {
        return mockExamRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đề mẫu id=" + id));
    }

    // Tạo đề thi mẫu mới (chỉ TEACHER/ADMIN, kiểm tra durationMinutes/totalQuestions >= 1 và passScore in [0,10])
    public MockExam createMockExam(MockExam payload) {
        AuthContext.requireTeacherOrAdmin();
        if (payload.getTitle() == null || payload.getTitle().isBlank()
                || payload.getSubjectId() == null || payload.getDurationMinutes() == null
                || payload.getTotalQuestions() == null) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "title, subjectId, durationMinutes và totalQuestions là bắt buộc.");
        }
        validateMockExamParams(payload.getDurationMinutes(), payload.getTotalQuestions(), payload.getPassScore());
        if (payload.getQuestionIds() == null || payload.getQuestionIds().isBlank()) {
            payload.setQuestionIds("[]");
        }
        return mockExamRepo.save(payload);
    }

    // Cập nhật cấu hình đề thi mẫu (chỉ TEACHER/ADMIN)
    public MockExam updateMockExam(String id, MockExam payload) {
        AuthContext.requireTeacherOrAdmin();
        MockExam current = getMockExam(id);
        if (payload.getTitle() != null && !payload.getTitle().isBlank()) {
            current.setTitle(payload.getTitle().trim());
        }
        if (payload.getSubjectId() != null) {
            current.setSubjectId(payload.getSubjectId());
        }
        if (payload.getExamType() != null) {
            current.setExamType(payload.getExamType());
        }
        Integer nextDuration = payload.getDurationMinutes() != null ? payload.getDurationMinutes() : current.getDurationMinutes();
        Integer nextTotalQ = payload.getTotalQuestions() != null ? payload.getTotalQuestions() : current.getTotalQuestions();
        BigDecimal nextPassScore = payload.getPassScore() != null ? payload.getPassScore() : current.getPassScore();
        validateMockExamParams(nextDuration, nextTotalQ, nextPassScore);
        current.setDurationMinutes(nextDuration);
        current.setTotalQuestions(nextTotalQ);
        current.setPassScore(nextPassScore);
        if (payload.getIsPublic() != null) {
            current.setIsPublic(payload.getIsPublic());
        }
        if (payload.getQuestionIds() != null && !payload.getQuestionIds().isBlank()) {
            current.setQuestionIds(payload.getQuestionIds());
        }
        return mockExamRepo.save(current);
    }

    // Xóa đề thi mẫu theo UUID (chỉ TEACHER/ADMIN)
    public void deleteMockExam(String id) {
        AuthContext.requireTeacherOrAdmin();
        mockExamRepo.delete(getMockExam(id));
    }

    // --- Exam Schedules ---
    // Lấy danh sách lịch thi (lọc theo lớp học, môn học hoặc trạng thái)
    public List<ExamSchedule> listSchedules(Long classroomId, Long subjectId, ExamScheduleStatus status) {
        if (classroomId != null) {
            return scheduleRepo.findByClassroomId(classroomId);
        }
        if (subjectId != null) {
            return scheduleRepo.findBySubjectId(subjectId);
        }
        if (status != null) {
            return scheduleRepo.findByStatus(status);
        }
        return scheduleRepo.findAll();
    }

    // Lấy chi tiết một lịch thi theo id
    public ExamSchedule getSchedule(Long id) {
        return scheduleRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy lịch thi id=" + id));
    }

    // Tạo lịch thi mới (chỉ TEACHER/ADMIN, kiểm tra đề thi tồn tại và ràng buộc thời gian)
    public ExamSchedule createSchedule(ExamSchedule payload) {
        AuthContext.requireTeacherOrAdmin();
        if (payload.getMockExamId() == null || payload.getMockExamId().isBlank()
                || payload.getSubjectId() == null || payload.getTitle() == null || payload.getTitle().isBlank()
                || payload.getStartAt() == null || payload.getEndAt() == null) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "mockExamId, subjectId, title, startAt và endAt là bắt buộc.");
        }
        validateScheduleParams(payload.getStartAt(), payload.getEndAt(), payload.getLateEntryMinutes(), payload.getMaxAttempts());
        getMockExam(payload.getMockExamId());
        payload.setId(null);
        return scheduleRepo.save(payload);
    }

    // Cập nhật thời gian mở/đóng, số lượt thi hoặc trạng thái lịch thi (chỉ TEACHER/ADMIN)
    public ExamSchedule updateSchedule(Long id, ExamSchedule payload) {
        AuthContext.requireTeacherOrAdmin();
        ExamSchedule current = getSchedule(id);
        if (payload.getMockExamId() != null && !payload.getMockExamId().isBlank()) {
            getMockExam(payload.getMockExamId());
            current.setMockExamId(payload.getMockExamId());
        }
        if (payload.getClassroomId() != null) {
            current.setClassroomId(payload.getClassroomId());
        }
        if (payload.getSubjectId() != null) {
            current.setSubjectId(payload.getSubjectId());
        }
        if (payload.getTitle() != null && !payload.getTitle().isBlank()) {
            current.setTitle(payload.getTitle().trim());
        }
        LocalDateTime nextStart = payload.getStartAt() != null ? payload.getStartAt() : current.getStartAt();
        LocalDateTime nextEnd = payload.getEndAt() != null ? payload.getEndAt() : current.getEndAt();
        Integer nextLate = payload.getLateEntryMinutes() != null ? payload.getLateEntryMinutes() : current.getLateEntryMinutes();
        Integer nextMax = payload.getMaxAttempts() != null ? payload.getMaxAttempts() : current.getMaxAttempts();
        validateScheduleParams(nextStart, nextEnd, nextLate, nextMax);
        current.setStartAt(nextStart);
        current.setEndAt(nextEnd);
        current.setLateEntryMinutes(nextLate);
        current.setMaxAttempts(nextMax);
        if (payload.getStatus() != null) {
            current.setStatus(payload.getStatus());
        }
        return scheduleRepo.save(current);
    }

    // Xóa lịch thi theo id (chỉ TEACHER/ADMIN)
    public void deleteSchedule(Long id) {
        AuthContext.requireTeacherOrAdmin();
        scheduleRepo.delete(getSchedule(id));
    }

    // Kiểm tra thông số đề mẫu hợp lệ (durationMinutes >= 1, totalQuestions >= 1, passScore in [0, 10])
    private void validateMockExamParams(Integer durationMinutes, Integer totalQuestions, BigDecimal passScore) {
        if (durationMinutes == null || durationMinutes < 1) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "durationMinutes phải lớn hơn hoặc bằng 1.");
        }
        if (totalQuestions == null || totalQuestions < 1) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "totalQuestions phải lớn hơn hoặc bằng 1.");
        }
        if (passScore != null && (passScore.compareTo(BigDecimal.ZERO) < 0 || passScore.compareTo(new BigDecimal("10")) > 0)) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "passScore phải nằm trong khoảng từ 0 đến 10.");
        }
    }

    // Kiểm tra khung giờ lịch thi (startAt < endAt), thời gian vào trễ (>= 0) và số lượt thi (>= 1)
    private void validateScheduleParams(LocalDateTime startAt, LocalDateTime endAt, Integer lateEntryMinutes, Integer maxAttempts) {
        if (!startAt.isBefore(endAt)) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "startAt phải sớm hơn endAt.");
        }
        if (lateEntryMinutes != null && lateEntryMinutes < 0) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "lateEntryMinutes không được âm.");
        }
        if (maxAttempts != null && maxAttempts < 1) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "maxAttempts phải lớn hơn hoặc bằng 1.");
        }
    }
}
