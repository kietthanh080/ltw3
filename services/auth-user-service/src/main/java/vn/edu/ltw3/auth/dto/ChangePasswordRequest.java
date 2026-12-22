package vn.edu.ltw3.auth.dto;

// Dữ liệu yêu cầu đổi mật khẩu của người dùng đang đăng nhập
public record ChangePasswordRequest(
        String oldPassword,
        String newPassword
) {}
