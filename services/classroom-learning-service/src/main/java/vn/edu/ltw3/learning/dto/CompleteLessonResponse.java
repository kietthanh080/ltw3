package vn.edu.ltw3.learning.dto;

import java.math.BigDecimal;
import vn.edu.ltw3.learning.entity.LessonProgress;

// Kết quả trả về sau khi đánh dấu hoàn thành bài học kèm tiến độ lớp học đã tính lại
public record CompleteLessonResponse(
        LessonProgress progress,
        Long classroomId,
        int completedLessons,
        int totalLessons,
        BigDecimal progressPercent
) {}
