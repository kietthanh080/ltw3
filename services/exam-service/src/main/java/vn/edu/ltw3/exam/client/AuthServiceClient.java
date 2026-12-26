package vn.edu.ltw3.exam.client;

import java.util.*;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import vn.edu.ltw3.exam.dto.UserSummaryDto;

// Client gọi nội bộ sang auth-user-service (8081) bằng Spring RestClient để ghép tên/email sinh viên vào bảng xếp hạng
@Component
public class AuthServiceClient {

    private static final Logger log = LoggerFactory.getLogger(AuthServiceClient.class);

    private final RestClient authRestClient;

    public AuthServiceClient(@Qualifier("authRestClient") RestClient authRestClient) {
        this.authRestClient = authRestClient;
    }

    // Lấy thông tin tóm tắt nhiều người dùng theo danh sách ID trong một lượt gọi HTTP batch
    public Map<Long, UserSummaryDto> getUsersByIds(Collection<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return Map.of();
        }
        List<Long> uniqueIds = ids.stream()
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        if (uniqueIds.isEmpty()) {
            return Map.of();
        }
        String joinedIds = uniqueIds.stream()
                .map(String::valueOf)
                .collect(Collectors.joining(","));
        try {
            List<UserSummaryDto> list = authRestClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/internal/users/batch")
                            .queryParam("ids", joinedIds)
                            .build())
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});
            if (list == null || list.isEmpty()) {
                return Map.of();
            }
            return list.stream()
                    .filter(u -> u.id() != null)
                    .collect(Collectors.toMap(UserSummaryDto::id, u -> u, (a, b) -> a));
        } catch (RestClientException ex) {
            log.warn("Không thể gọi batch auth-user-service cho ids={}: {}", joinedIds, ex.getMessage());
            return Map.of();
        }
    }
}
