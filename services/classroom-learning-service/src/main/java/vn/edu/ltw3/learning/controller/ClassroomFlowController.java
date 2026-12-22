package vn.edu.ltw3.learning.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.ltw3.learning.dto.ClassroomOverviewResponse;
import vn.edu.ltw3.learning.dto.CompleteLessonRequest;
import vn.edu.ltw3.learning.dto.CompleteLessonResponse;
import vn.edu.ltw3.learning.dto.JoinClassroomRequest;
import vn.edu.ltw3.learning.dto.UpdateMemberStatusRequest;
import vn.edu.ltw3.learning.entity.ClassroomMember;
import vn.edu.ltw3.learning.service.ClassroomFlowService;

// REST Controller cho các luồng nghiệp vụ lớp học (join bằng mã, duyệt thành viên, hoàn thành bài tính tiến độ, tổng quan lớp)
@RestController
@RequestMapping("/api")
public class ClassroomFlowController {

    private final ClassroomFlowService flowService;

    public ClassroomFlowController(ClassroomFlowService flowService) {
        this.flowService = flowService;
    }

    // POST /api/classrooms/join — Sinh viên gửi yêu cầu tham gia lớp bằng joinCode
    @PostMapping("/classrooms/join")
    public ResponseEntity<ClassroomMember> joinClassroom(@RequestBody JoinClassroomRequest body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(flowService.joinByCode(body));
    }

    // PATCH /api/classroom-members/{id}/status — Giảng viên/ADMIN duyệt hoặc chặn thành viên lớp
    @PatchMapping("/classroom-members/{id}/status")
    public ClassroomMember updateMemberStatus(
            @PathVariable Long id,
            @RequestBody UpdateMemberStatusRequest body
    ) {
        return flowService.updateMemberStatus(id, body);
    }

    // POST /api/lessons/{id}/complete — Sinh viên hoàn thành bài học và tự động tính lại progress_percent
    @PostMapping("/lessons/{id}/complete")
    public CompleteLessonResponse completeLesson(
            @PathVariable Long id,
            @RequestBody(required = false) CompleteLessonRequest body
    ) {
        return flowService.completeLesson(id, body);
    }

    // GET /api/classrooms/{id}/overview — Lấy tổng quan lớp học gồm môn, thành viên đã duyệt, cây chương/bài, lịch học và bài tập
    @GetMapping("/classrooms/{id}/overview")
    public ClassroomOverviewResponse getClassroomOverview(@PathVariable Long id) {
        return flowService.getClassroomOverview(id);
    }
}
