package vn.edu.ltw3.exam.dto;

import java.util.List;
import vn.edu.ltw3.exam.entity.NotificationType;

// Payload gửi thông báo hàng loạt từ các microservice nội bộ (ví dụ: khi giao bài tập lớp)
public record BulkNotificationRequest(
        List<Long> userIds,
        String title,
        String message,
        NotificationType type,
        String referenceId
) {}
