package vn.edu.ltw3.auth.service;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import vn.edu.ltw3.auth.config.ApiException;
import vn.edu.ltw3.auth.config.AuthContext;
import vn.edu.ltw3.auth.dto.RoleRequest;
import vn.edu.ltw3.auth.entity.Role;
import vn.edu.ltw3.auth.repository.RoleRepository;

// Dịch vụ CRUD cho bảng roles (ADMIN, TEACHER, STUDENT)
@Service
public class RoleService {

    private final RoleRepository roleRepository;

    public RoleService(RoleRepository roleRepository) {
        this.roleRepository = roleRepository;
    }

    // Lấy danh sách toàn bộ vai trò (yêu cầu đã đăng nhập)
    public List<Role> findAll() {
        AuthContext.require();
        return roleRepository.findAll();
    }

    // Tìm chi tiết vai trò theo id (yêu cầu đã đăng nhập, báo 404 nếu không tồn tại)
    public Role findById(Integer id) {
        AuthContext.require();
        return roleRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy vai trò id=" + id));
    }

    // Tạo mới vai trò (chỉ ADMIN) và kiểm tra trùng tên
    public Role create(RoleRequest request) {
        AuthContext.requireAdmin();
        if (request == null || request.name() == null || request.name().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tên vai trò không được để trống.");
        }
        String normalized = request.name().trim().toUpperCase();
        if (roleRepository.existsByName(normalized)) {
            throw new ApiException(HttpStatus.CONFLICT, "Vai trò đã tồn tại: " + normalized);
        }
        Role role = new Role();
        role.setName(normalized);
        return roleRepository.save(role);
    }

    // Cập nhật tên vai trò theo id (chỉ ADMIN)
    public Role update(Integer id, RoleRequest request) {
        AuthContext.requireAdmin();
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy vai trò id=" + id));
        if (request == null || request.name() == null || request.name().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tên vai trò không được để trống.");
        }
        String normalized = request.name().trim().toUpperCase();
        roleRepository.findByName(normalized)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new ApiException(HttpStatus.CONFLICT, "Vai trò đã tồn tại: " + normalized);
                });
        role.setName(normalized);
        return roleRepository.save(role);
    }

    // Xóa vai trò theo id (chỉ ADMIN)
    public void delete(Integer id) {
        AuthContext.requireAdmin();
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy vai trò id=" + id));
        roleRepository.delete(role);
    }
}
