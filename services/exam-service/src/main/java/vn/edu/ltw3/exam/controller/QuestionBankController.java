package vn.edu.ltw3.exam.controller;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.ltw3.exam.entity.*;
import vn.edu.ltw3.exam.service.QuestionBankService;

// REST Controller CRUD cho Ngân hàng câu hỏi, Đề thi mẫu và Lịch thi (/api/questions, /mock-exams, /exam-schedules)
@RestController
@RequestMapping("/api")
public class QuestionBankController {

    private final QuestionBankService bank;

    public QuestionBankController(QuestionBankService bank) {
        this.bank = bank;
    }

    // --- Ngân hàng câu hỏi (/api/questions) ---
    // GET /api/questions — Lấy danh sách câu hỏi (lọc ?subjectId=, ?sectionTag=, ?difficulty=, ?type=)
    @GetMapping("/questions")
    public List<Question> listQuestions(
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) String sectionTag,
            @RequestParam(required = false) Difficulty difficulty,
            @RequestParam(required = false) QuestionType type
    ) {
        return bank.listQuestions(subjectId, sectionTag, difficulty, type);
    }

    // GET /api/questions/{id} — Lấy chi tiết câu hỏi theo UUID
    @GetMapping("/questions/{id}")
    public Question getQuestion(@PathVariable String id) {
        return bank.getQuestion(id);
    }

    // POST /api/questions — Tạo câu hỏi mới
    @PostMapping("/questions")
    public ResponseEntity<Question> createQuestion(@RequestBody Question body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bank.createQuestion(body));
    }

    // PUT /api/questions/{id} — Cập nhật câu hỏi
    @PutMapping("/questions/{id}")
    public Question updateQuestion(@PathVariable String id, @RequestBody Question body) {
        return bank.updateQuestion(id, body);
    }

    // DELETE /api/questions/{id} — Xóa câu hỏi
    @DeleteMapping("/questions/{id}")
    public ResponseEntity<Void> deleteQuestion(@PathVariable String id) {
        bank.deleteQuestion(id);
        return ResponseEntity.noContent().build();
    }

    // --- Đề thi mẫu (/api/mock-exams) ---
    // GET /api/mock-exams — Lấy danh sách đề mẫu (lọc ?subjectId=, ?examType=, ?isPublic=)
    @GetMapping("/mock-exams")
    public List<MockExam> listMockExams(
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) ExamType examType,
            @RequestParam(required = false) Boolean isPublic
    ) {
        return bank.listMockExams(subjectId, examType, isPublic);
    }

    // GET /api/mock-exams/{id} — Lấy chi tiết đề mẫu theo UUID
    @GetMapping("/mock-exams/{id}")
    public MockExam getMockExam(@PathVariable String id) {
        return bank.getMockExam(id);
    }

    // POST /api/mock-exams — Tạo đề thi mẫu mới
    @PostMapping("/mock-exams")
    public ResponseEntity<MockExam> createMockExam(@RequestBody MockExam body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bank.createMockExam(body));
    }

    // PUT /api/mock-exams/{id} — Cập nhật đề thi mẫu
    @PutMapping("/mock-exams/{id}")
    public MockExam updateMockExam(@PathVariable String id, @RequestBody MockExam body) {
        return bank.updateMockExam(id, body);
    }

    // DELETE /api/mock-exams/{id} — Xóa đề thi mẫu
    @DeleteMapping("/mock-exams/{id}")
    public ResponseEntity<Void> deleteMockExam(@PathVariable String id) {
        bank.deleteMockExam(id);
        return ResponseEntity.noContent().build();
    }

    // --- Lịch thi (/api/exam-schedules) ---
    // GET /api/exam-schedules — Lấy danh sách lịch thi (lọc ?classroomId=, ?subjectId=, ?status=)
    @GetMapping("/exam-schedules")
    public List<ExamSchedule> listSchedules(
            @RequestParam(required = false) Long classroomId,
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) ExamScheduleStatus status
    ) {
        return bank.listSchedules(classroomId, subjectId, status);
    }

    // GET /api/exam-schedules/{id} — Lấy chi tiết lịch thi
    @GetMapping("/exam-schedules/{id}")
    public ExamSchedule getSchedule(@PathVariable Long id) {
        return bank.getSchedule(id);
    }

    // POST /api/exam-schedules — Tạo lịch thi mới
    @PostMapping("/exam-schedules")
    public ResponseEntity<ExamSchedule> createSchedule(@RequestBody ExamSchedule body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bank.createSchedule(body));
    }

    // PUT /api/exam-schedules/{id} — Cập nhật lịch thi
    @PutMapping("/exam-schedules/{id}")
    public ExamSchedule updateSchedule(@PathVariable Long id, @RequestBody ExamSchedule body) {
        return bank.updateSchedule(id, body);
    }

    // DELETE /api/exam-schedules/{id} — Xóa lịch thi
    @DeleteMapping("/exam-schedules/{id}")
    public ResponseEntity<Void> deleteSchedule(@PathVariable Long id) {
        bank.deleteSchedule(id);
        return ResponseEntity.noContent().build();
    }
}
