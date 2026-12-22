package vn.edu.ltw3.learning.dto;

// Dữ liệu yêu cầu đánh dấu hoàn thành (hoặc bỏ hoàn thành) một bài học
public record CompleteLessonRequest(
        Boolean isCompleted
) {}
