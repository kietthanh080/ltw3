package vn.edu.ltw3.exam.controller;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import vn.edu.ltw3.exam.config.ExamApiException;
import vn.edu.ltw3.exam.dto.BulkNotificationRequest;
import vn.edu.ltw3.exam.dto.MockExamSummaryResponse;
import vn.edu.ltw3.exam.entity.MockExam;
import vn.edu.ltw3.exam.entity.Notification;
import vn.edu.ltw3.exam.entity.NotificationType;
import vn.edu.ltw3.exam.repository.MockExamRepository;
import vn.edu.ltw3.exam.repository.NotificationRepository;

// REST Controller nội bộ (/internal/exams) cho phép classroom-learning-service xác thực đề mẫu và đẩy thông báo hàng loạt
@RestController
@RequestMapping("/internal/exams")
public class InternalExamController {

    private static final String INTERNAL_KEY_HEADER = "X-Internal-Service-Key";

    private final MockExamRepository mockExamRepo;
    private final NotificationRepository notificationRepo;
    private final String internalApiKey;

    public InternalExamController(
            MockExamRepository mockExamRepo,
            NotificationRepository notificationRepo,
            @Value("${app.internal.api-key}") String internalApiKey
    ) {
        this.mockExamRepo = mockExamRepo;
        this.notificationRepo = notificationRepo;
        this.internalApiKey = internalApiKey;
    }

    // GET /internal/exams/mock-exams/{id} — Kiểm tra và trả về tóm tắt đề thi mẫu theo UUID
    @GetMapping("/mock-exams/{id}")
    public MockExamSummaryResponse getMockExamSummary(
            @PathVariable String id,
            @RequestHeader(value = INTERNAL_KEY_HEADER, required = false) String headerKey
    ) {
        verifyInternalKey(headerKey);
        MockExam exam = mockExamRepo.findById(id)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đề thi mẫu id=" + id));
        return new MockExamSummaryResponse(
                exam.getId(),
                exam.getTitle(),
                exam.getSubjectId(),
                exam.getExamType() != null ? exam.getExamType().name() : null,
                exam.getDurationMinutes(),
                exam.getTotalQuestions()
        );
    }

    // POST /internal/exams/notifications/bulk — Tạo thông báo hàng loạt cho danh sách userId
    @PostMapping("/notifications/bulk")
    public Map<String, Integer> createBulkNotifications(
            @RequestBody BulkNotificationRequest req,
            @RequestHeader(value = INTERNAL_KEY_HEADER, required = false) String headerKey
    ) {
        verifyInternalKey(headerKey);
        if (req == null || req.userIds() == null || req.userIds().isEmpty()) {
            return Map.of("createdCount", 0);
        }
        if (req.title() == null || req.title().isBlank() || req.message() == null || req.message().isBlank()) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "title và message là bắt buộc.");
        }
        NotificationType type = req.type() != null ? req.type() : NotificationType.ASSIGNMENT;
        LinkedHashSet<Long> uniqueUserIds = new LinkedHashSet<>();
        req.userIds().stream().filter(Objects::nonNull).forEach(uniqueUserIds::add);

        List<Notification> toSave = new ArrayList<>();
        for (Long userId : uniqueUserIds) {
            Notification notification = new Notification();
            notification.setUserId(userId);
            notification.setTitle(req.title().trim());
            notification.setMessage(req.message().trim());
            notification.setType(type);
            notification.setReferenceId(req.referenceId());
            notification.setIsRead(false);
            toSave.add(notification);
        }
        List<Notification> saved = notificationRepo.saveAll(toSave);
        return Map.of("createdCount", saved.size());
    }

    // Xác thực khóa nội bộ giữa các microservice qua header X-Internal-Service-Key
    private void verifyInternalKey(String headerKey) {
        if (headerKey == null || !internalApiKey.equals(headerKey)) {
            throw new ExamApiException(HttpStatus.FORBIDDEN, "Internal service key không hợp lệ.");
        }
    }
}
