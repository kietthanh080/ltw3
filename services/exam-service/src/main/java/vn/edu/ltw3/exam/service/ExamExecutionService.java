package vn.edu.ltw3.exam.service;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import vn.edu.ltw3.exam.config.ExamApiException;
import vn.edu.ltw3.exam.entity.*;
import vn.edu.ltw3.exam.repository.*;

// Dịch vụ CRUD cho Lượt thi (exam_attempts), Câu trả lời (attempt_answers), Câu sai (user_wrong_questions), Đánh dấu (bookmarked_questions) và Phiên thi (exam_sessions)
@Service
public class ExamExecutionService {

    private final QuestionBankService bankService;
    private final ExamAttemptRepository attemptRepo;
    private final AttemptAnswerRepository answerRepo;
    private final UserWrongQuestionRepository wrongRepo;
    private final BookmarkedQuestionRepository bookmarkRepo;
    private final ExamSessionRepository sessionRepo;

    public ExamExecutionService(
            QuestionBankService bankService,
            ExamAttemptRepository attemptRepo,
            AttemptAnswerRepository answerRepo,
            UserWrongQuestionRepository wrongRepo,
            BookmarkedQuestionRepository bookmarkRepo,
            ExamSessionRepository sessionRepo
    ) {
        this.bankService = bankService;
        this.attemptRepo = attemptRepo;
        this.answerRepo = answerRepo;
        this.wrongRepo = wrongRepo;
        this.bookmarkRepo = bookmarkRepo;
        this.sessionRepo = sessionRepo;
    }

    // --- Exam Attempts ---
    // Lấy danh sách lượt thi (lọc theo studentId, mockExamId, subjectId hoặc status)
    public List<ExamAttempt> listAttempts(Long studentId, String mockExamId, Long subjectId, AttemptStatus status) {
        if (studentId != null) {
            return attemptRepo.findByStudentId(studentId);
        }
        if (mockExamId != null && !mockExamId.isBlank()) {
            return attemptRepo.findByMockExamId(mockExamId.trim());
        }
        if (subjectId != null) {
            return attemptRepo.findBySubjectId(subjectId);
        }
        if (status != null) {
            return attemptRepo.findByStatus(status);
        }
        return attemptRepo.findAll();
    }

    // Lấy chi tiết một lượt thi theo id
    public ExamAttempt getAttempt(Long id) {
        return attemptRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy lượt thi id=" + id));
    }

