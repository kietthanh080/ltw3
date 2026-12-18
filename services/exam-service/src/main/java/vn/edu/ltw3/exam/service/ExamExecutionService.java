package vn.edu.ltw3.exam.service;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import vn.edu.ltw3.exam.config.AuthContext;
import vn.edu.ltw3.exam.config.AuthPrincipal;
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
    // Lấy danh sách lượt thi (TEACHER/ADMIN xem tất cả; STUDENT chỉ xem lượt thi của chính mình)
    public List<ExamAttempt> listAttempts(Long studentId, String mockExamId, Long subjectId, AttemptStatus status) {
        AuthPrincipal actor = AuthContext.require();
        if (!actor.isTeacherOrAdmin()) {
            if (studentId != null && !actor.userId().equals(studentId)) {
                throw new ExamApiException(HttpStatus.FORBIDDEN, "Sinh viên chỉ được xem lượt thi của chính mình.");
            }
            return attemptRepo.findByStudentId(actor.userId()).stream()
                    .filter(a -> mockExamId == null || mockExamId.isBlank() || mockExamId.trim().equals(a.getMockExamId()))
                    .filter(a -> subjectId == null || subjectId.equals(a.getSubjectId()))
                    .filter(a -> status == null || status == a.getStatus())
                    .toList();
        }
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

    // Lấy chi tiết một lượt thi theo id (TEACHER/ADMIN hoặc chính sinh viên sở hữu)
    public ExamAttempt getAttempt(Long id) {
        ExamAttempt attempt = attemptRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy lượt thi id=" + id));
        AuthContext.requireSelfOrTeacherOrAdmin(attempt.getStudentId());
        return attempt;
    }

    // Khởi tạo lượt thi mới (STUDENT chỉ tạo cho chính mình; kiểm tra đề mẫu, lịch thi và tham số điểm)
    public ExamAttempt createAttempt(ExamAttempt payload) {
        AuthPrincipal actor = AuthContext.require();
        if (payload.getMockExamId() == null || payload.getMockExamId().isBlank()
                || payload.getSubjectId() == null || payload.getMode() == null || payload.getTotalQuestions() == null) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "mockExamId, subjectId, mode và totalQuestions là bắt buộc.");
        }
        if (!actor.isTeacherOrAdmin()) {
            if (payload.getStudentId() != null && !actor.userId().equals(payload.getStudentId())) {
                throw new ExamApiException(HttpStatus.FORBIDDEN, "Sinh viên chỉ được tạo lượt thi cho chính mình.");
            }
            payload.setStudentId(actor.userId());
        } else if (payload.getStudentId() == null) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "studentId là bắt buộc.");
        }
        validateAttemptParams(payload.getTotalQuestions(), payload.getTotalCorrect(), payload.getScore(), payload.getDurationSeconds());
        bankService.getMockExam(payload.getMockExamId());
        if (payload.getScheduleId() != null) {
            bankService.getSchedule(payload.getScheduleId());
        }
        payload.setId(null);
        return attemptRepo.save(payload);
    }

    // Cập nhật trạng thái, điểm số, số câu đúng và thời gian nộp bài (TEACHER/ADMIN hoặc chủ lượt thi)
    public ExamAttempt updateAttempt(Long id, ExamAttempt payload) {
        ExamAttempt current = getAttempt(id);
        Integer nextTotalCorrect = payload.getTotalCorrect() != null ? payload.getTotalCorrect() : current.getTotalCorrect();
        BigDecimal nextScore = payload.getScore() != null ? payload.getScore() : current.getScore();
        Integer nextDuration = payload.getDurationSeconds() != null ? payload.getDurationSeconds() : current.getDurationSeconds();
        validateAttemptParams(current.getTotalQuestions(), nextTotalCorrect, nextScore, nextDuration);
        if (payload.getStatus() != null) {
            current.setStatus(payload.getStatus());
        }
        current.setScore(nextScore);
        current.setTotalCorrect(nextTotalCorrect);
        if (payload.getSubmittedAt() != null) {
            current.setSubmittedAt(payload.getSubmittedAt());
        }
        current.setDurationSeconds(nextDuration);
        return attemptRepo.save(current);
    }

    // Xóa lượt thi theo id (chỉ TEACHER/ADMIN)
    public void deleteAttempt(Long id) {
        AuthContext.requireTeacherOrAdmin();
        attemptRepo.delete(getAttempt(id));
    }

    // --- Attempt Answers ---
    // Lấy danh sách câu trả lời (STUDENT chỉ xem được câu trả lời trong lượt thi của chính mình)
    public List<AttemptAnswer> listAnswers(Long attemptId) {
        AuthPrincipal actor = AuthContext.require();
        if (attemptId != null) {
            getAttempt(attemptId);
            return answerRepo.findByAttemptId(attemptId);
        }
        if (!actor.isTeacherOrAdmin()) {
            throw new ExamApiException(HttpStatus.FORBIDDEN, "Sinh viên cần truyền attemptId thuộc lượt thi của mình.");
        }
        return answerRepo.findAll();
    }

    // Lấy chi tiết một câu trả lời theo id (TEACHER/ADMIN hoặc chủ lượt thi)
    public AttemptAnswer getAnswer(Long id) {
        AttemptAnswer answer = answerRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy câu trả lời id=" + id));
        getAttempt(answer.getAttemptId());
        return answer;
    }

    // Lưu câu trả lời của thí sinh cho một câu hỏi trong lượt thi (kiểm tra quyền sở hữu attempt)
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

    // Xóa câu trả lời theo id (chỉ TEACHER/ADMIN)
    public void deleteAnswer(Long id) {
        AuthContext.requireTeacherOrAdmin();
        answerRepo.delete(getAnswer(id));
    }

    // --- Wrong Questions ---
    // Lấy danh sách câu làm sai để ôn tập (STUDENT chỉ xem của chính mình)
    public List<UserWrongQuestion> listWrongQuestions(Long studentId, Long subjectId) {
        Long targetStudentId = resolveScopedStudentId(studentId);
        if (targetStudentId != null && subjectId != null) {
            return wrongRepo.findByStudentIdAndSubjectId(targetStudentId, subjectId);
        }
        if (targetStudentId != null) {
            return wrongRepo.findByStudentId(targetStudentId);
        }
        return wrongRepo.findAll();
    }

    // Lấy chi tiết một bản ghi câu làm sai theo id
    public UserWrongQuestion getWrongQuestion(Long id) {
        UserWrongQuestion wrong = wrongRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy câu làm sai id=" + id));
        AuthContext.requireSelfOrTeacherOrAdmin(wrong.getStudentId());
        return wrong;
    }

    // Thêm câu hỏi vào danh sách câu làm sai của sinh viên
    public UserWrongQuestion createWrongQuestion(UserWrongQuestion payload) {
        Long ownerId = resolveStudentOwnerForWrite(payload.getStudentId());
        if (payload.getSubjectId() == null || payload.getQuestionId() == null || payload.getQuestionId().isBlank()) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "subjectId và questionId là bắt buộc.");
        }
        bankService.getQuestion(payload.getQuestionId());
        payload.setId(null);
        payload.setStudentId(ownerId);
        return wrongRepo.save(payload);
    }

    // Cập nhật số lần làm sai hoặc chuỗi trả lời đúng liên tiếp
    public UserWrongQuestion updateWrongQuestion(Long id, UserWrongQuestion payload) {
        UserWrongQuestion current = getWrongQuestion(id);
        if (payload.getWrongCount() != null) {
            if (payload.getWrongCount() < 0) {
                throw new ExamApiException(HttpStatus.BAD_REQUEST, "wrongCount không được âm.");
            }
            current.setWrongCount(payload.getWrongCount());
        }
        if (payload.getConsecutiveCorrect() != null) {
            if (payload.getConsecutiveCorrect() < 0) {
                throw new ExamApiException(HttpStatus.BAD_REQUEST, "consecutiveCorrect không được âm.");
            }
            current.setConsecutiveCorrect(payload.getConsecutiveCorrect());
        }
        if (payload.getSectionTag() != null) {
            current.setSectionTag(payload.getSectionTag());
        }
        return wrongRepo.save(current);
    }

    // Xóa câu làm sai khỏi danh sách ôn tập (TEACHER/ADMIN hoặc chính sinh viên sở hữu)
    public void deleteWrongQuestion(Long id) {
        wrongRepo.delete(getWrongQuestion(id));
    }

    // --- Bookmarked Questions ---
    // Lấy danh sách câu hỏi đã đánh dấu (STUDENT chỉ xem của chính mình)
    public List<BookmarkedQuestion> listBookmarks(Long studentId, Long subjectId) {
        Long targetStudentId = resolveScopedStudentId(studentId);
        if (targetStudentId != null && subjectId != null) {
            return bookmarkRepo.findByStudentIdAndSubjectId(targetStudentId, subjectId);
        }
        if (targetStudentId != null) {
            return bookmarkRepo.findByStudentId(targetStudentId);
        }
        return bookmarkRepo.findAll();
    }

    // Lấy chi tiết một câu hỏi đã đánh dấu theo id
    public BookmarkedQuestion getBookmark(Long id) {
        BookmarkedQuestion bookmark = bookmarkRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy câu đánh dấu id=" + id));
        AuthContext.requireSelfOrTeacherOrAdmin(bookmark.getStudentId());
        return bookmark;
    }

    // Đánh dấu câu hỏi kèm ghi chú cá nhân cho sinh viên
    public BookmarkedQuestion createBookmark(BookmarkedQuestion payload) {
        Long ownerId = resolveStudentOwnerForWrite(payload.getStudentId());
        if (payload.getSubjectId() == null || payload.getQuestionId() == null || payload.getQuestionId().isBlank()) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "subjectId và questionId là bắt buộc.");
        }
        bankService.getQuestion(payload.getQuestionId());
        payload.setId(null);
        payload.setStudentId(ownerId);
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

    // Bỏ đánh dấu câu hỏi theo id (TEACHER/ADMIN hoặc chính sinh viên sở hữu)
    public void deleteBookmark(Long id) {
        bookmarkRepo.delete(getBookmark(id));
    }

    // --- Exam Sessions ---
    // Lấy danh sách phiên thi đang hoạt động (STUDENT chỉ xem của chính mình)
    public List<ExamSession> listSessions(Long studentId) {
        Long targetStudentId = resolveScopedStudentId(studentId);
        if (targetStudentId != null) {
            return sessionRepo.findByStudentId(targetStudentId);
        }
        return sessionRepo.findAll();
    }

    // Lấy phiên thi đang mở theo attemptId (TEACHER/ADMIN hoặc chính sinh viên sở hữu)
    public ExamSession getSession(Long attemptId) {
        ExamSession session = sessionRepo.findById(attemptId)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy phiên thi attemptId=" + attemptId));
        AuthContext.requireSelfOrTeacherOrAdmin(session.getStudentId());
        return session;
    }

    // Tạo phiên thi tạm lưu đáp án JSON cho một lượt thi đang diễn ra
    public ExamSession createSession(ExamSession payload) {
        Long ownerId = resolveStudentOwnerForWrite(payload.getStudentId());
        if (payload.getAttemptId() == null || payload.getEndTime() == null || payload.getExpiresAt() == null) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "attemptId, endTime và expiresAt là bắt buộc.");
        }
        getAttempt(payload.getAttemptId());
        if (sessionRepo.existsById(payload.getAttemptId())) {
            throw new ExamApiException(HttpStatus.CONFLICT, "Phiên thi đã tồn tại cho attemptId=" + payload.getAttemptId());
        }
        payload.setStudentId(ownerId);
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

    // Xóa phiên thi theo attemptId (TEACHER/ADMIN hoặc chính sinh viên sở hữu)
    public void deleteSession(Long attemptId) {
        sessionRepo.delete(getSession(attemptId));
    }

    // Xác định studentId được phép lọc khi đọc (STUDENT bị giới hạn về chính mình)
    private Long resolveScopedStudentId(Long requestedStudentId) {
        AuthPrincipal actor = AuthContext.require();
        if (!actor.isTeacherOrAdmin()) {
            if (requestedStudentId != null && !actor.userId().equals(requestedStudentId)) {
                throw new ExamApiException(HttpStatus.FORBIDDEN, "Sinh viên chỉ được xem dữ liệu của chính mình.");
            }
            return actor.userId();
        }
        return requestedStudentId;
    }

    // Xác định chủ sở hữu studentId khi ghi dữ liệu (STUDENT không thể ghi thay người khác)
    private Long resolveStudentOwnerForWrite(Long requestedStudentId) {
        AuthPrincipal actor = AuthContext.require();
        if (!actor.isTeacherOrAdmin()) {
            if (requestedStudentId != null && !actor.userId().equals(requestedStudentId)) {
                throw new ExamApiException(HttpStatus.FORBIDDEN, "Sinh viên chỉ được thao tác trên dữ liệu của chính mình.");
            }
            return actor.userId();
        }
        if (requestedStudentId == null) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "studentId là bắt buộc.");
        }
        return requestedStudentId;
    }

    // Kiểm tra hợp lệ điểm số [0, 10], số câu và thời lượng làm bài
    private void validateAttemptParams(Integer totalQuestions, Integer totalCorrect, BigDecimal score, Integer durationSeconds) {
        if (totalQuestions == null || totalQuestions < 1) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "totalQuestions phải lớn hơn hoặc bằng 1.");
        }
        if (totalCorrect != null && (totalCorrect < 0 || totalCorrect > totalQuestions)) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "totalCorrect phải nằm trong khoảng từ 0 đến totalQuestions.");
        }
        if (score != null && (score.compareTo(BigDecimal.ZERO) < 0 || score.compareTo(new BigDecimal("10")) > 0)) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "score phải nằm trong khoảng từ 0 đến 10.");
        }
        if (durationSeconds != null && durationSeconds < 0) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "durationSeconds không được âm.");
        }
    }
}
