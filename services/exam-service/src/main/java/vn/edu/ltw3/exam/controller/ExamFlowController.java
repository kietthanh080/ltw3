package vn.edu.ltw3.exam.controller;

import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.ltw3.exam.dto.ExamResultResponse;
import vn.edu.ltw3.exam.dto.ReviewWrongRequest;
import vn.edu.ltw3.exam.dto.SaveExamSessionRequest;
import vn.edu.ltw3.exam.dto.StartExamRequest;
import vn.edu.ltw3.exam.dto.StartExamResponse;
import vn.edu.ltw3.exam.dto.SubmitExamRequest;
import vn.edu.ltw3.exam.entity.ExamSession;
import vn.edu.ltw3.exam.entity.MockExam;
import vn.edu.ltw3.exam.service.ExamFlowService;

// REST Controller cho các luồng thi trắc nghiệm tự động: start -> save -> submit -> result, ôn câu sai và đọc hết thông báo
@RestController
@RequestMapping("/api")
public class ExamFlowController {

    private final ExamFlowService flowService;

    public ExamFlowController(ExamFlowService flowService) {
        this.flowService = flowService;
    }

    // POST /api/exam-attempts/start — Bắt đầu hoặc tiếp tục lượt thi (ẩn đáp án đúng trong câu hỏi trả về)
    @PostMapping("/exam-attempts/start")
    public ResponseEntity<StartExamResponse> startExam(@RequestBody StartExamRequest body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(flowService.startExam(body));
    }

    // PUT /api/exam-sessions/{attemptId}/save — Lưu nháp đáp án tự động trong phiên thi
    @PutMapping("/exam-sessions/{attemptId}/save")
    public ExamSession saveSession(
            @PathVariable Long attemptId,
            @RequestBody SaveExamSessionRequest body
    ) {
        return flowService.saveSessionAnswers(attemptId, body);
    }

    // POST /api/exam-attempts/{id}/submit — Nộp bài, tự chấm điểm và cập nhật câu sai, xếp hạng, thống kê, thông báo
    @PostMapping("/exam-attempts/{id}/submit")
    public ExamResultResponse submitExam(
            @PathVariable Long id,
            @RequestBody(required = false) SubmitExamRequest body
    ) {
        return flowService.submitExam(id, body);
    }

    // GET /api/exam-attempts/{id}/result — Xem kết quả chi tiết kèm đáp án đúng và lời giải sau khi nộp bài
    @GetMapping("/exam-attempts/{id}/result")
    public ExamResultResponse getResult(@PathVariable Long id) {
        return flowService.getAttemptResult(id);
    }

    // POST /api/mock-exams/review-wrong — Sinh đề luyện tập nhanh từ các câu hay làm sai của sinh viên
    @PostMapping("/mock-exams/review-wrong")
    public ResponseEntity<MockExam> createReviewWrongExam(@RequestBody ReviewWrongRequest body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(flowService.createReviewWrongExam(body));
    }

    // PATCH /api/notifications/read-all — Đánh dấu đã đọc toàn bộ thông báo của người dùng hiện tại
    @PatchMapping("/notifications/read-all")
    public Map<String, Object> markAllNotificationsRead() {
        int updated = flowService.markAllNotificationsRead();
        return Map.of(
                "message", "Đã đánh dấu đọc toàn bộ thông báo.",
                "updatedCount", updated
        );
    }
}
