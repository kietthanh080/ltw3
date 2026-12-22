package vn.edu.ltw3.exam.dto;

// Chi tiết chấm điểm từng câu hỏi sau khi nộp bài
public record GradedAnswerDetail(
        String questionId,
        String sectionTag,
        String contentHtml,
        String selectedOption,
        String correctAnswer,
        boolean isCorrect,
        boolean isFlagged,
        String explanationHtml
) {}
