package vn.edu.ltw3.auth.config;

import org.springframework.http.HttpStatus;

// Lưu trữ thông tin người dùng đã xác thực theo từng luồng request bằng ThreadLocal
public final class AuthContext {

    private static final ThreadLocal<AuthPrincipal> HOLDER = new ThreadLocal<>();

    private AuthContext() {}

    // Gán thông tin người dùng hiện tại vào ThreadLocal
    public static void set(AuthPrincipal principal) {
        HOLDER.set(principal);
    }

    // Lấy thông tin người dùng hiện tại (có thể null nếu endpoint public)
    public static AuthPrincipal get() {
        return HOLDER.get();
    }

    // Xóa ngữ cảnh xác thực sau khi xử lý xong request để tránh rò rỉ dữ liệu giữa các thread
    public static void clear() {
        HOLDER.remove();
    }

    // Bắt buộc request phải có người dùng đã xác thực (401 nếu chưa đăng nhập)
    public static AuthPrincipal require() {
        AuthPrincipal principal = HOLDER.get();
        if (principal == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Yêu cầu đăng nhập để thực hiện thao tác này.");
        }
        return principal;
    }

    // Yêu cầu người dùng hiện tại phải có quyền ADMIN (403 nếu không đủ quyền)
    public static AuthPrincipal requireAdmin() {
        AuthPrincipal principal = require();
        if (!principal.isAdmin()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Chỉ quản trị viên (ADMIN) mới có quyền thực hiện thao tác này.");
        }
        return principal;
    }

    // Yêu cầu người dùng hiện tại phải có quyền TEACHER hoặc ADMIN
    public static AuthPrincipal requireTeacherOrAdmin() {
        AuthPrincipal principal = require();
        if (!principal.isTeacherOrAdmin()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Chỉ giảng viên hoặc quản trị viên mới có quyền thực hiện thao tác này.");
        }
        return principal;
    }

    // Yêu cầu là ADMIN hoặc chính chủ sở hữu tài khoản targetUserId
    public static AuthPrincipal requireSelfOrAdmin(Long targetUserId) {
        AuthPrincipal principal = require();
        if (!principal.isAdmin() && !principal.userId().equals(targetUserId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Bạn không có quyền truy cập tài nguyên của người dùng khác.");
        }
        return principal;
    }
}
