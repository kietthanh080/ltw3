package vn.edu.ltw3.exam.dto;

import vn.edu.ltw3.exam.entity.Difficulty;
import vn.edu.ltw3.exam.entity.QuestionType;

// Dữ liệu câu hỏi hiển thị khi thí sinh đang làm bài (đã ẩn cờ correct khỏi optionsJson)
public record ExamQuestionView(
        String id,
        Long subjectId,
        String sectionTag,
        QuestionType type,
        Difficulty difficulty,
        String contentHtml,
        String imageUrl,
        String optionsJson
) {}
