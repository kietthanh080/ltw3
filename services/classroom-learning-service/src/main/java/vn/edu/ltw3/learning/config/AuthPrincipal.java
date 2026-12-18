package vn.edu.ltw3.learning.config;

// Thông tin định danh người dùng giải mã từ JWT cho classroom-learning-service
public record AuthPrincipal(Long userId, String username, String role) {

    // Kiểm tra quyền quản trị viên
    public boolean isAdmin() {
        return "ADMIN".equalsIgnoreCase(role);
    }

    // Kiểm tra quyền giảng viên
    public boolean isTeacher() {
        return "TEACHER".equalsIgnoreCase(role);
    }

    // Kiểm tra quyền giảng viên hoặc quản trị viên
    public boolean isTeacherOrAdmin() {
        return isAdmin() || isTeacher();
    }
}
