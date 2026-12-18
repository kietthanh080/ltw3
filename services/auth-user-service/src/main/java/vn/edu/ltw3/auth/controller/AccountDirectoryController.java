package vn.edu.ltw3.auth.controller;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.ltw3.auth.dto.RoleRequest;
import vn.edu.ltw3.auth.dto.UserRequest;
import vn.edu.ltw3.auth.dto.UserResponse;
import vn.edu.ltw3.auth.entity.RefreshToken;
import vn.edu.ltw3.auth.entity.Role;
import vn.edu.ltw3.auth.service.RefreshTokenService;
import vn.edu.ltw3.auth.service.RoleService;
import vn.edu.ltw3.auth.service.UserService;

// REST Controller CRUD cho 3 bảng trong auth_db: roles, users, refresh_tokens
@RestController
@RequestMapping("/api")
public class AccountDirectoryController {

    private final RoleService roles;
    private final UserService users;
    private final RefreshTokenService tokens;

    public AccountDirectoryController(RoleService roles, UserService users, RefreshTokenService tokens) {
        this.roles = roles;
        this.users = users;
        this.tokens = tokens;
    }

    // --- Quản lý vai trò (/api/roles) ---
    // GET /api/roles — Lấy danh sách tất cả vai trò
    @GetMapping("/roles")
    public List<Role> fetchRoleCatalog() {
        return roles.findAll();
    }

    // GET /api/roles/{id} — Lấy chi tiết vai trò theo id
    @GetMapping("/roles/{id}")
    public Role fetchRoleDetail(@PathVariable Integer id) {
        return roles.findById(id);
    }

    // POST /api/roles — Tạo mới vai trò
    @PostMapping("/roles")
    public ResponseEntity<Role> createRoleEntry(@RequestBody RoleRequest payload) {
        return ResponseEntity.status(HttpStatus.CREATED).body(roles.create(payload));
    }

    // PUT /api/roles/{id} — Cập nhật tên vai trò
    @PutMapping("/roles/{id}")
    public Role updateRoleEntry(@PathVariable Integer id, @RequestBody RoleRequest payload) {
        return roles.update(id, payload);
    }

    // DELETE /api/roles/{id} — Xóa vai trò
    @DeleteMapping("/roles/{id}")
    public ResponseEntity<Void> removeRoleEntry(@PathVariable Integer id) {
        roles.delete(id);
        return ResponseEntity.noContent().build();
    }

    // --- Quản lý người dùng (/api/users) ---
    // GET /api/users — Lấy danh sách người dùng (hỗ trợ lọc ?roleId= và ?active=)
    @GetMapping("/users")
    public List<UserResponse> fetchAccountList(
            @RequestParam(required = false) Integer roleId,
            @RequestParam(required = false) Boolean active
    ) {
        return users.findAll(roleId, active);
    }

    // GET /api/users/{id} — Lấy chi tiết người dùng theo id
    @GetMapping("/users/{id}")
    public UserResponse fetchAccountDetail(@PathVariable Long id) {
        return users.findById(id);
    }

    // POST /api/users — Tạo người dùng mới
    @PostMapping("/users")
    public ResponseEntity<UserResponse> createAccountEntry(@RequestBody UserRequest payload) {
        return ResponseEntity.status(HttpStatus.CREATED).body(users.create(payload));
    }

    // PUT /api/users/{id} — Cập nhật thông tin người dùng
    @PutMapping("/users/{id}")
    public UserResponse updateAccountEntry(@PathVariable Long id, @RequestBody UserRequest payload) {
        return users.update(id, payload);
    }

    // DELETE /api/users/{id} — Xóa người dùng
    @DeleteMapping("/users/{id}")
    public ResponseEntity<Void> removeAccountEntry(@PathVariable Long id) {
        users.delete(id);
        return ResponseEntity.noContent().build();
    }

    // --- Quản lý refresh token (/api/refresh-tokens) ---
    // GET /api/refresh-tokens — Lấy danh sách token (lọc tùy chọn theo ?userId=)
    @GetMapping("/refresh-tokens")
    public List<RefreshToken> fetchTokenList(@RequestParam(required = false) Long userId) {
        return tokens.findAll(userId);
    }

    // GET /api/refresh-tokens/{id} — Xem chi tiết refresh token
    @GetMapping("/refresh-tokens/{id}")
    public RefreshToken fetchTokenDetail(@PathVariable Long id) {
        return tokens.findById(id);
    }

    // PATCH /api/refresh-tokens/{id}/revoke — Thu hồi hiệu lực refresh token
    @PatchMapping("/refresh-tokens/{id}/revoke")
    public RefreshToken revokeTokenEntry(@PathVariable Long id) {
        return tokens.revoke(id);
    }

    // DELETE /api/refresh-tokens/{id} — Xóa bản ghi refresh token
    @DeleteMapping("/refresh-tokens/{id}")
    public ResponseEntity<Void> removeTokenEntry(@PathVariable Long id) {
        tokens.delete(id);
        return ResponseEntity.noContent().build();
    }
}
