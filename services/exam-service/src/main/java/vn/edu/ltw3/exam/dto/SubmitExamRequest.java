package vn.edu.ltw3.exam.dto;

import java.util.List;
import java.util.Map;

// Dữ liệu nộp bài thi (nếu không truyền answers sẽ tự lấy đáp án nháp từ exam_sessions)
public record SubmitExamRequest(
        Map<String, String> answers,
        List<String> flaggedQuestionIds
) {}
