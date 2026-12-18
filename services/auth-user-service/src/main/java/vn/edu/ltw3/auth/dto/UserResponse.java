package vn.edu.ltw3.auth.dto;

import java.time.LocalDateTime;

public record UserResponse(
        Long id,
        String username,
        String email,
        String fullName,
        String avatarUrl,
        Integer roleId,
        String roleName,
        Boolean isActive,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
