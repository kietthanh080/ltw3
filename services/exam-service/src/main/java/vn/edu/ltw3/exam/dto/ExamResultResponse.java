package vn.edu.ltw3.exam.dto;

import java.math.BigDecimal;
import java.util.List;
import vn.edu.ltw3.exam.entity.ExamAttempt;

// Kết quả tổng hợp sau khi nộp bài hoặc xem lại bài đã chấm điểm
public record ExamResultResponse(
        ExamAttempt attempt,
        String examTitle,
        BigDecimal passScore,
        boolean passed,
        List<GradedAnswerDetail> details
) {}
