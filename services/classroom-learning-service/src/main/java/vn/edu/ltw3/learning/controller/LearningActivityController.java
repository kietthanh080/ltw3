package vn.edu.ltw3.learning.controller;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.ltw3.learning.entity.*;
import vn.edu.ltw3.learning.service.LearningActivityService;

// REST Controller CRUD cho Bài học, Tiến độ học, Lịch học và Bài tập lớp (/api/lessons, /lesson-progress, /class-schedules, /classroom-assignments)
@RestController
@RequestMapping("/api")
public class LearningActivityController {

    private final LearningActivityService activity;

    public LearningActivityController(LearningActivityService activity) {
        this.activity = activity;
    }

    // --- Bài học (/api/lessons) ---
    // GET /api/lessons — Lấy danh sách bài học (lọc theo ?sectionId=)
    @GetMapping("/lessons")
    public List<Lesson> listLessons(@RequestParam(required = false) Long sectionId) {
        return activity.listLessons(sectionId);
    }

    // GET /api/lessons/{id} — Lấy chi tiết bài học
    @GetMapping("/lessons/{id}")
    public Lesson getLesson(@PathVariable Long id) {
        return activity.getLesson(id);
    }

    // POST /api/lessons — Tạo bài học mới
    @PostMapping("/lessons")
    public ResponseEntity<Lesson> createLesson(@RequestBody Lesson body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(activity.createLesson(body));
    }

    // PUT /api/lessons/{id} — Cập nhật bài học
    @PutMapping("/lessons/{id}")
    public Lesson updateLesson(@PathVariable Long id, @RequestBody Lesson body) {
        return activity.updateLesson(id, body);
    }

    // DELETE /api/lessons/{id} — Xóa bài học
    @DeleteMapping("/lessons/{id}")
    public ResponseEntity<Void> deleteLesson(@PathVariable Long id) {
        activity.deleteLesson(id);
        return ResponseEntity.noContent().build();
    }

    // --- Tiến độ bài học (/api/lesson-progress) ---
    // GET /api/lesson-progress — Lấy danh sách tiến độ học (lọc ?studentId=, ?lessonId=)
    @GetMapping("/lesson-progress")
    public List<LessonProgress> listProgress(
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) Long lessonId
    ) {
        return activity.listProgress(studentId, lessonId);
    }

    // GET /api/lesson-progress/{id} — Lấy chi tiết tiến độ bài học
    @GetMapping("/lesson-progress/{id}")
    public LessonProgress getProgress(@PathVariable Long id) {
        return activity.getProgress(id);
    }

    // POST /api/lesson-progress — Ghi nhận tiến độ học bài mới
    @PostMapping("/lesson-progress")
    public ResponseEntity<LessonProgress> createProgress(@RequestBody LessonProgress body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(activity.createProgress(body));
    }

    // PUT /api/lesson-progress/{id} — Cập nhật trạng thái hoàn thành bài học
    @PutMapping("/lesson-progress/{id}")
    public LessonProgress updateProgress(@PathVariable Long id, @RequestBody LessonProgress body) {
        return activity.updateProgress(id, body);
    }

    // DELETE /api/lesson-progress/{id} — Xóa bản ghi tiến độ học
    @DeleteMapping("/lesson-progress/{id}")
    public ResponseEntity<Void> deleteProgress(@PathVariable Long id) {
        activity.deleteProgress(id);
        return ResponseEntity.noContent().build();
    }

    // --- Lịch học lớp (/api/class-schedules) ---
    // GET /api/class-schedules — Lấy danh sách lịch học (lọc ?classroomId=, ?status=)
    @GetMapping("/class-schedules")
    public List<ClassSchedule> listSchedules(
            @RequestParam(required = false) Long classroomId,
            @RequestParam(required = false) ScheduleStatus status
    ) {
        return activity.listSchedules(classroomId, status);
    }

    // GET /api/class-schedules/{id} — Lấy chi tiết một buổi học
    @GetMapping("/class-schedules/{id}")
    public ClassSchedule getSchedule(@PathVariable Long id) {
        return activity.getSchedule(id);
    }

    // POST /api/class-schedules — Tạo lịch học mới
    @PostMapping("/class-schedules")
    public ResponseEntity<ClassSchedule> createSchedule(@RequestBody ClassSchedule body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(activity.createSchedule(body));
    }

    // PUT /api/class-schedules/{id} — Cập nhật lịch học
    @PutMapping("/class-schedules/{id}")
    public ClassSchedule updateSchedule(@PathVariable Long id, @RequestBody ClassSchedule body) {
        return activity.updateSchedule(id, body);
    }

    // DELETE /api/class-schedules/{id} — Xóa lịch học
    @DeleteMapping("/class-schedules/{id}")
    public ResponseEntity<Void> deleteSchedule(@PathVariable Long id) {
        activity.deleteSchedule(id);
        return ResponseEntity.noContent().build();
    }

    // --- Bài tập giao trong lớp (/api/classroom-assignments) ---
    // GET /api/classroom-assignments — Lấy danh sách bài tập (lọc ?classroomId=, ?sectionId=)
    @GetMapping("/classroom-assignments")
    public List<ClassroomAssignment> listAssignments(
            @RequestParam(required = false) Long classroomId,
            @RequestParam(required = false) Long sectionId
    ) {
        return activity.listAssignments(classroomId, sectionId);
    }

    // GET /api/classroom-assignments/{id} — Lấy chi tiết bài tập
    @GetMapping("/classroom-assignments/{id}")
    public ClassroomAssignment getAssignment(@PathVariable Long id) {
        return activity.getAssignment(id);
    }

    // POST /api/classroom-assignments — Giao bài tập mới cho lớp
    @PostMapping("/classroom-assignments")
    public ResponseEntity<ClassroomAssignment> createAssignment(@RequestBody ClassroomAssignment body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(activity.createAssignment(body));
    }

    // PUT /api/classroom-assignments/{id} — Cập nhật thông tin bài tập
    @PutMapping("/classroom-assignments/{id}")
    public ClassroomAssignment updateAssignment(@PathVariable Long id, @RequestBody ClassroomAssignment body) {
        return activity.updateAssignment(id, body);
    }

    // DELETE /api/classroom-assignments/{id} — Xóa bài tập
    @DeleteMapping("/classroom-assignments/{id}")
    public ResponseEntity<Void> deleteAssignment(@PathVariable Long id) {
        activity.deleteAssignment(id);
        return ResponseEntity.noContent().build();
    }
}
