package vn.edu.ltw3.learning.config;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

// Bộ xử lý lỗi tập trung cho toàn bộ API của classroom-learning-service
@RestControllerAdvice
public class LearningExceptionAdvice {

    // Xử lý lỗi nghiệp vụ học tập theo mã HTTP tương ứng
    @ExceptionHandler(LearningApiException.class)
    public ResponseEntity<Map<String, Object>> handleLearningError(LearningApiException ex) {
        return reply(ex.getStatus(), ex.getMessage());
    }

    // Xử lý lỗi trùng mã hoặc vi phạm ràng buộc khóa ngoại (409 Conflict)
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> handleConstraint(DataIntegrityViolationException ex) {
        return reply(HttpStatus.CONFLICT, "Dữ liệu học tập bị trùng hoặc vi phạm ràng buộc.");
    }

    // Xử lý lỗi tham số đầu vào không hợp lệ (400 Bad Request)
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleBadInput(IllegalArgumentException ex) {
        return reply(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    // Tạo JSON phản hồi lỗi chuẩn {timestamp, status, error, message}
    private ResponseEntity<Map<String, Object>> reply(HttpStatus status, String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", LocalDateTime.now().toString());
        body.put("status", status.value());
        body.put("error", status.getReasonPhrase());
        body.put("message", message);
        return ResponseEntity.status(status).body(body);
    }
}
