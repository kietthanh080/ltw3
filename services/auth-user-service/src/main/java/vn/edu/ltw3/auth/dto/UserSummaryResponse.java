package vn.edu.ltw3.auth.dto;

// Thông tin tóm tắt người dùng phục vụ giao tiếp nội bộ giữa các microservice
public record UserSummaryResponse(
        Long id,
        String username,
        String fullName,
        String email,
        String avatarUrl,
        String roleName
) {}
