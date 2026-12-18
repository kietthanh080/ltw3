package vn.edu.ltw3.learning.config;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

// Thành phần xác thực chữ ký HS256 và thời hạn của JWT access token
@Component
public class JwtTokenVerifier {

    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();

    private final byte[] secretBytes;
    private final ObjectMapper objectMapper;

    public JwtTokenVerifier(@Value("${app.jwt.secret}") String secret, ObjectMapper objectMapper) {
        this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
        this.objectMapper = objectMapper;
    }

    // Giải mã và xác minh chữ ký JWT để trả về AuthPrincipal hợp lệ
    public AuthPrincipal verify(String token) {
        if (token == null || token.isBlank()) {
            throw new LearningApiException(HttpStatus.UNAUTHORIZED, "Access token không hợp lệ.");
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            throw new LearningApiException(HttpStatus.UNAUTHORIZED, "Access token sai định dạng.");
        }
        String expectedSig = sign(parts[0] + "." + parts[1]);
        if (!MessageDigest.isEqual(expectedSig.getBytes(StandardCharsets.UTF_8), parts[2].getBytes(StandardCharsets.UTF_8))) {
            throw new LearningApiException(HttpStatus.UNAUTHORIZED, "Chữ ký access token không hợp lệ.");
        }
        try {
            byte[] payloadBytes = URL_DECODER.decode(parts[1]);
            Map<String, Object> claims = objectMapper.readValue(payloadBytes, new TypeReference<>() {});
            Object expObj = claims.get("exp");
            long expSeconds = expObj instanceof Number n ? n.longValue() : Long.parseLong(String.valueOf(expObj));
            if (Instant.now().getEpochSecond() >= expSeconds) {
                throw new LearningApiException(HttpStatus.UNAUTHORIZED, "Access token đã hết hạn.");
            }
            Long userId = Long.parseLong(String.valueOf(claims.get("sub")));
            String username = String.valueOf(claims.getOrDefault("username", ""));
            String role = String.valueOf(claims.getOrDefault("role", "STUDENT"));
            return new AuthPrincipal(userId, username, role);
        } catch (LearningApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new LearningApiException(HttpStatus.UNAUTHORIZED, "Không thể giải mã access token.");
        }
    }

    // Tạo chữ ký HMAC-SHA256 để đối chiếu với chữ ký trong token
    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(secretBytes, HMAC_ALGORITHM));
            return URL_ENCODER.encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new LearningApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Lỗi kiểm tra chữ ký JWT.");
        }
    }
}
