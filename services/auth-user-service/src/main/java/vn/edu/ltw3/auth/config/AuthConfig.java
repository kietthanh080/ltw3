package vn.edu.ltw3.auth.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

// Cấu hình mã hóa mật khẩu cho dịch vụ xác thực
@Configuration
public class AuthConfig {

    // Khởi tạo bean mã hóa mật khẩu theo chuẩn BCrypt
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
