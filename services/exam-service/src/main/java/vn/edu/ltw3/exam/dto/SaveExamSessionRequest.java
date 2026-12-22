package vn.edu.ltw3.exam.dto;

import java.util.Map;

// Dữ liệu lưu nháp đáp án tự động trong phiên thi (truyền answers dạng Map hoặc chuỗi answersJson)
public record SaveExamSessionRequest(
        Map<String, String> answers,
        String answersJson
) {}
