package vn.edu.ltw3.auth.controller;

import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.edu.ltw3.auth.dto.AuthResponse;
import vn.edu.ltw3.auth.dto.ChangePasswordRequest;
import vn.edu.ltw3.auth.dto.LoginRequest;
import vn.edu.ltw3.auth.dto.RefreshTokenRequest;
import vn.edu.ltw3.auth.dto.RegisterRequest;
import vn.edu.ltw3.auth.dto.UpdateProfileRequest;
import vn.edu.ltw3.auth.dto.UserResponse;
import vn.edu.ltw3.auth.service.AuthService;

// REST Controller tiếp nhận các API xác thực tài khoản (/api/auth/*)
@RestController
@RequestMapping("/api/auth")
public class Ltw3AuthController {

    private final AuthService authService;

    public Ltw3AuthController(AuthService authService) {
        this.authService = authService;
    }

    // POST /api/auth/register — Đăng ký tài khoản mới và trả về JWT + refresh token
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> handleRegister(@RequestBody RegisterRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(req));
    }

    // POST /api/auth/login — Đăng nhập bằng username hoặc email
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> handleLogin(@RequestBody LoginRequest req) {
        return ResponseEntity.ok(authService.login(req));
    }

    // POST /api/auth/refresh — Cấp lại access token mới từ refresh token còn hạn
    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> handleRefresh(@RequestBody RefreshTokenRequest req) {
        return ResponseEntity.ok(authService.refresh(req));
    }

    // POST /api/auth/logout — Thu hồi refresh token khi người dùng đăng xuất
    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> handleLogout(@RequestBody RefreshTokenRequest req) {
        authService.logout(req);
        return ResponseEntity.ok(Map.of("message", "Đã đăng xuất thành công"));
    }

    // GET /api/auth/me — Lấy thông tin tài khoản hiện tại qua Bearer JWT token
    @GetMapping("/me")
    public ResponseEntity<UserResponse> handleCurrentUser(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        return ResponseEntity.ok(authService.getCurrentUser(authHeader));
    }

    // PUT /api/auth/me — Cập nhật hồ sơ cá nhân của chính tài khoản đang đăng nhập
    @PutMapping("/me")
    public ResponseEntity<UserResponse> handleUpdateProfile(@RequestBody UpdateProfileRequest req) {
        return ResponseEntity.ok(authService.updateMyProfile(req));
    }

    // PUT /api/auth/change-password — Đổi mật khẩu và thu hồi toàn bộ refresh token cũ
    @PutMapping("/change-password")
    public ResponseEntity<Map<String, Object>> handleChangePassword(@RequestBody ChangePasswordRequest req) {
        int revokedCount = authService.changePassword(req);
        return ResponseEntity.ok(Map.of(
                "message", "Đổi mật khẩu thành công.",
                "revokedTokens", revokedCount
        ));
    }

    // POST /api/auth/logout-all — Đăng xuất khỏi toàn bộ thiết bị (thu hồi mọi refresh token)
    @PostMapping("/logout-all")
    public ResponseEntity<Map<String, Object>> handleLogoutAll() {
        int revokedCount = authService.logoutAll();
        return ResponseEntity.ok(Map.of(
                "message", "Đã đăng xuất khỏi toàn bộ thiết bị.",
                "revokedTokens", revokedCount
        ));
    }
}
