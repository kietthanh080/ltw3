package vn.edu.ltw3.exam.config;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

// Bộ xử lý lỗi tập trung cho toàn bộ REST controller của exam-service
@RestControllerAdvice
public class ExamExceptionAdvice {

    // Xử lý lỗi nghiệp vụ thi trắc nghiệm theo mã HTTP tương ứng
    @ExceptionHandler(ExamApiException.class)
    public ResponseEntity<Map<String, Object>> handleExamError(ExamApiException ex) {
        return reply(ex.getStatus(), ex.getMessage());
    }

    // Xử lý lỗi trùng dữ liệu hoặc vi phạm khóa ngoại (409 Conflict)
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> handleConstraint(DataIntegrityViolationException ex) {
        return reply(HttpStatus.CONFLICT, "Dữ liệu thi bị trùng hoặc vi phạm ràng buộc khóa ngoại.");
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
