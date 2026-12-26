package vn.edu.ltw3.learning.dto;

// Thông tin tóm tắt người dùng nhận về từ auth-user-service qua API nội bộ
public record UserSummaryDto(
        Long id,
        String username,
        String fullName,
        String email,
        String avatarUrl,
        String roleName
) {}
