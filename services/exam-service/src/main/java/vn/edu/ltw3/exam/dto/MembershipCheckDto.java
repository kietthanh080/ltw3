package vn.edu.ltw3.exam.dto;

// Kết quả kiểm tra trạng thái thành viên lớp nhận về từ classroom-learning-service
public record MembershipCheckDto(
        Long classroomId,
        Long studentId,
        boolean approved,
        String status
) {}
