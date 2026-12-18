package vn.edu.ltw3.auth.service;

import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import vn.edu.ltw3.auth.config.ApiException;
import vn.edu.ltw3.auth.config.AuthContext;
import vn.edu.ltw3.auth.config.AuthPrincipal;
import vn.edu.ltw3.auth.dto.UserRequest;
import vn.edu.ltw3.auth.dto.UserResponse;
import vn.edu.ltw3.auth.entity.Role;
import vn.edu.ltw3.auth.entity.User;
import vn.edu.ltw3.auth.repository.RoleRepository;
import vn.edu.ltw3.auth.repository.UserRepository;

// Dịch vụ CRUD và lọc danh sách người dùng (ẩn passwordHash khi trả ra DTO)
@Service
public class UserService {

    private static final Pattern USERNAME_PATTERN = Pattern.compile("^[a-zA-Z0-9_.-]{3,100}$");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    // Lấy danh sách người dùng (chỉ ADMIN hoặc TEACHER), hỗ trợ lọc theo roleId hoặc trạng thái isActive
    public List<UserResponse> findAll(Integer roleId, Boolean active) {
        AuthContext.requireTeacherOrAdmin();
        List<User> users;
        if (roleId != null) {
            users = userRepository.findByRoleId(roleId);
        } else if (active != null) {
            users = userRepository.findByIsActive(active);
        } else {
            users = userRepository.findAll();
        }
        Map<Integer, String> roleNames = roleRepository.findAll().stream()
                .collect(Collectors.toMap(Role::getId, Role::getName));
        return users.stream()
                .map(user -> toResponse(user, roleNames.get(user.getRoleId())))
                .toList();
    }

    // Lấy thông tin chi tiết 1 người dùng (ADMIN hoặc chính chủ)
    public UserResponse findById(Long id) {
        AuthContext.requireSelfOrAdmin(id);
        return findProfileById(id);
    }

    // Lấy hồ sơ người dùng theo id (dùng nội bộ sau khi đã xác thực token ở /api/auth/me)
    public UserResponse findProfileById(Long id) {
        User user = getEntityById(id);
        String roleName = roleRepository.findById(user.getRoleId()).map(Role::getName).orElse(null);
        return toResponse(user, roleName);
    }

    // Lấy entity User gốc theo id (dùng nội bộ giữa các service)
    public User getEntityById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng id=" + id));
    }

    // Tạo tài khoản mới (chỉ ADMIN) kèm kiểm tra dữ liệu và mã hóa BCrypt cho mật khẩu
    public UserResponse create(UserRequest request) {
        AuthContext.requireAdmin();
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Dữ liệu tạo người dùng không được để trống.");
        }
        String username = validateUsername(request.username());
        String email = validateEmail(request.email());
        validatePassword(request.password());
        String fullName = validateFullName(request.fullName());

        if (userRepository.existsByUsername(username)) {
            throw new ApiException(HttpStatus.CONFLICT, "Username đã tồn tại: " + username);
        }
        if (userRepository.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email đã tồn tại: " + email);
        }

        Role role = resolveRole(request.roleId());
        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setFullName(fullName);
        user.setAvatarUrl(request.avatarUrl());
        user.setRoleId(role.getId());
        user.setIsActive(request.isActive() != null ? request.isActive() : true);
        User saved = userRepository.save(user);
        return toResponse(saved, role.getName());
    }

    // Cập nhật thông tin người dùng (ADMIN hoặc chính chủ; không cho người dùng thường tự đổi roleId/isActive)
    public UserResponse update(Long id, UserRequest request) {
        AuthPrincipal actor = AuthContext.requireSelfOrAdmin(id);
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Dữ liệu cập nhật không được để trống.");
        }
        if (!actor.isAdmin() && (request.roleId() != null || request.isActive() != null)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Chỉ ADMIN mới có quyền thay đổi vai trò hoặc trạng thái kích hoạt.");
        }
        User user = getEntityById(id);

        if (!isBlank(request.username())) {
            String username = validateUsername(request.username());
            userRepository.findByUsername(username)
                    .filter(existing -> !existing.getId().equals(id))
                    .ifPresent(existing -> {
                        throw new ApiException(HttpStatus.CONFLICT, "Username đã tồn tại: " + username);
                    });
            user.setUsername(username);
        }
        if (!isBlank(request.email())) {
            String email = validateEmail(request.email());
            userRepository.findByEmail(email)
                    .filter(existing -> !existing.getId().equals(id))
                    .ifPresent(existing -> {
                        throw new ApiException(HttpStatus.CONFLICT, "Email đã tồn tại: " + email);
                    });
            user.setEmail(email);
        }
        if (!isBlank(request.password())) {
            validatePassword(request.password());
            user.setPasswordHash(passwordEncoder.encode(request.password()));
        }
        if (!isBlank(request.fullName())) {
            user.setFullName(validateFullName(request.fullName()));
        }
        if (request.avatarUrl() != null) {
            user.setAvatarUrl(request.avatarUrl());
        }
        if (request.roleId() != null) {
            Role role = roleRepository.findById(request.roleId())
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Vai trò không tồn tại id=" + request.roleId()));
            user.setRoleId(role.getId());
        }
        if (request.isActive() != null) {
            user.setIsActive(request.isActive());
        }

        User saved = userRepository.save(user);
        String roleName = roleRepository.findById(saved.getRoleId()).map(Role::getName).orElse(null);
        return toResponse(saved, roleName);
    }

    // Xóa tài khoản người dùng theo id (chỉ ADMIN)
    public void delete(Long id) {
        AuthContext.requireAdmin();
        User user = getEntityById(id);
        userRepository.delete(user);
    }

    // Chuyển entity User sang DTO UserResponse (loại bỏ passwordHash)
    public UserResponse toResponse(User user, String roleName) {
        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getFullName(),
                user.getAvatarUrl(),
                user.getRoleId(),
                roleName,
                user.getIsActive(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }

    private Role resolveRole(Integer roleId) {
        if (roleId != null) {
            return roleRepository.findById(roleId)
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Vai trò không tồn tại id=" + roleId));
        }
        return roleRepository.findByName("STUDENT")
                .orElseThrow(() -> new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không tìm thấy vai trò mặc định STUDENT."));
    }

    // Kiểm tra định dạng username (3-100 ký tự chữ, số, _, ., -)
    public static String validateUsername(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "username không được để trống.");
        }
        String trimmed = raw.trim();
        if (!USERNAME_PATTERN.matcher(trimmed).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "username phải dài 3-100 ký tự và chỉ chứa chữ, số, '_', '.', '-'.");
        }
        return trimmed;
    }

    // Kiểm tra định dạng email hợp lệ
    public static String validateEmail(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "email không được để trống.");
        }
        String trimmed = raw.trim();
        if (trimmed.length() > 150 || !EMAIL_PATTERN.matcher(trimmed).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Email không đúng định dạng.");
        }
        return trimmed;
    }

    // Kiểm tra độ dài mật khẩu tối thiểu 6 ký tự
    public static void validatePassword(String raw) {
        if (raw == null || raw.length() < 6) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Mật khẩu phải có ít nhất 6 ký tự.");
        }
    }

    // Kiểm tra họ tên không rỗng và không vượt quá 150 ký tự
    public static String validateFullName(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Họ tên (fullName) không được để trống.");
        }
        String trimmed = raw.trim();
        if (trimmed.length() > 150) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Họ tên (fullName) tối đa 150 ký tự.");
        }
        return trimmed;
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
