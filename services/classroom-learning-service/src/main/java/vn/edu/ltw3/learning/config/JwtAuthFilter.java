package vn.edu.ltw3.learning.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

// Bộ lọc xác thực JWT bắt buộc cho toàn bộ API /api/** của classroom-learning-service
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtTokenVerifier verifier;
    private final ObjectMapper objectMapper;

    public JwtAuthFilter(JwtTokenVerifier verifier, ObjectMapper objectMapper) {
        this.verifier = verifier;
        this.objectMapper = objectMapper;
    }

    // Bỏ qua request OPTIONS (CORS preflight) và các đường dẫn ngoài /api/
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        String path = request.getRequestURI();
        return path == null || !path.startsWith("/api/");
    }

    // Kiểm tra Bearer token từ header Authorization và gắn AuthPrincipal vào AuthContext
    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        try {
            String authHeader = request.getHeader("Authorization");
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                writeUnauthorized(response, "Thiếu header Authorization Bearer token.");
                return;
            }
            String token = authHeader.substring(7).trim();
            AuthPrincipal principal = verifier.verify(token);
            AuthContext.set(principal);
            filterChain.doFilter(request, response);
        } catch (LearningApiException ex) {
            writeUnauthorized(response, ex.getMessage());
        } catch (Exception ex) {
            writeUnauthorized(response, "Access token không hợp lệ.");
        } finally {
            AuthContext.clear();
        }
    }

    // Trả về JSON lỗi 401 Unauthorized khi chưa có hoặc sai access token
    private void writeUnauthorized(HttpServletResponse response, String message) throws IOException {
        response.setStatus(HttpStatus.UNAUTHORIZED.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", LocalDateTime.now().toString());
        body.put("status", HttpStatus.UNAUTHORIZED.value());
        body.put("error", HttpStatus.UNAUTHORIZED.getReasonPhrase());
        body.put("message", message);
        response.getWriter().write(objectMapper.writeValueAsString(body));
    }
}
