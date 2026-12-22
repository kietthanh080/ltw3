package vn.edu.ltw3.exam.dto;

import java.time.LocalDateTime;
import java.util.List;
import vn.edu.ltw3.exam.entity.ExamAttempt;
import vn.edu.ltw3.exam.entity.MockExam;

// Kết quả trả về khi bắt đầu hoặc khôi phục lượt thi đang làm dở
public record StartExamResponse(
        ExamAttempt attempt,
        MockExam mockExam,
        LocalDateTime endTime,
        String savedAnswersJson,
        List<ExamQuestionView> questions
) {}
