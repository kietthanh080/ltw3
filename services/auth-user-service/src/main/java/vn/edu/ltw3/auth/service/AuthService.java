package vn.edu.ltw3.auth.service;

import java.time.LocalDateTime;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import vn.edu.ltw3.auth.config.ApiException;
import vn.edu.ltw3.auth.dto.AuthResponse;
import vn.edu.ltw3.auth.dto.LoginRequest;
import vn.edu.ltw3.auth.dto.RefreshTokenRequest;
import vn.edu.ltw3.auth.dto.RegisterRequest;
import vn.edu.ltw3.auth.dto.UserResponse;
import vn.edu.ltw3.auth.entity.RefreshToken;
import vn.edu.ltw3.auth.entity.Role;
import vn.edu.ltw3.auth.entity.User;
import vn.edu.ltw3.auth.repository.RefreshTokenRepository;
import vn.edu.ltw3.auth.repository.RoleRepository;
import vn.edu.ltw3.auth.repository.UserRepository;

// Dịch vụ xử lý đăng ký, đăng nhập, làm mới token, đăng xuất và lấy hồ sơ hiện tại
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final UserService userService;
    private final long refreshExpirationDays;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            UserService userService,
            @Value("${app.jwt.refresh-expiration-days}") long refreshExpirationDays
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.userService = userService;
        this.refreshExpirationDays = refreshExpirationDays;
    }

    // Đăng ký tài khoản mới, mã hóa mật khẩu BCrypt và cấp cặp access/refresh token
    public AuthResponse register(RegisterRequest request) {
        if (request == null || isBlank(request.username()) || isBlank(request.email())
                || isBlank(request.password()) || isBlank(request.fullName())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "username, email, password và fullName là bắt buộc.");
        }
        String username = request.username().trim();
        String email = request.email().trim();
        if (userRepository.existsByUsername(username)) {
            throw new ApiException(HttpStatus.CONFLICT, "Username đã tồn tại.");
        }
        if (userRepository.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email đã tồn tại.");
        }

        Role role = resolveRegisterRole(request.roleId());

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setFullName(request.fullName().trim());
        user.setAvatarUrl(request.avatarUrl());
        user.setRoleId(role.getId());
        user.setIsActive(true);
        User savedUser = userRepository.save(user);

        return issueTokens(savedUser, role.getName());
    }

    // Đăng nhập bằng username hoặc email, kiểm tra trạng thái hoạt động và mật khẩu
    public AuthResponse login(LoginRequest request) {
        if (request == null || isBlank(request.usernameOrEmail()) || isBlank(request.password())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Vui lòng nhập tài khoản và mật khẩu.");
        }
        String identifier = request.usernameOrEmail().trim();
        User user = userRepository.findByUsername(identifier)
                .or(() -> userRepository.findByEmail(identifier))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Sai tài khoản hoặc mật khẩu."));

        if (!Boolean.TRUE.equals(user.getIsActive())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản đã bị khóa.");
        }
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Sai tài khoản hoặc mật khẩu.");
        }

        String roleName = roleRepository.findById(user.getRoleId())
                .map(Role::getName)
                .orElse("STUDENT");
        return issueTokens(user, roleName);
    }

    // Kiểm tra refresh token hợp lệ (chưa thu hồi, còn hạn) và cấp lại access token mới
    public AuthResponse refresh(RefreshTokenRequest request) {
        if (request == null || isBlank(request.refreshToken())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "refreshToken không được để trống.");
        }
        RefreshToken token = refreshTokenRepository.findByToken(request.refreshToken().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Refresh token không tồn tại."));

        if (Boolean.TRUE.equals(token.getRevoked())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Refresh token đã bị thu hồi.");
        }
        if (token.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Refresh token đã hết hạn.");
        }

        User user = userService.getEntityById(token.getUserId());
        if (!Boolean.TRUE.equals(user.getIsActive())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản đã bị khóa.");
        }
        String roleName = roleRepository.findById(user.getRoleId())
                .map(Role::getName)
                .orElse("STUDENT");
        String accessToken = jwtService.generateAccessToken(user.getId(), user.getUsername(), roleName);
        return new AuthResponse(
                accessToken,
                token.getToken(),
                "Bearer",
                jwtService.getAccessExpirationMs(),
                userService.toResponse(user, roleName)
        );
    }

    // Đăng xuất bằng cách đánh dấu thu hồi (revoked = true) refresh token trong DB
    public void logout(RefreshTokenRequest request) {
        if (request == null || isBlank(request.refreshToken())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "refreshToken không được để trống.");
        }
        RefreshToken token = refreshTokenRepository.findByToken(request.refreshToken().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Refresh token không tồn tại."));
        token.setRevoked(true);
        refreshTokenRepository.save(token);
    }

    // Giải mã Bearer token từ header Authorization để trả thông tin người dùng hiện tại
    public UserResponse getCurrentUser(String authorizationHeader) {
        if (isBlank(authorizationHeader) || !authorizationHeader.startsWith("Bearer ")) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Thiếu header Authorization Bearer token.");
        }
        String token = authorizationHeader.substring(7).trim();
        Long userId = jwtService.extractUserId(token);
        return userService.findById(userId);
    }

    // Sinh JWT access token và lưu refresh token mới vào bảng refresh_tokens
    private AuthResponse issueTokens(User user, String roleName) {
        String accessToken = jwtService.generateAccessToken(user.getId(), user.getUsername(), roleName);
        String refreshTokenValue = UUID.randomUUID() + "-" + UUID.randomUUID();

        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setUserId(user.getId());
        refreshToken.setToken(refreshTokenValue);
        refreshToken.setExpiryDate(LocalDateTime.now().plusDays(refreshExpirationDays));
        refreshToken.setRevoked(false);
        refreshTokenRepository.save(refreshToken);

        return new AuthResponse(
                accessToken,
                refreshTokenValue,
                "Bearer",
                jwtService.getAccessExpirationMs(),
                userService.toResponse(user, roleName)
        );
    }

    // Xác định vai trò khi đăng ký (mặc định là STUDENT nếu không truyền roleId)
    private Role resolveRegisterRole(Integer roleId) {
        if (roleId != null) {
            return roleRepository.findById(roleId)
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Vai trò không tồn tại id=" + roleId));
        }
        return roleRepository.findByName("STUDENT")
                .orElseThrow(() -> new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không tìm thấy vai trò STUDENT."));
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
