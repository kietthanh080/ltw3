package vn.edu.ltw3.exam.controller;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.ltw3.exam.entity.*;
import vn.edu.ltw3.exam.service.ExamExecutionService;

// REST Controller CRUD cho Lượt thi, Câu trả lời, Câu làm sai, Đánh dấu và Phiên thi (/api/exam-attempts, /attempt-answers, /wrong-questions, /bookmarks, /exam-sessions)
@RestController
@RequestMapping("/api")
public class ExamExecutionController {

    private final ExamExecutionService execution;

    public ExamExecutionController(ExamExecutionService execution) {
        this.execution = execution;
    }

    // --- Lượt thi (/api/exam-attempts) ---
    // GET /api/exam-attempts — Lấy danh sách lượt thi (lọc ?studentId=, ?mockExamId=, ?subjectId=, ?status=)
    @GetMapping("/exam-attempts")
    public List<ExamAttempt> listAttempts(
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) String mockExamId,
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) AttemptStatus status
    ) {
        return execution.listAttempts(studentId, mockExamId, subjectId, status);
    }

    // GET /api/exam-attempts/{id} — Lấy chi tiết lượt thi
    @GetMapping("/exam-attempts/{id}")
    public ExamAttempt getAttempt(@PathVariable Long id) {
        return execution.getAttempt(id);
    }

    // POST /api/exam-attempts — Tạo lượt thi mới
    @PostMapping("/exam-attempts")
    public ResponseEntity<ExamAttempt> createAttempt(@RequestBody ExamAttempt body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(execution.createAttempt(body));
    }

    // PUT /api/exam-attempts/{id} — Cập nhật điểm và trạng thái lượt thi
    @PutMapping("/exam-attempts/{id}")
    public ExamAttempt updateAttempt(@PathVariable Long id, @RequestBody ExamAttempt body) {
        return execution.updateAttempt(id, body);
    }

    // DELETE /api/exam-attempts/{id} — Xóa lượt thi
    @DeleteMapping("/exam-attempts/{id}")
    public ResponseEntity<Void> deleteAttempt(@PathVariable Long id) {
        execution.deleteAttempt(id);
        return ResponseEntity.noContent().build();
    }

    // --- Câu trả lời (/api/attempt-answers) ---
    // GET /api/attempt-answers — Lấy danh sách câu trả lời (lọc ?attemptId=)
    @GetMapping("/attempt-answers")
    public List<AttemptAnswer> listAnswers(@RequestParam(required = false) Long attemptId) {
        return execution.listAnswers(attemptId);
    }

    // GET /api/attempt-answers/{id} — Lấy chi tiết một câu trả lời
    @GetMapping("/attempt-answers/{id}")
    public AttemptAnswer getAnswer(@PathVariable Long id) {
        return execution.getAnswer(id);
    }

    // POST /api/attempt-answers — Lưu câu trả lời của thí sinh
    @PostMapping("/attempt-answers")
    public ResponseEntity<AttemptAnswer> createAnswer(@RequestBody AttemptAnswer body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(execution.createAnswer(body));
    }

    // PUT /api/attempt-answers/{id} — Cập nhật đáp án hoặc trạng thái gắn cờ
    @PutMapping("/attempt-answers/{id}")
    public AttemptAnswer updateAnswer(@PathVariable Long id, @RequestBody AttemptAnswer body) {
        return execution.updateAnswer(id, body);
    }

    // DELETE /api/attempt-answers/{id} — Xóa câu trả lời
    @DeleteMapping("/attempt-answers/{id}")
    public ResponseEntity<Void> deleteAnswer(@PathVariable Long id) {
        execution.deleteAnswer(id);
        return ResponseEntity.noContent().build();
    }

    // --- Câu làm sai (/api/wrong-questions) ---
    // GET /api/wrong-questions — Lấy danh sách câu làm sai (lọc ?studentId=, ?subjectId=)
    @GetMapping("/wrong-questions")
    public List<UserWrongQuestion> listWrongQuestions(
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) Long subjectId
    ) {
        return execution.listWrongQuestions(studentId, subjectId);
    }

    // GET /api/wrong-questions/{id} — Lấy chi tiết câu làm sai
    @GetMapping("/wrong-questions/{id}")
    public UserWrongQuestion getWrongQuestion(@PathVariable Long id) {
        return execution.getWrongQuestion(id);
    }

    // POST /api/wrong-questions — Thêm câu làm sai
    @PostMapping("/wrong-questions")
    public ResponseEntity<UserWrongQuestion> createWrongQuestion(@RequestBody UserWrongQuestion body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(execution.createWrongQuestion(body));
    }

    // PUT /api/wrong-questions/{id} — Cập nhật số lần sai hoặc chuỗi đúng liên tiếp
    @PutMapping("/wrong-questions/{id}")
    public UserWrongQuestion updateWrongQuestion(@PathVariable Long id, @RequestBody UserWrongQuestion body) {
        return execution.updateWrongQuestion(id, body);
    }

    // DELETE /api/wrong-questions/{id} — Xóa câu làm sai
    @DeleteMapping("/wrong-questions/{id}")
    public ResponseEntity<Void> deleteWrongQuestion(@PathVariable Long id) {
        execution.deleteWrongQuestion(id);
        return ResponseEntity.noContent().build();
    }

    // --- Đánh dấu câu hỏi (/api/bookmarks) ---
    // GET /api/bookmarks — Lấy danh sách câu đã đánh dấu (lọc ?studentId=, ?subjectId=)
    @GetMapping("/bookmarks")
    public List<BookmarkedQuestion> listBookmarks(
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) Long subjectId
    ) {
        return execution.listBookmarks(studentId, subjectId);
    }

    // GET /api/bookmarks/{id} — Lấy chi tiết câu đã đánh dấu
    @GetMapping("/bookmarks/{id}")
    public BookmarkedQuestion getBookmark(@PathVariable Long id) {
        return execution.getBookmark(id);
    }

    // POST /api/bookmarks — Đánh dấu câu hỏi mới
    @PostMapping("/bookmarks")
    public ResponseEntity<BookmarkedQuestion> createBookmark(@RequestBody BookmarkedQuestion body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(execution.createBookmark(body));
    }

    // PUT /api/bookmarks/{id} — Cập nhật ghi chú cá nhân
    @PutMapping("/bookmarks/{id}")
    public BookmarkedQuestion updateBookmark(@PathVariable Long id, @RequestBody BookmarkedQuestion body) {
        return execution.updateBookmark(id, body);
    }

    // DELETE /api/bookmarks/{id} — Bỏ đánh dấu câu hỏi
    @DeleteMapping("/bookmarks/{id}")
    public ResponseEntity<Void> deleteBookmark(@PathVariable Long id) {
        execution.deleteBookmark(id);
        return ResponseEntity.noContent().build();
    }

    // --- Phiên thi đang làm (/api/exam-sessions) ---
    // GET /api/exam-sessions — Lấy danh sách phiên thi (lọc ?studentId=)
    @GetMapping("/exam-sessions")
    public List<ExamSession> listSessions(@RequestParam(required = false) Long studentId) {
        return execution.listSessions(studentId);
    }

    // GET /api/exam-sessions/{attemptId} — Lấy phiên thi theo attemptId
    @GetMapping("/exam-sessions/{attemptId}")
    public ExamSession getSession(@PathVariable Long attemptId) {
        return execution.getSession(attemptId);
    }

    // POST /api/exam-sessions — Tạo phiên thi mới
    @PostMapping("/exam-sessions")
    public ResponseEntity<ExamSession> createSession(@RequestBody ExamSession body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(execution.createSession(body));
    }

    // PUT /api/exam-sessions/{attemptId} — Lưu tạm đáp án JSON vào phiên thi
    @PutMapping("/exam-sessions/{attemptId}")
    public ExamSession updateSession(@PathVariable Long attemptId, @RequestBody ExamSession body) {
        return execution.updateSession(attemptId, body);
    }

    // DELETE /api/exam-sessions/{attemptId} — Xóa phiên thi
    @DeleteMapping("/exam-sessions/{attemptId}")
    public ResponseEntity<Void> deleteSession(@PathVariable Long attemptId) {
        execution.deleteSession(attemptId);
        return ResponseEntity.noContent().build();
    }
}
