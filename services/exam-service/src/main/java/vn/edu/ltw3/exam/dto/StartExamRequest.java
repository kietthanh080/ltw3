package vn.edu.ltw3.exam.dto;

import vn.edu.ltw3.exam.entity.ExamType;

// Dữ liệu yêu cầu bắt đầu một lượt làm bài thi hoặc luyện tập
public record StartExamRequest(
        String mockExamId,
        Long scheduleId,
        Long assignmentId,
        ExamType mode
) {}
