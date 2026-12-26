package vn.edu.ltw3.learning.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import vn.edu.ltw3.learning.config.LearningApiException;
import vn.edu.ltw3.learning.dto.MembershipCheckResponse;
import vn.edu.ltw3.learning.entity.MemberStatus;
import vn.edu.ltw3.learning.repository.ClassroomMemberRepository;

// REST Controller nội bộ (/internal/classrooms) cho phép exam-service kiểm tra trạng thái thành viên lớp
@RestController
@RequestMapping("/internal/classrooms")
public class InternalClassroomController {

    private static final String INTERNAL_KEY_HEADER = "X-Internal-Service-Key";

    private final ClassroomMemberRepository memberRepo;
    private final String internalApiKey;

    public InternalClassroomController(
            ClassroomMemberRepository memberRepo,
            @Value("${app.internal.api-key}") String internalApiKey
    ) {
        this.memberRepo = memberRepo;
        this.internalApiKey = internalApiKey;
    }

    // GET /internal/classrooms/{classroomId}/members/{studentId}/approved — Kiểm tra sinh viên đã APPROVED trong lớp chưa
    @GetMapping("/{classroomId}/members/{studentId}/approved")
    public MembershipCheckResponse checkApprovedMember(
            @PathVariable Long classroomId,
            @PathVariable Long studentId,
            @RequestHeader(value = INTERNAL_KEY_HEADER, required = false) String headerKey
    ) {
        verifyInternalKey(headerKey);
        return memberRepo.findByClassroomIdAndStudentId(classroomId, studentId)
                .map(member -> new MembershipCheckResponse(
                        classroomId,
                        studentId,
                        member.getStatus() == MemberStatus.APPROVED,
                        member.getStatus().name()
                ))
                .orElseGet(() -> new MembershipCheckResponse(classroomId, studentId, false, "NOT_MEMBER"));
    }

    // Xác thực khóa nội bộ giữa các microservice qua header X-Internal-Service-Key
    private void verifyInternalKey(String headerKey) {
        if (headerKey == null || !internalApiKey.equals(headerKey)) {
            throw new LearningApiException(HttpStatus.FORBIDDEN, "Internal service key không hợp lệ.");
        }
    }
}
