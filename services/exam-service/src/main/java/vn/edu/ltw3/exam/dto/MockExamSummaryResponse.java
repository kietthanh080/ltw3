package vn.edu.ltw3.exam.dto;

// Thông tin tóm tắt đề thi mẫu trả về cho các service nội bộ (ví dụ: classroom-learning-service)
public record MockExamSummaryResponse(
        String id,
        String title,
        Long subjectId,
        String examType,
        Integer durationMinutes,
        Integer totalQuestions
) {}
