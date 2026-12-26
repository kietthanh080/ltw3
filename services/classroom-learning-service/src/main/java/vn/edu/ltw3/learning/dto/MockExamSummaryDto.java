package vn.edu.ltw3.learning.dto;

// Thông tin tóm tắt đề thi mẫu nhận về từ exam-service khi xác thực bài tập lớp
public record MockExamSummaryDto(
        String id,
        String title,
        Long subjectId,
        String examType,
        Integer durationMinutes,
        Integer totalQuestions
) {}
