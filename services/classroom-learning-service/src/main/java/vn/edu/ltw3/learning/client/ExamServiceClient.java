package vn.edu.ltw3.learning.client;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import vn.edu.ltw3.learning.config.LearningApiException;
import vn.edu.ltw3.learning.dto.MockExamSummaryDto;
import vn.edu.ltw3.learning.entity.ClassroomAssignment;

// Client gọi nội bộ sang exam-service (8083) bằng Spring RestClient để xác thực đề thi mẫu và gửi thông báo bài tập
@Component
public class ExamServiceClient {

    private static final Logger log = LoggerFactory.getLogger(ExamServiceClient.class);

    private final RestClient examRestClient;

    public ExamServiceClient(@Qualifier("examRestClient") RestClient examRestClient) {
        this.examRestClient = examRestClient;
    }

    // Kiểm tra mockExamId có tồn tại thực tế bên exam-service trước khi lưu bài tập lớp
    public MockExamSummaryDto verifyMockExamExists(String mockExamId) {
        try {
            MockExamSummaryDto exam = examRestClient.get()
                    .uri("/internal/exams/mock-exams/{id}", mockExamId)
                    .retrieve()
                    .body(MockExamSummaryDto.class);
            if (exam == null) {
                throw new LearningApiException(
                        HttpStatus.BAD_REQUEST,
                        "Không tìm thấy đề thi mẫu (mockExamId=" + mockExamId + ") bên exam-service."
                );
            }
            return exam;
        } catch (HttpClientErrorException.NotFound ex) {
            throw new LearningApiException(
                    HttpStatus.BAD_REQUEST,
                    "Không tìm thấy đề thi mẫu (mockExamId=" + mockExamId + ") bên exam-service."
            );
        } catch (RestClientException ex) {
            throw new LearningApiException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Không thể kết nối tới exam-service để xác thực đề thi mẫu."
            );
        }
    }

    // Gửi thông báo ASSIGNMENT hàng loạt cho các sinh viên đã duyệt trong lớp (best-effort)
    public int sendAssignmentNotifications(
            List<Long> userIds,
            ClassroomAssignment assignment,
            String classroomName,
            String mockExamTitle
    ) {
        if (userIds == null || userIds.isEmpty()) {
            return 0;
        }
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("userIds", userIds);
        payload.put("title", "Bài tập mới: " + assignment.getTitle());
        payload.put("message", "Lớp " + classroomName + " vừa giao bài tập \"" + assignment.getTitle()
                + "\" (đề: " + mockExamTitle + ").");
        payload.put("type", "ASSIGNMENT");
        payload.put("referenceId", String.valueOf(assignment.getId()));
        try {
            Map<?, ?> response = examRestClient.post()
                    .uri("/internal/exams/notifications/bulk")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(Map.class);
            if (response != null && response.get("createdCount") instanceof Number num) {
                return num.intValue();
            }
            return 0;
        } catch (RestClientException ex) {
            log.warn("Không thể gửi thông báo ASSIGNMENT cho assignmentId={}: {}", assignment.getId(), ex.getMessage());
            return 0;
        }
    }
}
