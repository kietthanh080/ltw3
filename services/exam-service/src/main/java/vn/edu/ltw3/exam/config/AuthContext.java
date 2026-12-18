package vn.edu.ltw3.exam.config;

import org.springframework.http.HttpStatus;

// Lưu trữ và kiểm tra quyền người dùng theo từng request bằng ThreadLocal
public final class AuthContext {

    private static final ThreadLocal<AuthPrincipal> HOLDER = new ThreadLocal<>();

    private AuthContext() {}

    // Gán principal vào ThreadLocal
    public static void set(AuthPrincipal principal) {
        HOLDER.set(principal);
    }

    // Xóa principal khỏi ThreadLocal sau khi hoàn tất request
    public static void clear() {
        HOLDER.remove();
    }

    // Bắt buộc người dùng đã đăng nhập (401 nếu chưa xác thực)
    public static AuthPrincipal require() {
        AuthPrincipal principal = HOLDER.get();
        if (principal == null) {
            throw new ExamApiException(HttpStatus.UNAUTHORIZED, "Yêu cầu đăng nhập để thực hiện thao tác này.");
        }
        return principal;
    }

    // Yêu cầu vai trò TEACHER hoặc ADMIN (403 nếu là STUDENT)
    public static AuthPrincipal requireTeacherOrAdmin() {
        AuthPrincipal principal = require();
        if (!principal.isTeacherOrAdmin()) {
            throw new ExamApiException(HttpStatus.FORBIDDEN, "Chỉ giảng viên hoặc quản trị viên mới có quyền thực hiện thao tác này.");
        }
        return principal;
    }

    // Yêu cầu là TEACHER/ADMIN hoặc đúng người dùng sở hữu bản ghi
    public static AuthPrincipal requireSelfOrTeacherOrAdmin(Long ownerUserId) {
        AuthPrincipal principal = require();
        if (!principal.isTeacherOrAdmin() && !principal.userId().equals(ownerUserId)) {
            throw new ExamApiException(HttpStatus.FORBIDDEN, "Bạn không có quyền truy cập dữ liệu của người dùng khác.");
        }
        return principal;
    }
}
