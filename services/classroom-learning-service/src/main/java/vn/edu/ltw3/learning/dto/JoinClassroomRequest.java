package vn.edu.ltw3.learning.dto;

// Dữ liệu yêu cầu sinh viên xin tham gia lớp bằng mã joinCode
public record JoinClassroomRequest(
        String joinCode
) {}
