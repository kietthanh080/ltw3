package vn.edu.ltw3.exam.controller;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.ltw3.exam.entity.*;
import vn.edu.ltw3.exam.service.ExamInsightsService;

// REST Controller CRUD cho Bảng xếp hạng, Thống kê chuyên đề và Thông báo (/api/leaderboard, /topic-stats, /notifications)
@RestController
@RequestMapping("/api")
public class ExamInsightsController {

    private final ExamInsightsService insights;

    public ExamInsightsController(ExamInsightsService insights) {
        this.insights = insights;
    }

    // --- Bảng xếp hạng (/api/leaderboard) ---
    // GET /api/leaderboard — Lấy bảng xếp hạng (lọc ?mockExamId= sắp xếp giảm dần hoặc ?studentId=)
    @GetMapping("/leaderboard")
    public List<ExamLeaderboard> listLeaderboard(
            @RequestParam(required = false) String mockExamId,
            @RequestParam(required = false) Long studentId
    ) {
        return insights.listLeaderboard(mockExamId, studentId);
    }

    // GET /api/leaderboard/{id} — Lấy chi tiết một dòng xếp hạng
    @GetMapping("/leaderboard/{id}")
    public ExamLeaderboard getLeaderboardEntry(@PathVariable Long id) {
        return insights.getLeaderboardEntry(id);
    }

    // POST /api/leaderboard — Thêm bản ghi xếp hạng
    @PostMapping("/leaderboard")
    public ResponseEntity<ExamLeaderboard> createLeaderboardEntry(@RequestBody ExamLeaderboard body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(insights.createLeaderboardEntry(body));
    }

    // PUT /api/leaderboard/{id} — Cập nhật điểm cao nhất
    @PutMapping("/leaderboard/{id}")
    public ExamLeaderboard updateLeaderboardEntry(@PathVariable Long id, @RequestBody ExamLeaderboard body) {
        return insights.updateLeaderboardEntry(id, body);
    }

    // DELETE /api/leaderboard/{id} — Xóa bản ghi xếp hạng
    @DeleteMapping("/leaderboard/{id}")
    public ResponseEntity<Void> deleteLeaderboardEntry(@PathVariable Long id) {
        insights.deleteLeaderboardEntry(id);
        return ResponseEntity.noContent().build();
    }

    // --- Thống kê chuyên đề (/api/topic-stats) ---
    // GET /api/topic-stats — Lấy thống kê theo chuyên đề (lọc ?studentId=, ?subjectId=)
    @GetMapping("/topic-stats")
    public List<UserTopicStat> listTopicStats(
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) Long subjectId
    ) {
        return insights.listTopicStats(studentId, subjectId);
    }

    // GET /api/topic-stats/{id} — Lấy chi tiết thống kê chuyên đề
    @GetMapping("/topic-stats/{id}")
    public UserTopicStat getTopicStat(@PathVariable Long id) {
        return insights.getTopicStat(id);
    }

    // POST /api/topic-stats — Tạo bản ghi thống kê chuyên đề
    @PostMapping("/topic-stats")
    public ResponseEntity<UserTopicStat> createTopicStat(@RequestBody UserTopicStat body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(insights.createTopicStat(body));
    }

    // PUT /api/topic-stats/{id} — Cập nhật số liệu thống kê chuyên đề
    @PutMapping("/topic-stats/{id}")
    public UserTopicStat updateTopicStat(@PathVariable Long id, @RequestBody UserTopicStat body) {
        return insights.updateTopicStat(id, body);
    }

    // DELETE /api/topic-stats/{id} — Xóa thống kê chuyên đề
    @DeleteMapping("/topic-stats/{id}")
    public ResponseEntity<Void> deleteTopicStat(@PathVariable Long id) {
        insights.deleteTopicStat(id);
        return ResponseEntity.noContent().build();
    }

    // --- Thông báo (/api/notifications) ---
    // GET /api/notifications — Lấy danh sách thông báo (lọc ?userId=, ?isRead=)
    @GetMapping("/notifications")
    public List<Notification> listNotifications(
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) Boolean isRead
    ) {
        return insights.listNotifications(userId, isRead);
    }

    // GET /api/notifications/{id} — Lấy chi tiết thông báo
    @GetMapping("/notifications/{id}")
    public Notification getNotification(@PathVariable Long id) {
        return insights.getNotification(id);
    }

    // POST /api/notifications — Tạo thông báo mới
    @PostMapping("/notifications")
    public ResponseEntity<Notification> createNotification(@RequestBody Notification body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(insights.createNotification(body));
    }

    // PUT /api/notifications/{id} — Cập nhật thông báo
    @PutMapping("/notifications/{id}")
    public Notification updateNotification(@PathVariable Long id, @RequestBody Notification body) {
        return insights.updateNotification(id, body);
    }

    // PATCH /api/notifications/{id}/read — Đánh dấu thông báo đã đọc
    @PatchMapping("/notifications/{id}/read")
    public Notification markNotificationRead(@PathVariable Long id) {
        return insights.markNotificationRead(id);
    }

    // DELETE /api/notifications/{id} — Xóa thông báo
    @DeleteMapping("/notifications/{id}")
    public ResponseEntity<Void> deleteNotification(@PathVariable Long id) {
        insights.deleteNotification(id);
        return ResponseEntity.noContent().build();
    }
}
