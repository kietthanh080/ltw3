package vn.edu.ltw3.auth.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;
import vn.edu.ltw3.auth.service.JwtService;

// Bộ lọc xác thực JWT chạy trước mọi controller của auth-user-service
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class JwtAuthFilter extends OncePerRequestFilter {

    private static final Set<String> PUBLIC_AUTH_PATHS = Set.of(
            "/api/auth/register",
            "/api/auth/login",
            "/api/auth/refresh",
            "/api/auth/logout"
    );

    private final JwtService jwtService;
    private final ObjectMapper objectMapper;

    public JwtAuthFilter(JwtService jwtService, ObjectMapper objectMapper) {
        this.jwtService = jwtService;
        this.objectMapper = objectMapper;
    }

    // Xác định các request public (CORS preflight, đường dẫn ngoài /api/, hoặc các endpoint auth công khai)
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        String path = request.getRequestURI();
        if (path == null || !path.startsWith("/api/")) {
            return true;
        }
        return "POST".equalsIgnoreCase(request.getMethod()) && PUBLIC_AUTH_PATHS.contains(path);
    }

    // Kiểm tra header Authorization Bearer token, giải mã principal và gắn vào AuthContext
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
            Map<String, Object> claims = jwtService.parseAndValidate(token);
            Long userId = Long.parseLong(String.valueOf(claims.get("sub")));
            String username = String.valueOf(claims.getOrDefault("username", ""));
            String role = String.valueOf(claims.getOrDefault("role", "STUDENT"));

            AuthContext.set(new AuthPrincipal(userId, username, role));
            filterChain.doFilter(request, response);
        } catch (ApiException ex) {
            writeUnauthorized(response, ex.getMessage());
        } catch (Exception ex) {
            writeUnauthorized(response, "Access token không hợp lệ.");
        } finally {
            AuthContext.clear();
        }
    }

    // Trả về JSON lỗi 401 Unauthorized khi token thiếu, sai chữ ký hoặc hết hạn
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