    // Khởi tạo lượt thi mới (kiểm tra đề mẫu và lịch thi nếu có)
    public ExamAttempt createAttempt(ExamAttempt payload) {
        if (payload.getStudentId() == null || payload.getMockExamId() == null || payload.getMockExamId().isBlank()
                || payload.getSubjectId() == null || payload.getMode() == null || payload.getTotalQuestions() == null) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "studentId, mockExamId, subjectId, mode và totalQuestions là bắt buộc.");
        }
        bankService.getMockExam(payload.getMockExamId());
        if (payload.getScheduleId() != null) {
            bankService.getSchedule(payload.getScheduleId());
        }
        payload.setId(null);
        return attemptRepo.save(payload);
    }

    // Cập nhật trạng thái, điểm số, số câu đúng và thời gian nộp bài
    public ExamAttempt updateAttempt(Long id, ExamAttempt payload) {
        ExamAttempt current = getAttempt(id);
        if (payload.getStatus() != null) {
            current.setStatus(payload.getStatus());
        }
        if (payload.getScore() != null) {
            current.setScore(payload.getScore());
        }
        if (payload.getTotalCorrect() != null) {
            current.setTotalCorrect(payload.getTotalCorrect());
        }
        if (payload.getSubmittedAt() != null) {
            current.setSubmittedAt(payload.getSubmittedAt());
        }
        if (payload.getDurationSeconds() != null) {
            current.setDurationSeconds(payload.getDurationSeconds());
        }
        return attemptRepo.save(current);
    }

    // Xóa lượt thi theo id
    public void deleteAttempt(Long id) {
        attemptRepo.delete(getAttempt(id));
    }

    // --- Attempt Answers ---
    // Lấy danh sách câu trả lời (lọc theo attemptId của lượt thi)
    public List<AttemptAnswer> listAnswers(Long attemptId) {
        if (attemptId != null) {
            return answerRepo.findByAttemptId(attemptId);
        }
        return answerRepo.findAll();
    }

    // Lấy chi tiết một câu trả lời theo id
    public AttemptAnswer getAnswer(Long id) {
        return answerRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy câu trả lời id=" + id));
    }

    // Lưu câu trả lời của thí sinh cho một câu hỏi trong lượt thi
    public AttemptAnswer createAnswer(AttemptAnswer payload) {
        if (payload.getAttemptId() == null || payload.getQuestionId() == null || payload.getQuestionId().isBlank()) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "attemptId và questionId là bắt buộc.");
        }
        getAttempt(payload.getAttemptId());
        bankService.getQuestion(payload.getQuestionId());
        payload.setId(null);
        return answerRepo.save(payload);
    }

    // Cập nhật đáp án đã chọn, kết quả đúng/sai hoặc trạng thái gắn cờ
    public AttemptAnswer updateAnswer(Long id, AttemptAnswer payload) {
        AttemptAnswer current = getAnswer(id);
        if (payload.getSelectedOption() != null) {
            current.setSelectedOption(payload.getSelectedOption());
        }
        if (payload.getIsCorrect() != null) {
            current.setIsCorrect(payload.getIsCorrect());
        }
        if (payload.getIsFlagged() != null) {
            current.setIsFlagged(payload.getIsFlagged());
        }
        return answerRepo.save(current);
    }

    // Xóa câu trả lời theo id
    public void deleteAnswer(Long id) {
        answerRepo.delete(getAnswer(id));
    }

    // --- Wrong Questions ---
    // Lấy danh sách câu làm sai để ôn tập (lọc theo studentId và/hoặc subjectId)
    public List<UserWrongQuestion> listWrongQuestions(Long studentId, Long subjectId) {
        if (studentId != null && subjectId != null) {
            return wrongRepo.findByStudentIdAndSubjectId(studentId, subjectId);
        }
        if (studentId != null) {
            return wrongRepo.findByStudentId(studentId);
        }
        return wrongRepo.findAll();
    }

    // Lấy chi tiết một bản ghi câu làm sai theo id
    public UserWrongQuestion getWrongQuestion(Long id) {
        return wrongRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy câu làm sai id=" + id));
    }

    // Thêm câu hỏi vào danh sách câu làm sai của sinh viên
    public UserWrongQuestion createWrongQuestion(UserWrongQuestion payload) {
        if (payload.getStudentId() == null || payload.getSubjectId() == null
                || payload.getQuestionId() == null || payload.getQuestionId().isBlank()) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "studentId, subjectId và questionId là bắt buộc.");
        }
        bankService.getQuestion(payload.getQuestionId());
        payload.setId(null);
        return wrongRepo.save(payload);
    }

    // Cập nhật số lần làm sai hoặc chuỗi trả lời đúng liên tiếp
    public UserWrongQuestion updateWrongQuestion(Long id, UserWrongQuestion payload) {
        UserWrongQuestion current = getWrongQuestion(id);
        if (payload.getWrongCount() != null) {
            current.setWrongCount(payload.getWrongCount());
        }
        if (payload.getConsecutiveCorrect() != null) {
            current.setConsecutiveCorrect(payload.getConsecutiveCorrect());
        }
        if (payload.getSectionTag() != null) {
            current.setSectionTag(payload.getSectionTag());
        }
        return wrongRepo.save(current);
    }

    // Xóa câu làm sai khỏi danh sách ôn tập
    public void deleteWrongQuestion(Long id) {
        wrongRepo.delete(getWrongQuestion(id));
    }

    // --- Bookmarked Questions ---
    // Lấy danh sách câu hỏi đã đánh dấu (lọc theo studentId và/hoặc subjectId)
    public List<BookmarkedQuestion> listBookmarks(Long studentId, Long subjectId) {
        if (studentId != null && subjectId != null) {
            return bookmarkRepo.findByStudentIdAndSubjectId(studentId, subjectId);
        }
        if (studentId != null) {
            return bookmarkRepo.findByStudentId(studentId);
        }
        return bookmarkRepo.findAll();
    }

    // Lấy chi tiết một câu hỏi đã đánh dấu theo id
    public BookmarkedQuestion getBookmark(Long id) {
        return bookmarkRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy câu đánh dấu id=" + id));
    }

    // Đánh dấu câu hỏi kèm ghi chú cá nhân cho sinh viên
    public BookmarkedQuestion createBookmark(BookmarkedQuestion payload) {
        if (payload.getStudentId() == null || payload.getSubjectId() == null
                || payload.getQuestionId() == null || payload.getQuestionId().isBlank()) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "studentId, subjectId và questionId là bắt buộc.");
        }
        bankService.getQuestion(payload.getQuestionId());
        payload.setId(null);
        return bookmarkRepo.save(payload);
    }

    // Cập nhật ghi chú cá nhân của câu hỏi đã đánh dấu
    public BookmarkedQuestion updateBookmark(Long id, BookmarkedQuestion payload) {
        BookmarkedQuestion current = getBookmark(id);
        if (payload.getPersonalNote() != null) {
            current.setPersonalNote(payload.getPersonalNote());
        }
        return bookmarkRepo.save(current);
    }

    // Bỏ đánh dấu câu hỏi theo id
    public void deleteBookmark(Long id) {
        bookmarkRepo.delete(getBookmark(id));
    }

    // --- Exam Sessions ---
    // Lấy danh sách phiên thi đang hoạt động (lọc theo studentId)
    public List<ExamSession> listSessions(Long studentId) {
        if (studentId != null) {
            return sessionRepo.findByStudentId(studentId);
        }
        return sessionRepo.findAll();
    }

    // Lấy phiên thi đang mở theo attemptId
    public ExamSession getSession(Long attemptId) {
        return sessionRepo.findById(attemptId)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy phiên thi attemptId=" + attemptId));
    }

    // Tạo phiên thi tạm lưu đáp án JSON cho một lượt thi đang diễn ra
    public ExamSession createSession(ExamSession payload) {
        if (payload.getAttemptId() == null || payload.getStudentId() == null
                || payload.getEndTime() == null || payload.getExpiresAt() == null) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "attemptId, studentId, endTime và expiresAt là bắt buộc.");
        }
        getAttempt(payload.getAttemptId());
        if (sessionRepo.existsById(payload.getAttemptId())) {
            throw new ExamApiException(HttpStatus.CONFLICT, "Phiên thi đã tồn tại cho attemptId=" + payload.getAttemptId());
        }
        if (payload.getAnswersJson() == null || payload.getAnswersJson().isBlank()) {
            payload.setAnswersJson("{}");
        }
        return sessionRepo.save(payload);
    }

    // Cập nhật đáp án tạm JSON hoặc thời gian kết thúc của phiên thi
    public ExamSession updateSession(Long attemptId, ExamSession payload) {
        ExamSession current = getSession(attemptId);
        if (payload.getEndTime() != null) {
            current.setEndTime(payload.getEndTime());
        }
        if (payload.getAnswersJson() != null && !payload.getAnswersJson().isBlank()) {
            current.setAnswersJson(payload.getAnswersJson());
        }
        if (payload.getExpiresAt() != null) {
            current.setExpiresAt(payload.getExpiresAt());
        }
        return sessionRepo.save(current);
    }

    // Xóa phiên thi theo attemptId
    public void deleteSession(Long attemptId) {
        sessionRepo.delete(getSession(attemptId));
    }
}
