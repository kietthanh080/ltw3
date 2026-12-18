package vn.edu.ltw3.auth.service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import vn.edu.ltw3.auth.config.ApiException;
import vn.edu.ltw3.auth.dto.UserRequest;
import vn.edu.ltw3.auth.dto.UserResponse;
import vn.edu.ltw3.auth.entity.Role;
import vn.edu.ltw3.auth.entity.User;
import vn.edu.ltw3.auth.repository.RoleRepository;
import vn.edu.ltw3.auth.repository.UserRepository;

// Dịch vụ CRUD và lọc danh sách người dùng (ẩn passwordHash khi trả ra DTO)
@Service
public class UserService {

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

    // Lấy danh sách người dùng, hỗ trợ lọc theo roleId hoặc trạng thái isActive
    public List<UserResponse> findAll(Integer roleId, Boolean active) {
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

    // Lấy thông tin chi tiết 1 người dùng dưới dạng UserResponse
    public UserResponse findById(Long id) {
        User user = getEntityById(id);
        String roleName = roleRepository.findById(user.getRoleId()).map(Role::getName).orElse(null);
        return toResponse(user, roleName);
    }

    // Lấy entity User gốc theo id (dùng nội bộ giữa các service)
    public User getEntityById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng id=" + id));
    }

    // Tạo tài khoản mới kèm mã hóa BCrypt cho mật khẩu
    public UserResponse create(UserRequest request) {
        if (request == null || isBlank(request.username()) || isBlank(request.email())
                || isBlank(request.password()) || isBlank(request.fullName())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "username, email, password và fullName là bắt buộc.");
        }
        String username = request.username().trim();
        String email = request.email().trim();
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
        user.setFullName(request.fullName().trim());
        user.setAvatarUrl(request.avatarUrl());
        user.setRoleId(role.getId());
        user.setIsActive(request.isActive() != null ? request.isActive() : true);
        User saved = userRepository.save(user);
        return toResponse(saved, role.getName());
    }

    // Cập nhật thông tin người dùng (chỉ mã hóa lại mật khẩu khi có truyền password mới)
    public UserResponse update(Long id, UserRequest request) {
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Dữ liệu cập nhật không được để trống.");
        }
        User user = getEntityById(id);

        if (!isBlank(request.username())) {
            String username = request.username().trim();
            userRepository.findByUsername(username)
                    .filter(existing -> !existing.getId().equals(id))
                    .ifPresent(existing -> {
                        throw new ApiException(HttpStatus.CONFLICT, "Username đã tồn tại: " + username);
                    });
            user.setUsername(username);
        }
        if (!isBlank(request.email())) {
            String email = request.email().trim();
            userRepository.findByEmail(email)
                    .filter(existing -> !existing.getId().equals(id))
                    .ifPresent(existing -> {
                        throw new ApiException(HttpStatus.CONFLICT, "Email đã tồn tại: " + email);
                    });
            user.setEmail(email);
        }
        if (!isBlank(request.password())) {
            user.setPasswordHash(passwordEncoder.encode(request.password()));
        }
        if (!isBlank(request.fullName())) {
            user.setFullName(request.fullName().trim());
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

    // Xóa tài khoản người dùng theo id
    public void delete(Long id) {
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

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
