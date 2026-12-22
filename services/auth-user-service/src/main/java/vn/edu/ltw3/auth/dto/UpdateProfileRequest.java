package vn.edu.ltw3.auth.dto;

// Dữ liệu yêu cầu cập nhật hồ sơ cá nhân của người dùng đang đăng nhập
public record UpdateProfileRequest(
        String fullName,
        String email,
        String avatarUrl
) {}
