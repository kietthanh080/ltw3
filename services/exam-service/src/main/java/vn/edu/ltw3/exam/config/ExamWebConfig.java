package vn.edu.ltw3.exam.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

// Cấu hình CORS cho dịch vụ thi trắc nghiệm, thống kê và thông báo
@Configuration
public class ExamWebConfig implements WebMvcConfigurer {

    // Mở quyền gọi API /api/** từ frontend bên ngoài
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOriginPatterns("*")
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(false);
    }
}
