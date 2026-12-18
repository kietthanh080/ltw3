package vn.edu.ltw3.auth.service;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import vn.edu.ltw3.auth.config.ApiException;
import vn.edu.ltw3.auth.entity.RefreshToken;
import vn.edu.ltw3.auth.repository.RefreshTokenRepository;

// Dịch vụ quản lý, tra cứu và thu hồi refresh token
@Service
public class RefreshTokenService {

    private final RefreshTokenRepository refreshTokenRepository;

    public RefreshTokenService(RefreshTokenRepository refreshTokenRepository) {
        this.refreshTokenRepository = refreshTokenRepository;
    }

    // Lấy danh sách refresh token (có thể lọc theo userId)
    public List<RefreshToken> findAll(Long userId) {
        if (userId != null) {
            return refreshTokenRepository.findByUserId(userId);
        }
        return refreshTokenRepository.findAll();
    }

    // Tìm refresh token theo id
    public RefreshToken findById(Long id) {
        return refreshTokenRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy refresh token id=" + id));
    }

    // Thu hồi hiệu lực refresh token (revoked = true)
    public RefreshToken revoke(Long id) {
        RefreshToken token = findById(id);
        token.setRevoked(true);
        return refreshTokenRepository.save(token);
    }

    // Xóa bản ghi refresh token theo id
    public void delete(Long id) {
        RefreshToken token = findById(id);
        refreshTokenRepository.delete(token);
    }
}
