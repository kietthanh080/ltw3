package vn.edu.ltw3.exam.service;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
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

    // Tạo câu hỏi mới (tự sinh UUID ở @PrePersist nếu chưa truyền id)
    public Question createQuestion(Question payload) {
        if (payload.getSubjectId() == null || payload.getType() == null
                || payload.getContentHtml() == null || payload.getContentHtml().isBlank()) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "subjectId, type và contentHtml là bắt buộc.");
        }
        return questionRepo.save(payload);
    }

    // Cập nhật nội dung, đáp án JSON, giải thích hoặc độ khó của câu hỏi
    public Question updateQuestion(String id, Question payload) {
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

    // Xóa câu hỏi theo UUID
    public void deleteQuestion(String id) {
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

    // Tạo đề thi mẫu mới (mặc định questionIds là mảng JSON rỗng nếu bỏ trống)
    public MockExam createMockExam(MockExam payload) {
        if (payload.getTitle() == null || payload.getTitle().isBlank()
                || payload.getSubjectId() == null || payload.getDurationMinutes() == null
                || payload.getTotalQuestions() == null) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "title, subjectId, durationMinutes và totalQuestions là bắt buộc.");
        }
        if (payload.getQuestionIds() == null || payload.getQuestionIds().isBlank()) {
            payload.setQuestionIds("[]");
        }
        return mockExamRepo.save(payload);
    }

    // Cập nhật cấu hình đề thi mẫu (thời lượng, điểm đạt, danh sách câu hỏi JSON)
    public MockExam updateMockExam(String id, MockExam payload) {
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
        if (payload.getDurationMinutes() != null) {
            current.setDurationMinutes(payload.getDurationMinutes());
        }
        if (payload.getTotalQuestions() != null) {
            current.setTotalQuestions(payload.getTotalQuestions());
        }
        if (payload.getPassScore() != null) {
            current.setPassScore(payload.getPassScore());
        }
        if (payload.getIsPublic() != null) {
            current.setIsPublic(payload.getIsPublic());
        }
        if (payload.getQuestionIds() != null && !payload.getQuestionIds().isBlank()) {
            current.setQuestionIds(payload.getQuestionIds());
        }
        return mockExamRepo.save(current);
    }

    // Xóa đề thi mẫu theo UUID
    public void deleteMockExam(String id) {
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

    // Tạo lịch thi mới (kiểm tra đề thi mẫu tồn tại trước khi lưu)
    public ExamSchedule createSchedule(ExamSchedule payload) {
        if (payload.getMockExamId() == null || payload.getMockExamId().isBlank()
                || payload.getSubjectId() == null || payload.getTitle() == null || payload.getTitle().isBlank()
                || payload.getStartAt() == null || payload.getEndAt() == null) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "mockExamId, subjectId, title, startAt và endAt là bắt buộc.");
        }
        getMockExam(payload.getMockExamId());
        payload.setId(null);
        return scheduleRepo.save(payload);
    }

    // Cập nhật thời gian mở/đóng, số lượt thi hoặc trạng thái lịch thi
    public ExamSchedule updateSchedule(Long id, ExamSchedule payload) {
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
        if (payload.getStartAt() != null) {
            current.setStartAt(payload.getStartAt());
        }
        if (payload.getEndAt() != null) {
            current.setEndAt(payload.getEndAt());
        }
        if (payload.getLateEntryMinutes() != null) {
            current.setLateEntryMinutes(payload.getLateEntryMinutes());
        }
        if (payload.getMaxAttempts() != null) {
            current.setMaxAttempts(payload.getMaxAttempts());
        }
        if (payload.getStatus() != null) {
            current.setStatus(payload.getStatus());
        }
        return scheduleRepo.save(current);
    }

    // Xóa lịch thi theo id
    public void deleteSchedule(Long id) {
        scheduleRepo.delete(getSchedule(id));
    }
}
