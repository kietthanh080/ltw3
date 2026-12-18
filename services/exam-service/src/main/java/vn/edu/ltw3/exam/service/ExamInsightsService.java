package vn.edu.ltw3.exam.service;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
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

    // Tạo bản ghi điểm cao nhất mới trên bảng xếp hạng
    public ExamLeaderboard createLeaderboardEntry(ExamLeaderboard payload) {
        if (payload.getMockExamId() == null || payload.getMockExamId().isBlank()
                || payload.getStudentId() == null || payload.getBestScore() == null) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "mockExamId, studentId và bestScore là bắt buộc.");
        }
        bankService.getMockExam(payload.getMockExamId());
        payload.setId(null);
        return leaderboardRepo.save(payload);
    }

    // Cập nhật điểm cao nhất (bestScore) trên bảng xếp hạng
    public ExamLeaderboard updateLeaderboardEntry(Long id, ExamLeaderboard payload) {
        ExamLeaderboard current = getLeaderboardEntry(id);
        if (payload.getBestScore() != null) {
            current.setBestScore(payload.getBestScore());
        }
        return leaderboardRepo.save(current);
    }

    // Xóa bản ghi xếp hạng theo id
    public void deleteLeaderboardEntry(Long id) {
        leaderboardRepo.delete(getLeaderboardEntry(id));
    }

    // --- Topic Stats ---
    // Lấy thống kê kết quả theo chuyên đề của sinh viên
    public List<UserTopicStat> listTopicStats(Long studentId, Long subjectId) {
        if (studentId != null && subjectId != null) {
            return topicStatRepo.findByStudentIdAndSubjectId(studentId, subjectId);
        }
        if (studentId != null) {
            return topicStatRepo.findByStudentId(studentId);
        }
        return topicStatRepo.findAll();
    }

    // Lấy chi tiết một thống kê chuyên đề theo id
    public UserTopicStat getTopicStat(Long id) {
        return topicStatRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy thống kê chuyên đề id=" + id));
    }

    // Tạo bản ghi thống kê chuyên đề mới
    public UserTopicStat createTopicStat(UserTopicStat payload) {
        if (payload.getStudentId() == null || payload.getSubjectId() == null
                || payload.getSectionTag() == null || payload.getSectionTag().isBlank()) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "studentId, subjectId và sectionTag là bắt buộc.");
        }
        payload.setId(null);
        return topicStatRepo.save(payload);
    }

    // Cập nhật số câu đã làm, số câu đúng và tỷ lệ chính xác
    public UserTopicStat updateTopicStat(Long id, UserTopicStat payload) {
        UserTopicStat current = getTopicStat(id);
        if (payload.getTotalAttempted() != null) {
            current.setTotalAttempted(payload.getTotalAttempted());
        }
        if (payload.getTotalCorrect() != null) {
            current.setTotalCorrect(payload.getTotalCorrect());
        }
        if (payload.getAccuracyRate() != null) {
            current.setAccuracyRate(payload.getAccuracyRate());
        }
        return topicStatRepo.save(current);
    }

    // Xóa bản ghi thống kê chuyên đề theo id
    public void deleteTopicStat(Long id) {
        topicStatRepo.delete(getTopicStat(id));
    }

    // --- Notifications ---
    // Lấy danh sách thông báo (lọc theo userId và trạng thái đã đọc, mới nhất trước)
    public List<Notification> listNotifications(Long userId, Boolean isRead) {
        if (userId != null && isRead != null) {
            return notificationRepo.findByUserIdAndIsReadOrderByCreatedAtDesc(userId, isRead);
        }
        if (userId != null) {
            return notificationRepo.findByUserIdOrderByCreatedAtDesc(userId);
        }
        return notificationRepo.findAll();
    }

    // Lấy chi tiết một thông báo theo id
    public Notification getNotification(Long id) {
        return notificationRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy thông báo id=" + id));
    }

    // Tạo thông báo mới gửi tới người dùng
    public Notification createNotification(Notification payload) {
        if (payload.getUserId() == null || payload.getTitle() == null || payload.getTitle().isBlank()
                || payload.getMessage() == null || payload.getMessage().isBlank()) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "userId, title và message là bắt buộc.");
        }
        payload.setId(null);
        return notificationRepo.save(payload);
    }

    // Cập nhật nội dung hoặc trạng thái thông báo
    public Notification updateNotification(Long id, Notification payload) {
        Notification current = getNotification(id);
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

    // Đánh dấu nhanh một thông báo là đã đọc (isRead = true)
    public Notification markNotificationRead(Long id) {
        Notification current = getNotification(id);
        current.setIsRead(true);
        return notificationRepo.save(current);
    }

    // Xóa thông báo theo id
    public void deleteNotification(Long id) {
        notificationRepo.delete(getNotification(id));
    }
}
