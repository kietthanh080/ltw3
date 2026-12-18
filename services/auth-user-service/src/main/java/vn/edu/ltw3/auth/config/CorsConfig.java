package vn.edu.ltw3.auth.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

// Cấu hình CORS cho phép frontend gọi API của auth-user-service
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    // Mở quyền truy cập cross-origin cho toàn bộ đường dẫn /api/**
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOriginPatterns("*")
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(false);
    }
}
