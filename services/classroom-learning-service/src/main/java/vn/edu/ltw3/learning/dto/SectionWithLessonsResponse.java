package vn.edu.ltw3.learning.dto;

import java.util.List;
import vn.edu.ltw3.learning.entity.Lesson;

// Thông tin chương học kèm danh sách bài học đã sắp xếp theo orderIndex
public record SectionWithLessonsResponse(
        Long id,
        Long classroomId,
        String title,
        Integer orderIndex,
        List<Lesson> lessons
) {}
