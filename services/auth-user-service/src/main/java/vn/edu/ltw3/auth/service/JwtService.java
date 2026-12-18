package vn.edu.ltw3.auth.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import vn.edu.ltw3.auth.config.ApiException;

// Dịch vụ tạo, xác thực và giải mã JWT theo thuật toán HMAC-SHA256
@Service
public class JwtService {

    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();

    private final byte[] secretBytes;
    private final long accessExpirationMs;
    private final ObjectMapper objectMapper;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.access-expiration-ms}") long accessExpirationMs,
            ObjectMapper objectMapper
    ) {
        this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
        this.accessExpirationMs = accessExpirationMs;
        this.objectMapper = objectMapper;
    }

    // Lấy thời gian sống của access token (tính theo mili-giây)
    public long getAccessExpirationMs() {
        return accessExpirationMs;
    }

    // Tạo chuỗi JWT access token chứa id, username và vai trò người dùng
    public String generateAccessToken(Long userId, String username, String roleName) {
        long nowSeconds = Instant.now().getEpochSecond();
        long expSeconds = nowSeconds + Math.max(1L, accessExpirationMs / 1000L);

        Map<String, Object> header = Map.of("alg", "HS256", "typ", "JWT");
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("sub", String.valueOf(userId));
        payload.put("username", username);
        payload.put("role", roleName);
        payload.put("iat", nowSeconds);
        payload.put("exp", expSeconds);

        try {
            String headerB64 = URL_ENCODER.encodeToString(objectMapper.writeValueAsBytes(header));
            String payloadB64 = URL_ENCODER.encodeToString(objectMapper.writeValueAsBytes(payload));
            String signingInput = headerB64 + "." + payloadB64;
            String signatureB64 = sign(signingInput);
            return signingInput + "." + signatureB64;
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không thể tạo access token.");
        }
    }

    // Kiểm tra chữ ký, hạn sử dụng của JWT và giải mã toàn bộ claims
    public Map<String, Object> parseAndValidate(String token) {
        if (token == null || token.isBlank()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Access token không hợp lệ.");
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Access token sai định dạng.");
        }
        String signingInput = parts[0] + "." + parts[1];
        String expectedSignature = sign(signingInput);
        if (!MessageDigest.isEqual(
                expectedSignature.getBytes(StandardCharsets.UTF_8),
                parts[2].getBytes(StandardCharsets.UTF_8)
        )) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Chữ ký access token không hợp lệ.");
        }

        try {
            byte[] payloadBytes = URL_DECODER.decode(parts[1]);
            Map<String, Object> claims = objectMapper.readValue(payloadBytes, new TypeReference<>() {});
            Object expObj = claims.get("exp");
            long expSeconds = expObj instanceof Number n ? n.longValue() : Long.parseLong(String.valueOf(expObj));
            if (Instant.now().getEpochSecond() >= expSeconds) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "Access token đã hết hạn.");
            }
            return claims;
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Không thể giải mã access token.");
        }
    }

    // Trích xuất userId (sub) từ access token hợp lệ
    public Long extractUserId(String token) {
        Map<String, Object> claims = parseAndValidate(token);
        Object sub = claims.get("sub");
        if (sub == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Token thiếu thông tin người dùng.");
        }
        try {
            return Long.parseLong(String.valueOf(sub));
        } catch (NumberFormatException ex) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Subject trong token không hợp lệ.");
        }
    }

    // Ký chuỗi dữ liệu header.payload bằng khóa bí mật HMAC-SHA256
    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(secretBytes, HMAC_ALGORITHM));
            byte[] signature = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return URL_ENCODER.encodeToString(signature);
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Lỗi ký JWT.");
        }
    }
}
