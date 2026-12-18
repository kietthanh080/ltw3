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

// Dịch vụ CRUD cho Bảng xếp hạng (exam_leaderboard), Thống kê chuyên đề (user_topic_stats) và Thông báo (notifications)
@Service
public class ExamInsightsService {

    private final QuestionBankService bankService;
    private final ExamLeaderboardRepository leaderboardRepo;
    private final UserTopicStatRepository topicStatRepo;
    private final NotificationRepository notificationRepo;

    public ExamInsightsService(
            QuestionBankService bankService,
            ExamLeaderboardRepository leaderboardRepo,
            UserTopicStatRepository topicStatRepo,
            NotificationRepository notificationRepo
    ) {
        this.bankService = bankService;
        this.leaderboardRepo = leaderboardRepo;
        this.topicStatRepo = topicStatRepo;
        this.notificationRepo = notificationRepo;
    }

    // --- Leaderboard ---
    // Lấy bảng xếp hạng (sắp xếp giảm dần theo điểm cao nhất nếu lọc theo mockExamId)
    public List<ExamLeaderboard> listLeaderboard(String mockExamId, Long studentId) {
        if (mockExamId != null && !mockExamId.isBlank()) {
            return leaderboardRepo.findByMockExamIdOrderByBestScoreDesc(mockExamId.trim());
        }
        if (studentId != null) {
            return leaderboardRepo.findByStudentId(studentId);
        }
        return leaderboardRepo.findAll();
    }

    // Lấy chi tiết một dòng xếp hạng theo id
    public ExamLeaderboard getLeaderboardEntry(Long id) {
        return leaderboardRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy mục xếp hạng id=" + id));
    }

