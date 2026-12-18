package vn.edu.ltw3.auth.service;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import vn.edu.ltw3.auth.config.ApiException;
import vn.edu.ltw3.auth.config.AuthContext;
import vn.edu.ltw3.auth.config.AuthPrincipal;
import vn.edu.ltw3.auth.entity.RefreshToken;
import vn.edu.ltw3.auth.repository.RefreshTokenRepository;

// Dịch vụ quản lý, tra cứu và thu hồi refresh token
@Service
public class RefreshTokenService {

    private final RefreshTokenRepository refreshTokenRepository;

    public RefreshTokenService(RefreshTokenRepository refreshTokenRepository) {
        this.refreshTokenRepository = refreshTokenRepository;
    }

    // Lấy danh sách refresh token (ADMIN xem toàn bộ hoặc lọc bất kỳ userId; user thường chỉ xem của chính mình)
    public List<RefreshToken> findAll(Long userId) {
        AuthPrincipal actor = AuthContext.require();
        if (!actor.isAdmin()) {
            Long targetId = userId != null ? userId : actor.userId();
            AuthContext.requireSelfOrAdmin(targetId);
            return refreshTokenRepository.findByUserId(targetId);
        }
        if (userId != null) {
            return refreshTokenRepository.findByUserId(userId);
        }
        return refreshTokenRepository.findAll();
    }

    // Tìm refresh token theo id (ADMIN hoặc chủ sở hữu token)
    public RefreshToken findById(Long id) {
        RefreshToken token = refreshTokenRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy refresh token id=" + id));
        AuthContext.requireSelfOrAdmin(token.getUserId());
        return token;
    }

    // Thu hồi hiệu lực refresh token (ADMIN hoặc chủ sở hữu token)
    public RefreshToken revoke(Long id) {
        RefreshToken token = findById(id);
        token.setRevoked(true);
        return refreshTokenRepository.save(token);
    }

    // Xóa bản ghi refresh token theo id (chỉ ADMIN)
    public void delete(Long id) {
        AuthContext.requireAdmin();
        RefreshToken token = refreshTokenRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy refresh token id=" + id));
        refreshTokenRepository.delete(token);
    }
}
