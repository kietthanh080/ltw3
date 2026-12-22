package vn.edu.ltw3.exam.dto;

// Dữ liệu yêu cầu sinh nhanh đề ôn tập từ danh sách câu hay làm sai của sinh viên
public record ReviewWrongRequest(
        Long subjectId,
        Integer limit,
        String title,
        Integer durationMinutes
) {}
