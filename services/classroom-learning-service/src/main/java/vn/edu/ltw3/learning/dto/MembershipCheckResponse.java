package vn.edu.ltw3.learning.dto;

// Kết quả kiểm tra sinh viên đã được duyệt (APPROVED) vào lớp hay chưa cho exam-service
public record MembershipCheckResponse(
        Long classroomId,
        Long studentId,
        boolean approved,
        String status
) {}