    // Tạo bản ghi điểm cao nhất mới trên bảng xếp hạng (chỉ TEACHER/ADMIN)
    public ExamLeaderboard createLeaderboardEntry(ExamLeaderboard payload) {
        AuthContext.requireTeacherOrAdmin();
        if (payload.getMockExamId() == null || payload.getMockExamId().isBlank()
                || payload.getStudentId() == null || payload.getBestScore() == null) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "mockExamId, studentId và bestScore là bắt buộc.");
        }
        validateScore(payload.getBestScore());
        bankService.getMockExam(payload.getMockExamId());
        payload.setId(null);
        return leaderboardRepo.save(payload);
    }

    // Cập nhật điểm cao nhất (bestScore) trên bảng xếp hạng (chỉ TEACHER/ADMIN)
    public ExamLeaderboard updateLeaderboardEntry(Long id, ExamLeaderboard payload) {
        AuthContext.requireTeacherOrAdmin();
        ExamLeaderboard current = getLeaderboardEntry(id);
        if (payload.getBestScore() != null) {
            validateScore(payload.getBestScore());
            current.setBestScore(payload.getBestScore());
        }
        return leaderboardRepo.save(current);
    }

    // Xóa bản ghi xếp hạng theo id (chỉ TEACHER/ADMIN)
    public void deleteLeaderboardEntry(Long id) {
        AuthContext.requireTeacherOrAdmin();
        leaderboardRepo.delete(getLeaderboardEntry(id));
    }

    // --- Topic Stats ---
    // Lấy thống kê kết quả theo chuyên đề (STUDENT chỉ xem của chính mình)
    public List<UserTopicStat> listTopicStats(Long studentId, Long subjectId) {
        AuthPrincipal actor = AuthContext.require();
        Long targetStudentId = studentId;
        if (!actor.isTeacherOrAdmin()) {
            if (studentId != null && !actor.userId().equals(studentId)) {
                throw new ExamApiException(HttpStatus.FORBIDDEN, "Sinh viên chỉ được xem thống kê của chính mình.");
            }
            targetStudentId = actor.userId();
        }
        if (targetStudentId != null && subjectId != null) {
            return topicStatRepo.findByStudentIdAndSubjectId(targetStudentId, subjectId);
        }
        if (targetStudentId != null) {
            return topicStatRepo.findByStudentId(targetStudentId);
        }
        return topicStatRepo.findAll();
    }

    // Lấy chi tiết một thống kê chuyên đề theo id (TEACHER/ADMIN hoặc chính sinh viên sở hữu)
    public UserTopicStat getTopicStat(Long id) {
        UserTopicStat stat = topicStatRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy thống kê chuyên đề id=" + id));
        AuthContext.requireSelfOrTeacherOrAdmin(stat.getStudentId());
        return stat;
    }

    // Tạo bản ghi thống kê chuyên đề mới (chỉ TEACHER/ADMIN)
    public UserTopicStat createTopicStat(UserTopicStat payload) {
        AuthContext.requireTeacherOrAdmin();
        if (payload.getStudentId() == null || payload.getSubjectId() == null
                || payload.getSectionTag() == null || payload.getSectionTag().isBlank()) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "studentId, subjectId và sectionTag là bắt buộc.");
        }
        validateTopicStatValues(payload.getTotalAttempted(), payload.getTotalCorrect(), payload.getAccuracyRate());
        payload.setId(null);
        return topicStatRepo.save(payload);
    }

    // Cập nhật số câu đã làm, số câu đúng và tỷ lệ chính xác (chỉ TEACHER/ADMIN)
    public UserTopicStat updateTopicStat(Long id, UserTopicStat payload) {
        AuthContext.requireTeacherOrAdmin();
        UserTopicStat current = topicStatRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy thống kê chuyên đề id=" + id));
        Integer nextAttempted = payload.getTotalAttempted() != null ? payload.getTotalAttempted() : current.getTotalAttempted();
        Integer nextCorrect = payload.getTotalCorrect() != null ? payload.getTotalCorrect() : current.getTotalCorrect();
        BigDecimal nextAccuracy = payload.getAccuracyRate() != null ? payload.getAccuracyRate() : current.getAccuracyRate();
        validateTopicStatValues(nextAttempted, nextCorrect, nextAccuracy);
        current.setTotalAttempted(nextAttempted);
        current.setTotalCorrect(nextCorrect);
        current.setAccuracyRate(nextAccuracy);
        return topicStatRepo.save(current);
    }

    // Xóa bản ghi thống kê chuyên đề theo id (chỉ TEACHER/ADMIN)
    public void deleteTopicStat(Long id) {
        AuthContext.requireTeacherOrAdmin();
        UserTopicStat stat = topicStatRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy thống kê chuyên đề id=" + id));
        topicStatRepo.delete(stat);
    }

    // --- Notifications ---
    // Lấy danh sách thông báo (ADMIN xem mọi user; người dùng thường chỉ xem thông báo của chính mình)
    public List<Notification> listNotifications(Long userId, Boolean isRead) {
        AuthPrincipal actor = AuthContext.require();
        Long targetUserId = userId;
        if (!actor.isAdmin()) {
            if (userId != null && !actor.userId().equals(userId)) {
                throw new ExamApiException(HttpStatus.FORBIDDEN, "Bạn chỉ được xem thông báo của chính mình.");
            }
            targetUserId = actor.userId();
        }
        if (targetUserId != null && isRead != null) {
            return notificationRepo.findByUserIdAndIsReadOrderByCreatedAtDesc(targetUserId, isRead);
        }
        if (targetUserId != null) {
            return notificationRepo.findByUserIdOrderByCreatedAtDesc(targetUserId);
        }
        return notificationRepo.findAll();
    }

    // Lấy chi tiết một thông báo theo id (ADMIN hoặc người nhận thông báo)
    public Notification getNotification(Long id) {
        Notification notification = notificationRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy thông báo id=" + id));
        AuthPrincipal actor = AuthContext.require();
        if (!actor.isAdmin() && !actor.userId().equals(notification.getUserId())) {
            throw new ExamApiException(HttpStatus.FORBIDDEN, "Bạn không có quyền xem thông báo của người dùng khác.");
        }
        return notification;
    }

    // Tạo thông báo mới gửi tới người dùng (chỉ TEACHER/ADMIN)
    public Notification createNotification(Notification payload) {
        AuthContext.requireTeacherOrAdmin();
        if (payload.getUserId() == null || payload.getTitle() == null || payload.getTitle().isBlank()
                || payload.getMessage() == null || payload.getMessage().isBlank()) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "userId, title và message là bắt buộc.");
        }
        payload.setId(null);
        return notificationRepo.save(payload);
    }

    // Cập nhật nội dung hoặc trạng thái thông báo (chỉ TEACHER/ADMIN)
    public Notification updateNotification(Long id, Notification payload) {
        AuthContext.requireTeacherOrAdmin();
        Notification current = notificationRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy thông báo id=" + id));
        if (payload.getTitle() != null && !payload.getTitle().isBlank()) {
            current.setTitle(payload.getTitle().trim());
        }
        if (payload.getMessage() != null && !payload.getMessage().isBlank()) {
            current.setMessage(payload.getMessage());
        }
        if (payload.getType() != null) {
            current.setType(payload.getType());
        }
        if (payload.getReferenceId() != null) {
            current.setReferenceId(payload.getReferenceId());
        }
        if (payload.getIsRead() != null) {
            current.setIsRead(payload.getIsRead());
        }
        return notificationRepo.save(current);
    }

    // Đánh dấu nhanh một thông báo là đã đọc (ADMIN hoặc chính người nhận thông báo)
    public Notification markNotificationRead(Long id) {
        Notification current = getNotification(id);
        current.setIsRead(true);
        return notificationRepo.save(current);
    }

    // Xóa thông báo theo id (chỉ TEACHER/ADMIN)
    public void deleteNotification(Long id) {
        AuthContext.requireTeacherOrAdmin();
        Notification current = notificationRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy thông báo id=" + id));
        notificationRepo.delete(current);
    }

    // Kiểm tra điểm số nằm trong khoảng [0, 10]
    private void validateScore(BigDecimal score) {
        if (score.compareTo(BigDecimal.ZERO) < 0 || score.compareTo(new BigDecimal("10")) > 0) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "bestScore phải nằm trong khoảng từ 0 đến 10.");
        }
    }

    // Kiểm tra chỉ số thống kê chuyên đề hợp lệ
    private void validateTopicStatValues(Integer totalAttempted, Integer totalCorrect, BigDecimal accuracyRate) {
        if (totalAttempted != null && totalAttempted < 0) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "totalAttempted không được âm.");
        }
        if (totalCorrect != null && totalCorrect < 0) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "totalCorrect không được âm.");
        }
        if (totalAttempted != null && totalCorrect != null && totalCorrect > totalAttempted) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "totalCorrect không thể lớn hơn totalAttempted.");
        }
        if (accuracyRate != null && (accuracyRate.compareTo(BigDecimal.ZERO) < 0 || accuracyRate.compareTo(new BigDecimal("100")) > 0)) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "accuracyRate phải nằm trong khoảng từ 0 đến 100.");
        }
    }
}
