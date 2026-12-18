package vn.edu.ltw3.learning.controller;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.ltw3.learning.entity.*;
import vn.edu.ltw3.learning.service.CourseCatalogService;

// REST Controller CRUD cho Môn học, Lớp học, Thành viên lớp và Chương học (/api/subjects, /classrooms, /classroom-members, /sections)
@RestController
@RequestMapping("/api")
public class CourseCatalogController {

    private final CourseCatalogService catalog;

    public CourseCatalogController(CourseCatalogService catalog) {
        this.catalog = catalog;
    }

    // --- Môn học (/api/subjects) ---
    // GET /api/subjects — Lấy danh sách môn học
    @GetMapping("/subjects")
    public List<Subject> listSubjects() {
        return catalog.listSubjects();
    }

    // GET /api/subjects/{id} — Lấy chi tiết môn học
    @GetMapping("/subjects/{id}")
    public Subject getSubject(@PathVariable Long id) {
        return catalog.getSubject(id);
    }

    // POST /api/subjects — Tạo môn học mới
    @PostMapping("/subjects")
    public ResponseEntity<Subject> createSubject(@RequestBody Subject body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalog.createSubject(body));
    }

    // PUT /api/subjects/{id} — Cập nhật môn học
    @PutMapping("/subjects/{id}")
    public Subject updateSubject(@PathVariable Long id, @RequestBody Subject body) {
        return catalog.updateSubject(id, body);
    }

    // DELETE /api/subjects/{id} — Xóa môn học
    @DeleteMapping("/subjects/{id}")
    public ResponseEntity<Void> deleteSubject(@PathVariable Long id) {
        catalog.deleteSubject(id);
        return ResponseEntity.noContent().build();
    }

    // --- Lớp học (/api/classrooms) ---
    // GET /api/classrooms — Lấy danh sách lớp học (lọc theo ?subjectId=, ?teacherId=, ?joinCode=)
    @GetMapping("/classrooms")
    public List<Classroom> listClassrooms(
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) Long teacherId,
            @RequestParam(required = false) String joinCode
    ) {
        return catalog.listClassrooms(subjectId, teacherId, joinCode);
    }

    // GET /api/classrooms/{id} — Lấy chi tiết lớp học
    @GetMapping("/classrooms/{id}")
    public Classroom getClassroom(@PathVariable Long id) {
        return catalog.getClassroom(id);
    }

    // POST /api/classrooms — Tạo lớp học mới
    @PostMapping("/classrooms")
    public ResponseEntity<Classroom> createClassroom(@RequestBody Classroom body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalog.createClassroom(body));
    }

    // PUT /api/classrooms/{id} — Cập nhật thông tin lớp học
    @PutMapping("/classrooms/{id}")
    public Classroom updateClassroom(@PathVariable Long id, @RequestBody Classroom body) {
        return catalog.updateClassroom(id, body);
    }

    // DELETE /api/classrooms/{id} — Xóa lớp học
    @DeleteMapping("/classrooms/{id}")
    public ResponseEntity<Void> deleteClassroom(@PathVariable Long id) {
        catalog.deleteClassroom(id);
        return ResponseEntity.noContent().build();
    }

    // --- Thành viên lớp (/api/classroom-members) ---
    // GET /api/classroom-members — Lấy danh sách thành viên (lọc ?classroomId=, ?studentId=, ?status=)
    @GetMapping("/classroom-members")
    public List<ClassroomMember> listMembers(
            @RequestParam(required = false) Long classroomId,
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) MemberStatus status
    ) {
        return catalog.listMembers(classroomId, studentId, status);
    }

    // GET /api/classroom-members/{id} — Xem chi tiết thành viên lớp
    @GetMapping("/classroom-members/{id}")
    public ClassroomMember getMember(@PathVariable Long id) {
        return catalog.getMember(id);
    }

    // POST /api/classroom-members — Thêm sinh viên vào lớp học
    @PostMapping("/classroom-members")
    public ResponseEntity<ClassroomMember> createMember(@RequestBody ClassroomMember body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalog.createMember(body));
    }

    // PUT /api/classroom-members/{id} — Duyệt/chặn thành viên hoặc cập nhật tiến độ lớp
    @PutMapping("/classroom-members/{id}")
    public ClassroomMember updateMember(@PathVariable Long id, @RequestBody ClassroomMember body) {
        return catalog.updateMember(id, body);
    }

    // DELETE /api/classroom-members/{id} — Xóa thành viên khỏi lớp
    @DeleteMapping("/classroom-members/{id}")
    public ResponseEntity<Void> deleteMember(@PathVariable Long id) {
        catalog.deleteMember(id);
        return ResponseEntity.noContent().build();
    }

    // --- Chương học (/api/sections) ---
    // GET /api/sections — Lấy danh sách chương học (lọc theo ?classroomId=)
    @GetMapping("/sections")
    public List<Section> listSections(@RequestParam(required = false) Long classroomId) {
        return catalog.listSections(classroomId);
    }

    // GET /api/sections/{id} — Lấy chi tiết chương học
    @GetMapping("/sections/{id}")
    public Section getSection(@PathVariable Long id) {
        return catalog.getSection(id);
    }

    // POST /api/sections — Tạo chương học mới
    @PostMapping("/sections")
    public ResponseEntity<Section> createSection(@RequestBody Section body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalog.createSection(body));
    }

    // PUT /api/sections/{id} — Cập nhật chương học
    @PutMapping("/sections/{id}")
    public Section updateSection(@PathVariable Long id, @RequestBody Section body) {
        return catalog.updateSection(id, body);
    }

    // DELETE /api/sections/{id} — Xóa chương học
    @DeleteMapping("/sections/{id}")
    public ResponseEntity<Void> deleteSection(@PathVariable Long id) {
        catalog.deleteSection(id);
        return ResponseEntity.noContent().build();
    }
}
