package vn.edu.ltw3.auth.config;

// Thông tin định danh người dùng được giải mã từ JWT cho mỗi request
public record AuthPrincipal(Long userId, String username, String role) {

    // Kiểm tra người dùng có vai trò ADMIN hay không
    public boolean isAdmin() {
        return "ADMIN".equalsIgnoreCase(role);
    }

    // Kiểm tra người dùng có vai trò TEACHER hay không
    public boolean isTeacher() {
        return "TEACHER".equalsIgnoreCase(role);
    }

    // Kiểm tra người dùng có vai trò STUDENT hay không
    public boolean isStudent() {
        return "STUDENT".equalsIgnoreCase(role);
    }

    // Kiểm tra người dùng có quyền giảng viên hoặc quản trị viên hay không
    public boolean isTeacherOrAdmin() {
        return isAdmin() || isTeacher();
    }
}
