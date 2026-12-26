package vn.edu.ltw3.auth.controller;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import vn.edu.ltw3.auth.config.ApiException;
import vn.edu.ltw3.auth.dto.UserSummaryResponse;
import vn.edu.ltw3.auth.entity.Role;
import vn.edu.ltw3.auth.entity.User;
import vn.edu.ltw3.auth.repository.RoleRepository;
import vn.edu.ltw3.auth.repository.UserRepository;

// REST Controller nội bộ (/internal/users) cho phép learning-service và exam-service tra cứu tên/email người dùng
@RestController
@RequestMapping("/internal/users")
public class InternalUserController {

    private static final String INTERNAL_KEY_HEADER = "X-Internal-Service-Key";

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final String internalApiKey;

    public InternalUserController(
            UserRepository userRepository,
            RoleRepository roleRepository,
            @Value("${app.internal.api-key}") String internalApiKey
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.internalApiKey = internalApiKey;
    }

    // GET /internal/users/{id} — Lấy thông tin tóm tắt một người dùng theo id
    @GetMapping("/{id}")
    public UserSummaryResponse getUserById(
            @PathVariable Long id,
            @RequestHeader(value = INTERNAL_KEY_HEADER, required = false) String headerKey
    ) {
        verifyInternalKey(headerKey);
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng id=" + id));
        String roleName = roleRepository.findById(user.getRoleId())
                .map(Role::getName)
                .orElse(null);
        return toSummary(user, roleName);
    }

    // GET /internal/users/batch?ids=1,2,3 — Lấy thông tin tóm tắt nhiều người dùng trong một truy vấn
    @GetMapping("/batch")
    public List<UserSummaryResponse> getUsersBatch(
            @RequestParam(required = false) List<Long> ids,
            @RequestHeader(value = INTERNAL_KEY_HEADER, required = false) String headerKey
    ) {
        verifyInternalKey(headerKey);
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        List<User> users = userRepository.findAllById(new LinkedHashSet<>(ids));
        Map<Integer, String> roleNames = roleRepository.findAll().stream()
                .collect(Collectors.toMap(Role::getId, Role::getName));
        return users.stream()
                .map(user -> toSummary(user, roleNames.get(user.getRoleId())))
                .toList();
    }

    // Xác thực khóa nội bộ giữa các microservice qua header X-Internal-Service-Key
    private void verifyInternalKey(String headerKey) {
        if (headerKey == null || !internalApiKey.equals(headerKey)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Internal service key không hợp lệ.");
        }
    }

    // Chuyển entity User sang DTO UserSummaryResponse (ẩn mật khẩu và thông tin nhạy cảm)
    private UserSummaryResponse toSummary(User user, String roleName) {
        return new UserSummaryResponse(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getEmail(),
                user.getAvatarUrl(),
                roleName
        );
    }
}
