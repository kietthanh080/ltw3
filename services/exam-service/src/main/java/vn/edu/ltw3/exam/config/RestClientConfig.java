package vn.edu.ltw3.exam.config;

import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

// Cấu hình các Spring RestClient dùng chung để gọi nội bộ sang auth-user-service và classroom-learning-service
@Configuration
public class RestClientConfig {

    private static final String INTERNAL_KEY_HEADER = "X-Internal-Service-Key";

    // Tạo RestClient trỏ sang auth-user-service kèm header khóa nội bộ và timeout
    @Bean("authRestClient")
    public RestClient authRestClient(
            @Value("${app.services.auth-url}") String authUrl,
            @Value("${app.internal.api-key}") String internalApiKey
    ) {
        return RestClient.builder()
                .baseUrl(authUrl)
                .requestFactory(buildRequestFactory())
                .defaultHeader(INTERNAL_KEY_HEADER, internalApiKey)
                .build();
    }

    // Tạo RestClient trỏ sang classroom-learning-service kèm header khóa nội bộ và timeout
    @Bean("learningRestClient")
    public RestClient learningRestClient(
            @Value("${app.services.learning-url}") String learningUrl,
            @Value("${app.internal.api-key}") String internalApiKey
    ) {
        return RestClient.builder()
                .baseUrl(learningUrl)
                .requestFactory(buildRequestFactory())
                .defaultHeader(INTERNAL_KEY_HEADER, internalApiKey)
                .build();
    }

    // Thiết lập thời gian chờ kết nối (2s) và đọc dữ liệu (4s) cho các lời gọi HTTP nội bộ
    private SimpleClientHttpRequestFactory buildRequestFactory() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(2));
        factory.setReadTimeout(Duration.ofSeconds(4));
        return factory;
    }
}
